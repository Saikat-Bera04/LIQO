import {
  ComputeBudgetProgram,
  TransactionMessage,
  type AddressLookupTableAccount,
  type PublicKey,
  type TransactionInstruction,
  type VersionedMessage,
} from '@solana/web3.js';

export type SignedCheck = { ok: true; walletAddedPrograms: string[] } | { ok: false; reason: string };

/** Same program, data and accounts; the wallet may only upgrade a key to writable/signer, never downgrade it. */
function sameInstruction(signed: TransactionInstruction, issued: TransactionInstruction): boolean {
  return (
    signed.programId.equals(issued.programId) &&
    signed.data.equals(issued.data) &&
    signed.keys.length === issued.keys.length &&
    signed.keys.every(
      (k, i) =>
        k.pubkey.equals(issued.keys[i]!.pubkey) &&
        (!issued.keys[i]!.isWritable || k.isWritable) &&
        (!issued.keys[i]!.isSigner || k.isSigner)
    )
  );
}

/**
 * Compares a wallet-signed guarded transaction with the one the backend issued.
 *
 * Wallets edit transactions while signing (Phantom adds its own safety
 * assertions and may change compute-budget settings), so byte equality is too
 * strict. What must hold:
 *   - same fee payer, blockhash, and no lookup tables we did not supply;
 *   - every issued instruction except compute-budget ones is present,
 *     unmodified and in order (setup, begin_trade, swap, finalize_trade, cleanup);
 *   - nothing is inserted between begin_trade and finalize_trade, where the
 *     guard measures the output balance, and no extra DepthGuard instruction.
 * Extra instructions elsewhere are the wallet's and are reported, not hidden.
 */
export function checkSignedAgainstIssued(
  signed: VersionedMessage,
  issued: VersionedMessage,
  lookupTables: AddressLookupTableAccount[],
  programId: PublicKey
): SignedCheck {
  if (signed.recentBlockhash !== issued.recentBlockhash) return { ok: false, reason: 'blockhash changed' };
  if (!signed.staticAccountKeys[0]?.equals(issued.staticAccountKeys[0]!)) return { ok: false, reason: 'fee payer changed' };
  for (const lookup of signed.addressTableLookups) {
    if (!lookupTables.some((t) => t.key.equals(lookup.accountKey))) {
      return { ok: false, reason: `unknown address lookup table ${lookup.accountKey.toBase58()}` };
    }
  }

  const decompile = (m: VersionedMessage) =>
    TransactionMessage.decompile(m, { addressLookupTableAccounts: lookupTables }).instructions;
  let signedIxs: TransactionInstruction[];
  try {
    signedIxs = decompile(signed);
  } catch {
    return { ok: false, reason: 'signed message could not be decoded' };
  }
  const isBudget = (ix: TransactionInstruction) => ix.programId.equals(ComputeBudgetProgram.programId);
  const core = decompile(issued).filter((ix) => !isBudget(ix));

  const walletAddedPrograms: string[] = [];
  let next = 0;
  let inGuardWindow = false;
  for (const ix of signedIxs) {
    const expected = core[next];
    if (expected && sameInstruction(ix, expected)) {
      if (expected.programId.equals(programId)) inGuardWindow = !inGuardWindow; // begin opens, finalize closes
      next++;
      continue;
    }
    if (isBudget(ix)) continue;
    const program = ix.programId.toBase58();
    if (inGuardWindow) return { ok: false, reason: `extra instruction (${program}) inside the guarded swap` };
    if (ix.programId.equals(programId)) return { ok: false, reason: 'a DepthGuard instruction was added or modified' };
    walletAddedPrograms.push(program);
  }
  if (next !== core.length) {
    return { ok: false, reason: `issued instruction ${next + 1} (${core[next]!.programId.toBase58()}) is missing or modified` };
  }
  return { ok: true, walletAddedPrograms };
}
