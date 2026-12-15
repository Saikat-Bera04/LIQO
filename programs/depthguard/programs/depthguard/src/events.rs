use anchor_lang::prelude::*;

/// Emitted by `finalize_trade` via self-CPI (`emit_cpi!`), so it survives
/// log truncation in log-heavy swap transactions. All amounts are raw
/// integer token units of `output_mint`.
///
/// Not included, because the program does not verify them: input mint,
/// input amount, route and fees. Read those from the transaction's
/// pre/post token balances.
#[event]
pub struct ExecutionReceipt {
    pub user: Pubkey,
    pub trade_id: u64,
    pub output_mint: Pubkey,
    pub output_token_account: Pubkey,
    pub initial_balance: u64,
    pub final_balance: u64,
    pub received_amount: u64,
    pub minimum_output: u64,
    pub slot: u64,
}
