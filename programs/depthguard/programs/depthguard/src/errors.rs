use anchor_lang::prelude::*;

#[error_code]
pub enum DepthGuardError {
    #[msg("Trade amount must be greater than zero.")]
    InvalidAmount,
    #[msg("Trade is no longer in pending state.")]
    TradeNotPending,
    #[msg("Actual output amount is below the minimum guaranteed output.")]
    SlippageExceeded,
    #[msg("Signer is not authorized to modify this trade guard.")]
    UnauthorizedTrader,
}
