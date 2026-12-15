import { expect } from 'chai';
import { Keypair } from '@solana/web3.js';
import {
  AuthorityType,
  TOKEN_2022_PROGRAM_ID,
  createAccount,
  createSetAuthorityInstruction,
  createTransferCheckedInstruction,
} from '@solana/spl-token';
import { deriveSessionPda, finalizeTradeIx } from '../client/depthguard';
import {
  DECIMALS,
  U64_MAX,
  connection,
  expectFailure,
  fund,
  guardAccounts,
  guardIxs,
  mockSwap,
  program,
  provider,
  randomTradeId,
  setupMarket,
  tokenBalance,
} from './utils/setup';

const payer = (provider.wallet as any).payer as Keypair;

describe('security', () => {
  describe('authorization', () => {
    it('rejects finalize signed by someone other than the trade user', async () => {
      const m = await setupMarket();
      const attacker = Keypair.generate();
      await fund(attacker.publicKey);
      const tradeId = randomTradeId();
      const { begin } = await guardIxs(m, tradeId, 1n);
      const [userSession] = deriveSessionPda(program.programId, m.user.publicKey, tradeId);
      const finalize = await finalizeTradeIx(program, guardAccounts(m, { user: attacker.publicKey, session: userSession }), tradeId);
      await expectFailure([begin, ...mockSwap(m, 1n, 1n), finalize], [m.user, m.pool, attacker], 'ConstraintSeeds');
    });

    it('rejects a begin_trade that names a token account owned by someone else', async () => {
      const m = await setupMarket();
      const attacker = Keypair.generate();
      await fund(attacker.publicKey);
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n, { user: attacker.publicKey });
      await expectFailure([begin, finalize], [attacker], 'TokenAccountOwnerMismatch');
    });

    it('rejects when the output account owner is changed between begin and finalize', async () => {
      const m = await setupMarket();
      const attacker = Keypair.generate();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n);
      const hijack = createSetAuthorityInstruction(m.userOut, m.user.publicKey, AuthorityType.AccountOwner, attacker.publicKey);
      await expectFailure([begin, ...mockSwap(m, 1n, 5n), hijack, finalize], [m.user, m.pool], 'TokenAccountOwnerMismatch');
    });
  });

  describe('account substitution', () => {
    it('rejects an output token account whose mint differs from the output mint', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n, { outputMint: m.inputMint });
      await expectFailure([begin, finalize], [m.user], 'MintMismatch');
    });

    it('rejects a different output mint at finalize than the one recorded', async () => {
      const m = await setupMarket();
      const tradeId = randomTradeId();
      const { begin } = await guardIxs(m, tradeId, 1n);
      const finalize = await finalizeTradeIx(program, guardAccounts(m, { outputMint: m.inputMint }), tradeId);
      await expectFailure([begin, ...mockSwap(m, 1n, 5n), finalize], [m.user, m.pool], 'MintMismatch');
    });

    it('rejects a different token account at finalize, even one the user owns with the right mint', async () => {
      const m = await setupMarket();
      const tradeId = randomTradeId();
      const other = await createAccount(connection, payer, m.outputMint, m.user.publicKey, Keypair.generate(), { commitment: 'confirmed' });
      const { begin } = await guardIxs(m, tradeId, 10n);
      const finalize = await finalizeTradeIx(program, guardAccounts(m, { outputTokenAccount: other }), tradeId);
      const swapIntoOther = createTransferCheckedInstruction(m.poolOut, m.outputMint, other, m.pool.publicKey, 10n, DECIMALS);
      await expectFailure([begin, swapIntoOther, finalize], [m.user, m.pool], 'TokenAccountMismatch');
    });

    it('rejects a token program that does not own the output mint', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n, { tokenProgram: TOKEN_2022_PROGRAM_ID });
      await expectFailure([begin, finalize], [m.user], /ConstraintTokenTokenProgram|ConstraintMintTokenProgram/);
    });
  });

  describe('session PDA', () => {
    it('rejects a session address that is not the PDA for (user, trade_id)', async () => {
      const m = await setupMarket();
      const tradeId = randomTradeId();
      const [wrong] = deriveSessionPda(program.programId, m.user.publicKey, tradeId + 1n);
      const { begin, finalize } = await guardIxs(m, tradeId, 1n, { session: wrong });
      await expectFailure([begin, finalize], [m.user], 'ConstraintSeeds');
    });

    it('rejects finalize called with a trade_id that does not match the session', async () => {
      const m = await setupMarket();
      const tradeId = randomTradeId();
      const { begin } = await guardIxs(m, tradeId, 1n);
      const [session] = deriveSessionPda(program.programId, m.user.publicKey, tradeId);
      const finalize = await finalizeTradeIx(program, guardAccounts(m, { session }), tradeId + 1n);
      await expectFailure([begin, ...mockSwap(m, 1n, 1n), finalize], [m.user, m.pool], 'ConstraintSeeds');
    });

    it('rejects duplicate initialization of the same session', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n);
      await expectFailure([begin, begin, ...mockSwap(m, 1n, 1n), finalize], [m.user, m.pool], 'already in use');
    });
  });

  describe('session state', () => {
    it('rejects begin_trade with no finalize_trade later in the transaction', async () => {
      const m = await setupMarket();
      const { begin } = await guardIxs(m, randomTradeId(), 1n);
      await expectFailure([begin, ...mockSwap(m, 1n, 1n)], [m.user, m.pool], 'FinalizeNotInTransaction');
    });

    it('rejects begin_trade when the only finalize_trade is for a different session', async () => {
      const m = await setupMarket();
      const a = await guardIxs(m, 1n, 1n);
      const b = await guardIxs(m, 2n, 1n);
      await expectFailure([a.begin, ...mockSwap(m, 1n, 1n), b.finalize], [m.user, m.pool], 'FinalizeNotInTransaction');
    });

    it('rejects finalize_trade placed before begin_trade', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n);
      await expectFailure([finalize, begin], [m.user], /AccountNotInitialized/);
    });

    it('rejects finalize_trade without a session', async () => {
      const m = await setupMarket();
      const { finalize } = await guardIxs(m, randomTradeId(), 1n);
      await expectFailure([...mockSwap(m, 1n, 1n), finalize], [m.user, m.pool], 'AccountNotInitialized');
    });

    it('rejects a second finalize_trade for an already closed session', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n);
      await expectFailure([begin, ...mockSwap(m, 1n, 1n), finalize, finalize], [m.user, m.pool], /AccountNotInitialized|AccountOwnedByWrongProgram/);
    });
  });

  describe('amounts', () => {
    it('rejects a zero minimum output', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 0n);
      await expectFailure([begin, finalize], [m.user], 'ZeroMinimumOutput');
    });

    it('rejects output one unit below the minimum', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 100n);
      await expectFailure([begin, ...mockSwap(m, 1n, 99n), finalize], [m.user, m.pool], 'MinimumOutputNotMet');
    });

    it('rejects a decrease of the output balance (no underflow)', async () => {
      const m = await setupMarket(undefined, 1_000n);
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 1n);
      const drain = createTransferCheckedInstruction(m.userOut, m.outputMint, m.poolOut, m.user.publicKey, 10n, DECIMALS);
      await expectFailure([begin, drain, finalize], [m.user], 'OutputBalanceDecreased');
      expect(await tokenBalance(m.userOut)).to.equal(1_000n);
    });

    it('rejects u64::MAX minimum without overflow', async () => {
      const m = await setupMarket();
      const { begin, finalize } = await guardIxs(m, randomTradeId(), U64_MAX);
      await expectFailure([begin, ...mockSwap(m, 1n, 1_000_000n), finalize], [m.user, m.pool], 'MinimumOutputNotMet');
    });

    it('does not count tokens that arrive before begin_trade', async () => {
      const m = await setupMarket(undefined, 0n);
      const { begin, finalize } = await guardIxs(m, randomTradeId(), 100n);
      await expectFailure([...mockSwap(m, 1n, 100n), begin, finalize], [m.user, m.pool], 'MinimumOutputNotMet');
    });
  });
});
