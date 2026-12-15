import { expect } from 'chai';
import { deriveSessionPda } from '../client/depthguard';
import {
  connection,
  expectFailure,
  expectSuccess,
  guardIxs,
  mockSwap,
  program,
  randomTradeId,
  setupMarket,
  tokenBalance,
} from './utils/setup';

/**
 * The core property: begin_trade + swap + finalize_trade in ONE transaction.
 * If finalize rejects, the swap is reverted with it.
 */
describe('atomicity: begin_trade + swap + finalize_trade', () => {
  it('A. sufficient output: swap settles, receipt emitted, session closed', async () => {
    const m = await setupMarket(undefined, 0n);
    const tradeId = randomTradeId();
    const { begin, finalize } = await guardIxs(m, tradeId, 1_000n);

    const receipts = await expectSuccess([begin, ...mockSwap(m, 400n, 1_200n), finalize], [m.user, m.pool]);

    expect(receipts).to.have.length(1);
    expect(receipts[0]!.receivedAmount).to.equal(1_200n);
    expect(await tokenBalance(m.userIn)).to.equal(1_000_000n - 400n);
    expect(await tokenBalance(m.userOut)).to.equal(1_200n);
    const [session] = deriveSessionPda(program.programId, m.user.publicKey, tradeId);
    expect(await connection.getAccountInfo(session, 'confirmed')).to.equal(null);
  });

  it('B. insufficient output: the landed transaction fails and every effect is reverted', async () => {
    const m = await setupMarket(undefined, 50n);
    const tradeId = randomTradeId();
    const { begin, finalize } = await guardIxs(m, tradeId, 1_000n);
    const before = {
      userIn: await tokenBalance(m.userIn),
      userOut: await tokenBalance(m.userOut),
      poolIn: await tokenBalance(m.poolIn),
      poolOut: await tokenBalance(m.poolOut),
      userLamports: await connection.getBalance(m.user.publicKey, 'confirmed'),
    };

    // Preflight is skipped: the validator executes and records the failure.
    const landed = await expectFailure([begin, ...mockSwap(m, 400n, 999n), finalize], [m.user, m.pool], 'MinimumOutputNotMet');

    // Failure is at finalize_trade (instruction index 3), after the swap ran.
    expect(JSON.stringify(landed.err)).to.include('"InstructionError":[3');
    // Swap reverted on both sides, and session creation (rent) reverted too.
    expect(await tokenBalance(m.userIn)).to.equal(before.userIn);
    expect(await tokenBalance(m.userOut)).to.equal(before.userOut);
    expect(await tokenBalance(m.poolIn)).to.equal(before.poolIn);
    expect(await tokenBalance(m.poolOut)).to.equal(before.poolOut);
    expect(await connection.getBalance(m.user.publicKey, 'confirmed')).to.equal(before.userLamports);
    const [session] = deriveSessionPda(program.programId, m.user.publicKey, tradeId);
    expect(await connection.getAccountInfo(session, 'confirmed')).to.equal(null);
  });
});
