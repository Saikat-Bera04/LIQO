use anchor_lang::prelude::*;

#[event]
pub struct TradeBegun {
    pub trade_guard: Pubkey,
    pub trader: Pubkey,
    pub in_amount: u64,
    pub min_out_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct TradeFinalized {
    pub trade_guard: Pubkey,
    pub trader: Pubkey,
    pub actual_out_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct TradeCancelled {
    pub trade_guard: Pubkey,
    pub trader: Pubkey,
    pub timestamp: i64,
}
