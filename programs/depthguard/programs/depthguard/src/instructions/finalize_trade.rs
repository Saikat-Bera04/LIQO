use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::errors::DepthGuardError;
use crate::events::ExecutionReceipt;
use crate::state::ExecutionSession;

// Account order matters: `begin_trade` locates this instruction's session at
// account index 1.
#[event_cpi]
#[derive(Accounts)]
#[instruction(trade_id: u64)]
pub struct FinalizeTrade<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        mut,
        close = user,
        seeds = [ExecutionSession::SEED, user.key().as_ref(), &trade_id.to_le_bytes()],
        bump = session.bump,
        has_one = user @ DepthGuardError::UnauthorizedUser,
        has_one = output_token_account @ DepthGuardError::TokenAccountMismatch,
        has_one = output_mint @ DepthGuardError::MintMismatch,
    )]
    pub session: Account<'info, ExecutionSession>,

    // Re-checked here because instructions between begin and finalize could
    // have changed the account's owner (SetAuthority) or replaced it.
    #[account(
        token::token_program = token_program,
        constraint = output_token_account.mint == session.output_mint @ DepthGuardError::MintMismatch,
        constraint = output_token_account.owner == user.key() @ DepthGuardError::TokenAccountOwnerMismatch,
    )]
    pub output_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(mint::token_program = token_program)]
    pub output_mint: InterfaceAccount<'info, Mint>,

    pub token_program: Interface<'info, TokenInterface>,
}

pub fn handler(ctx: Context<FinalizeTrade>, trade_id: u64) -> Result<()> {
    let session = &ctx.accounts.session;
    let final_balance = ctx.accounts.output_token_account.amount;
    let received_amount =
        verified_received(session.initial_balance, final_balance, session.minimum_output)
            .map_err(|e| error!(e))?;

    emit_cpi!(ExecutionReceipt {
        user: session.user,
        trade_id,
        output_mint: session.output_mint,
        output_token_account: session.output_token_account,
        initial_balance: session.initial_balance,
        final_balance,
        received_amount,
        minimum_output: session.minimum_output,
        slot: Clock::get()?.slot,
    });
    Ok(())
}

/// The guard itself: the actual balance delta, never a quoted amount.
pub fn verified_received(
    initial_balance: u64,
    final_balance: u64,
    minimum_output: u64,
) -> core::result::Result<u64, DepthGuardError> {
    let received = final_balance
        .checked_sub(initial_balance)
        .ok_or(DepthGuardError::OutputBalanceDecreased)?;
    if received < minimum_output {
        return Err(DepthGuardError::MinimumOutputNotMet);
    }
    Ok(received)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_received_equal_to_minimum() {
        assert_eq!(verified_received(100, 150, 50).unwrap(), 50);
    }

    #[test]
    fn accepts_received_above_minimum() {
        assert_eq!(verified_received(0, 51, 50).unwrap(), 51);
    }

    #[test]
    fn rejects_received_below_minimum() {
        assert!(matches!(verified_received(100, 149, 50), Err(DepthGuardError::MinimumOutputNotMet)));
    }

    #[test]
    fn rejects_unchanged_balance() {
        assert!(matches!(verified_received(100, 100, 1), Err(DepthGuardError::MinimumOutputNotMet)));
    }

    #[test]
    fn rejects_decrease_without_underflow() {
        assert!(matches!(verified_received(1, 0, 1), Err(DepthGuardError::OutputBalanceDecreased)));
        assert!(matches!(verified_received(u64::MAX, 0, 1), Err(DepthGuardError::OutputBalanceDecreased)));
    }

    #[test]
    fn handles_u64_extremes() {
        assert_eq!(verified_received(0, u64::MAX, u64::MAX).unwrap(), u64::MAX);
        assert_eq!(verified_received(u64::MAX, u64::MAX, 0).unwrap(), 0);
        assert!(matches!(
            verified_received(1, u64::MAX, u64::MAX),
            Err(DepthGuardError::MinimumOutputNotMet)
        ));
    }
}
