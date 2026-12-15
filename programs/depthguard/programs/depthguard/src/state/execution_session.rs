use anchor_lang::prelude::*;

/// Temporary per-trade state. PDA seeds: ["execution", user, trade_id (u64 LE)].
///
/// The account only lives inside a single transaction: `begin_trade` creates
/// it and refuses to run unless a matching `finalize_trade` follows in the same
/// transaction, which closes it. Its existence is therefore its state (open);
/// no status field is needed.
#[account]
#[derive(InitSpace)]
pub struct ExecutionSession {
    pub user: Pubkey,
    pub trade_id: u64,
    pub output_mint: Pubkey,
    pub output_token_account: Pubkey,
    pub initial_balance: u64,
    pub minimum_output: u64,
    pub created_slot: u64,
    pub bump: u8,
}

impl ExecutionSession {
    pub const SEED: &'static [u8] = b"execution";
}
