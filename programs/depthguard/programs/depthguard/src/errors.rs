use anchor_lang::prelude::*;

#[error_code]
pub enum DepthGuardError {
    #[msg("Minimum output must be greater than zero.")]
    ZeroMinimumOutput,
    #[msg("Output token account balance is below the required minimum output.")]
    MinimumOutputNotMet,
    #[msg("Output token account balance decreased during the trade.")]
    OutputBalanceDecreased,
    #[msg("begin_trade requires a matching finalize_trade later in the same transaction.")]
    FinalizeNotInTransaction,
    #[msg("Signer is not the user who began this trade.")]
    UnauthorizedUser,
    #[msg("Output token account does not match the account recorded for this trade.")]
    TokenAccountMismatch,
    #[msg("Output token account mint does not match the expected mint.")]
    MintMismatch,
    #[msg("Output token account is not owned by the user.")]
    TokenAccountOwnerMismatch,
}
