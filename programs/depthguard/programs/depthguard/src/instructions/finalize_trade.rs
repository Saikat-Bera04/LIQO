use anchor_lang::prelude::*;

use crate::errors::DepthGuardError;
use crate::events::TradeFinalized;
use crate::state::{TradeGuard, TradeStatus};

#[derive(Accounts)]
pub struct FinalizeTrade<'info> {
    pub trader: Signer<'info>,
    #[account(
        mut,
        seeds = [b"trade_guard", trader.key().as_ref()],
        bump = trade_guard.bump,
        has_one = trader @ DepthGuardError::UnauthorizedTrader
    )]
    pub trade_guard: Account<'info, TradeGuard>,
}

pub fn handler(ctx: Context<FinalizeTrade>, actual_out_amount: u64) -> Result<()> {
    let guard = &mut ctx.accounts.trade_guard;
    require!(guard.status == TradeStatus::Pending, DepthGuardError::TradeNotPending);
    require!(
        actual_out_amount >= guard.min_out_amount,
        DepthGuardError::SlippageExceeded
    );

    guard.actual_out_amount = actual_out_amount;
    guard.status = TradeStatus::Finalized;

    emit!(TradeFinalized {
        trade_guard: guard.key(),
        trader: guard.trader,
        actual_out_amount,
        timestamp: Clock::get()?.unix_timestamp,
    });

    Ok(())
}
