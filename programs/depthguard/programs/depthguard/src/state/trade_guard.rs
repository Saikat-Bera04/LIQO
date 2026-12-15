use anchor_lang::prelude::*;

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace)]
pub enum TradeStatus {
    Pending,
    Finalized,
    Cancelled,
}

#[account]
#[derive(InitSpace)]
pub struct TradeGuard {
    pub trader: Pubkey,
    pub input_mint: Pubkey,
    pub output_mint: Pubkey,
    pub in_amount: u64,
    pub min_out_amount: u64,
    pub actual_out_amount: u64,
    pub max_risk_score: u8,
    pub status: TradeStatus,
    pub bump: u8,
}
