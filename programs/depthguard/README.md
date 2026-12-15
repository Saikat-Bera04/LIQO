# DepthGuard program

An Anchor program that makes a Solana swap revert unless the user's output
token balance grows by at least a minimum amount, checked inside the same
transaction.

It is a non-custodial guard. It never holds, moves or escrows funds, takes no
fees and trusts no off-chain input: no backend risk score, no quoted amount.
It measures the actual balance change of the user's own token account.

```
compute budget → swap setup → begin_trade → swap → finalize_trade → swap cleanup
                               │ records balance        │ balance_after − balance_before ≥ minimum
                               │ creates session PDA    │   else: whole transaction reverts
                               └── requires finalize    └ emits ExecutionReceipt, closes session
                                   later in this tx
```

Program ID (localnet): `6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc` — not deployed
to any public cluster.

## Status

| Area | Status |
| --- | --- |
| Program builds (Anchor 0.31.1, Agave 4.4.2, Rust 1.95) | Done |
| Rust unit tests for the balance check (incl. u64 extremes) | 6 passing |
| Local-validator tests: guard, atomicity, security | 27 passing |
| Composition with a real Jupiter `/build` route on a mainnet fork | 4 passing (see below) |
| Backend guarded flow (order → sign → submit → receipt) on a mainnet fork | Passing (`apps/backend`, `pnpm e2e:guard-fork`) |
| Devnet deployment | **Done** 2026-12-15, slot 533360546. The same 27 tests pass against it. |
| Real guarded DEX swaps on devnet (Orca Whirlpool, via the backend and the web app) | Done; see `apps/backend/README.md` |
| Mainnet deployment / real mainnet guarded swap | **Not done.** Jupiter routes exist only on mainnet, so guarded swaps in the app stay unavailable until then. |

## Instructions

### `begin_trade(trade_id: u64, minimum_output: u64)`

Accounts: `user` (signer, pays session rent), `session` (PDA, created),
`output_token_account`, `output_mint`, `instructions_sysvar`, `token_program`,
`system_program`.

Checks:
- `minimum_output > 0`.
- The token account's mint is `output_mint`, and its owner is `user`.
- `output_mint` and the token account belong to the supplied `token_program`
  (SPL Token or Token-2022).
- The session is the PDA `["execution", user, trade_id (u64 LE)]`; `init` rejects
  a duplicate.
- **A `finalize_trade` for this session appears later in the same
  transaction** (read from the instructions sysvar). A session therefore
  never outlives its transaction, so there is no stale state, no expiry and
  no `cancel_trade`.

Records: user, trade ID, mint, token account, the account's current balance,
the minimum and the slot.

### `finalize_trade(trade_id: u64)`

Accounts: `user` (signer), `session`, `output_token_account`, `output_mint`,
`token_program`, plus `event_authority` and `program` for the self-CPI event.

Checks:
- The session matches the PDA for (signer, trade_id), and its recorded user,
  token account and mint match the accounts passed in.
- The token account's owner and mint are re-checked here, because
  instructions between begin and finalize could have changed its owner.
- `received = balance_now − balance_at_begin` uses checked subtraction:
  a decrease fails with `OutputBalanceDecreased`, never wrapping around.
- `received ≥ minimum_output`, else `MinimumOutputNotMet`, which reverts the
  entire transaction, swap included.

On success it emits `ExecutionReceipt` and closes the session, refunding its
rent to the user in the same transaction.

### `ExecutionReceipt`

`user`, `trade_id`, `output_mint`, `output_token_account`, `initial_balance`,
`final_balance`, `received_amount`, `minimum_output`, `slot`, all in raw
integer token units.

It is emitted with `emit_cpi!`, so it is stored in the transaction's inner
instructions rather than logs. Jupiter routes log heavily, and the runtime
truncates logs; inner instruction data is not truncated. Decode it with
`parseExecutionReceipts` in `client/depthguard.ts`.

Not in the event, because the program does not verify them: the input mint,
input amount, route and fees. Read those from the confirmed transaction's
pre- and post-token balances.

### Errors

| Code | Meaning |
| --- | --- |
| `ZeroMinimumOutput` | `minimum_output` was 0 |
| `MinimumOutputNotMet` | Received less than the minimum |
| `OutputBalanceDecreased` | Output balance went down |
| `FinalizeNotInTransaction` | `begin_trade` without a matching later `finalize_trade` |
| `UnauthorizedUser` | Session user is not the signer |
| `TokenAccountMismatch` | A different token account than recorded |
| `MintMismatch` | Token account or mint does not match the recorded mint |
| `TokenAccountOwnerMismatch` | Token account is not owned by the user |

Anchor's built-in errors also apply, e.g. `ConstraintSeeds` for a wrong PDA or
`AccountNotInitialized` for a missing session.

## What it protects against, and what it doesn't

It guarantees that if the transaction lands, the named token account gained at
least `minimum_output` between `begin_trade` and `finalize_trade`. Use it to
enforce a minimum computed independently of the router, for example from the
backend's reference price, or a stricter value than the router's own slippage
limit. It also catches output reduced by things the router's quote doesn't
account for, such as Token-2022 transfer fees.

It does not:
- **Limit what is spent.** The input side is not checked; that is fixed by the
  swap instruction and the user's signature.
- **Order the transaction for you.** Placing `finalize_trade` before the swap
  satisfies the program but guards nothing. Use `orderGuardedInstructions` or
  `composeJupiterGuardedTransaction` in the client, and have the wallet show
  the user the full transaction.
- **Measure native SOL.** Measure SOL output through the wSOL token account:
  finalize runs before Jupiter's cleanup instruction, which unwraps and closes
  that account. That ordering is what `composeJupiterGuardedTransaction` produces.
- **Support confidential balances.** Token-2022 accounts whose balance is
  held in confidential-transfer extensions are not measured; only `amount` is.

## Jupiter composition

Facts from Jupiter's developer docs (read 2026-12-15) and live responses:

- **The managed `/swap/v2/order` + `/swap/v2/execute` flow cannot carry
  custom instructions.** Jupiter's docs say `/execute` validates the
  transaction to prevent changes. The backend's existing `/order` +
  `/execute` flow is therefore unguarded.
- **`GET https://api.jup.ag/swap/v2/build` returns raw instructions:**
  `computeBudgetInstructions` (price only, no limit), `setupInstructions`,
  `swapInstruction` (program `JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4`),
  `cleanupInstruction`, `otherInstructions`, `tipInstruction` and
  `addressesByLookupTableAddress`.
  - Jupiter docs say `/build` transactions are not accepted by `/execute`.
    Submit them through your own RPC (or Jupiter's `/tx/v1/submit`).
  - `/build` has no Jupiter swap fee.
- **Instruction order differs from the naive one.** Jupiter's setup
  instructions create the output token account, so they must run *before*
  `begin_trade`, which reads it. Cleanup unwraps wSOL, so it must run *after*
  `finalize_trade`.
- **Size is the binding constraint.** A v0 transaction is limited to 1232
  bytes. Request the route with `maxBytes = 1232 - GUARD_BYTES_BUDGET` (220),
  so Jupiter leaves room for the guard. Without it, a 4-hop Whirlpool-only
  route plus the guard exceeded the limit. The composer then throws a clear
  error instead of producing an unsendable transaction.
- **Compute units.** `/build` sets no compute-unit limit. Simulate the
  composed transaction, then set the limit to about 1.2× the units used.

### Proven on a mainnet fork (2026-12-15)

`tests/jupiter/fork.ts` fetches a live `/build` route for 0.01 SOL → USDC,
copies the Jupiter v6 program, the DEX program, every account the route
uses and its lookup tables from mainnet into a local validator, and deploys
DepthGuard there. Results of the recorded run:

| Check | Result |
| --- | --- |
| Composed size | 941 / 1232 bytes; the guard adds **188 bytes**; 17 static + 13 looked-up accounts; 10 instructions |
| A. Guarded real swap (Whirlpool → Whirlpool) | Landed. Receipt: received 556,374 USDC units = Jupiter's quote; minimum 550,811 (`otherAmountThreshold`). 144,542 compute units. |
| B. Same route with an unreachable minimum (2× quote) | Landed and failed with `MinimumOutputNotMet`. USDC unchanged, and the user's SOL changed only by the network fee: the swap was reverted. |
| Multi-DEX route (Raydium CLMM → Raydium CLMM → Deriverse) | Compiled only, not executed: 1119 / 1232 bytes, 20 static + 28 looked-up accounts. |

What a fork does not prove: landing on real mainnet (priority fees, block
inclusion, MEV), and routes through DEXes whose programs or accounts weren't
copied in. Mainnet slot and time were warped, and the pool state is a
snapshot taken seconds after the quote.

### Client usage

```ts
import { composeJupiterGuardedTransaction, GUARD_BYTES_BUDGET } from './client/depthguard';

const build = await (await fetch(`https://api.jup.ag/swap/v2/build?${new URLSearchParams({
  inputMint, outputMint, amount, taker: user.toBase58(), slippageBps: '50',
  maxBytes: String(1232 - GUARD_BYTES_BUDGET),
})}`)).json();

const tx = await composeJupiterGuardedTransaction(program, build, {
  user, tradeId, outputTokenProgram, // owner of the output mint
  outputTokenAccount: getAssociatedTokenAddressSync(outputMint, user, false, outputTokenProgram),
  minimumOutput,                      // optional; defaults to build.otherAmountThreshold
  computeUnitLimit,                   // from simulation × 1.2
  recentBlockhash,
});
// The user signs the whole transaction in their wallet; send via your RPC.
```

For non-Jupiter swaps, use `beginTradeIx`, `finalizeTradeIx` and
`orderGuardedInstructions`. `deriveSessionPda(programId, user, tradeId)`
gives the session address.

## Layout

```
programs/depthguard/src/
  lib.rs                        entrypoints
  instructions/begin_trade.rs   session init + "finalize follows" check
  instructions/finalize_trade.rs balance check, receipt, close; unit tests
  state/execution_session.rs
  errors.rs  events.rs
client/depthguard.ts            PDA, instruction builders, Jupiter composition, receipt decoding
idl/depthguard.json, .ts        IDL and TS types (refresh with `npm run build`)
tests/execution-guard.ts        successful paths, receipt, Token-2022, rent refund
tests/atomicity.ts              begin + swap + finalize: success and full revert
tests/security.ts               authorization, substitution, PDA, state, amounts
tests/jupiter/fork.ts           real Jupiter route on a mainnet fork (network required)
```

The tests' "swap" is two SPL token transfers: input from user to a pool
keypair, output from the pool to the user. It stands in for any DEX
instruction.

## Running

Requirements: Rust, Solana/Agave CLI 4.x, Anchor CLI 0.31.1, Node 20+.

```bash
cd programs/depthguard
npm install
anchor build                 # or `npm run build`, which also refreshes idl/
cargo test                   # Rust unit tests
anchor test                  # starts a local validator, runs tests/*.ts
npm run test:jupiter-fork    # mainnet fork; needs network, ~3-5 min
```

`test:jupiter-fork` copies the accounts a live Jupiter route uses from mainnet
(`MAINNET_RPC_URL`, default public RPC) into a local validator on port 8999,
and spends only local test SOL. `JUPITER_API_KEY` is optional; keyless access
is rate limited to 0.5 requests per second.

## Deployment

**Devnet:** deployed 2026-12-15.

| | |
| --- | --- |
| Program ID | `6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc` |
| ProgramData | `Hk1XbxAbQh7RrQmbjrJA3Z9rXbWPyu98obyHmFu5t8ie` |
| Upgrade authority | `59zt1exNbAJfhijRhZxp7CDngeXv6NiahqePfNdBj4p5` (a local devnet-only keypair) |
| Deploy signature | `5bjvrqYdPmgW8S1i8V7bwYpTgTwRvVVZ8t8wTmcEoxKn6pu4x6iZ97NMkCnbKbkNui8kfBWYCpoVC68uFvjU12Cw` |

Run the test suite against devnet. `FUND_SOL` lowers the SOL handed to each test user, from 2 to 0.02:

```bash
ANCHOR_PROVIDER_URL=https://api.devnet.solana.com ANCHOR_WALLET=~/.config/solana/id.json \
  FUND_SOL=0.02 npx ts-mocha -p ./tsconfig.json -t 1000000 --exit tests/*.ts
```

The run costs about 0.7 devnet SOL in rent and transfers, and public devnet RPC rate limits make it take about 10 minutes.

**Mainnet:** not deployed. Before any deployment:

1. **Program keypair.** `target/deploy/depthguard-keypair.json` determines the
   program ID. It is git-ignored. Keep it, or generate a new one and run
   `anchor keys sync`, which rewrites `declare_id!` and `Anchor.toml`, then
   rebuild.
2. **Devnet first.**
   ```bash
   solana config set --url devnet
   anchor deploy --provider.cluster devnet
   ```
   Then run `tests/*.ts` against it (above). Jupiter does not route on
   devnet, so devnet proves the deployment and the guard with the test swap,
   not a Jupiter route.
3. **Mainnet** only after a review of this code, and with the upgrade
   authority held by a multisig or hardware wallet, never a hot keypair on
   a server:
   ```bash
   anchor deploy --provider.cluster mainnet --provider.wallet <upgrade-authority>
   solana program set-upgrade-authority <PROGRAM_ID> --new-upgrade-authority <MULTISIG>
   ```
   Or make the program immutable with `--final`.
4. Publish the IDL (`anchor idl init`), and verify the build
   (`anchor build --verifiable` / `solana-verify`).

No wallet secrets, upgrade authority or API keys are stored in this
directory.
