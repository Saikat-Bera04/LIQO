import { expect } from 'chai';
import { TOKEN_2022_PROGRAM_ID } from '@solana/spl-token';
import { deriveSessionPda } from '../client/depthguard';
import {
  connection,
  expectSuccess,
  guardIxs,
  mockSwap,
  program,
  randomTradeId,
  setupMarket,
  tokenBalance,
} from './utils/setup';

describe('execution guard: successful trades', () => {
  it('accepts output exactly equal to the minimum and emits a receipt', async () => {
    const m = await setupMarket(undefined, 1_000n);
    const tradeId = randomTradeId();
    const { begin, finalize } = await guardIxs(m, tradeId, 500n);
    const lamportsBefore = await connection.getBalance(m.user.publicKey, 'confirmed');

    const receipts = await expectSuccess([begin, ...mockSwap(m, 100n, 500n), finalize], [m.user, m.pool]);

    expect(receipts).to.have.length(1);
    const r = receipts[0]!;
    expect(r.user.toBase58()).to.equal(m.user.publicKey.toBase58());
    expect(r.tradeId).to.equal(tradeId);
    expect(r.outputMint.toBase58()).to.equal(m.outputMint.toBase58());
    expect(r.outputTokenAccount.toBase58()).to.equal(m.userOut.toBase58());
    expect(r.initialBalance).to.equal(1_000n);
    expect(r.finalBalance).to.equal(1_500n);
    expect(r.receivedAmount).to.equal(500n);
    expect(r.minimumOutput).to.equal(500n);
    expect(r.slot > 0n).to.equal(true);

    // Session closed inside the same transaction and its rent refunded in full.
    const [session] = deriveSessionPda(program.programId, m.user.publicKey, tradeId);
    expect(await connection.getAccountInfo(session, 'confirmed')).to.equal(null);
    expect(await connection.getBalance(m.user.publicKey, 'confirmed')).to.equal(lamportsBefore);
  });

  it('accepts output above the minimum and reports the actual amount, not the minimum', async () => {
    const m = await setupMarket(undefined, 0n);
    const { begin, finalize } = await guardIxs(m, randomTradeId(), 500n);
    const [r] = await expectSuccess([begin, ...mockSwap(m, 100n, 777n), finalize], [m.user, m.pool]);
    expect(r!.initialBalance).to.equal(0n);
    expect(r!.receivedAmount).to.equal(777n);
    expect(await tokenBalance(m.userOut)).to.equal(777n);
  });

  it('works with a Token-2022 output mint', async () => {
    const m = await setupMarket(TOKEN_2022_PROGRAM_ID, 10n);
    const { begin, finalize } = await guardIxs(m, randomTradeId(), 90n);
    const [r] = await expectSuccess([begin, ...mockSwap(m, 1n, 90n), finalize], [m.user, m.pool]);
    expect(r!.receivedAmount).to.equal(90n);
    expect(await tokenBalance(m.userOut, TOKEN_2022_PROGRAM_ID)).to.equal(100n);
  });

  it('leaves no state behind: the same trade id can be reused after finalization', async () => {
    const m = await setupMarket();
    const tradeId = randomTradeId();
    for (let i = 0; i < 2; i++) {
      const { begin, finalize } = await guardIxs(m, tradeId, 10n);
      const [r] = await expectSuccess([begin, ...mockSwap(m, 1n, 10n), finalize], [m.user, m.pool]);
      expect(r!.tradeId).to.equal(tradeId);
    }
  });

  it('supports two independent guarded trades in one transaction', async () => {
    const m = await setupMarket(undefined, 0n);
    const a = await guardIxs(m, 1n, 5n);
    const b = await guardIxs(m, 2n, 7n);
    const receipts = await expectSuccess(
      [a.begin, ...mockSwap(m, 1n, 5n), a.finalize, b.begin, ...mockSwap(m, 1n, 7n), b.finalize],
      [m.user, m.pool],
    );
    expect(receipts.map((r) => r.receivedAmount)).to.deep.equal([5n, 7n]);
  });
});
