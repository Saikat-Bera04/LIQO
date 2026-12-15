use anchor_lang::prelude::*;

use crate::errors::DepthGuardError;
use crate::events::TradeCancelled;
use crate::state::{TradeGuard, TradeStatus};

#[derive(Accounts)]
pub struct CancelTrade<'info> {
    pub trader: Signer<'info>,
    #[account(
        mut,
        seeds = [b"trade_guard", trader.key().as_ref()],
        bump = trade_guard.bump,
        has_one = trader @ DepthGuardError::UnauthorizedTrader
    )]
    pub trade_guard: Account<'info, TradeGuard>,
}

pub fn handler(ctx: Context<CancelTrade>) -> Result<()> {
    let guard = &mut ctx.accounts.trade_guard;
    require!(guard.status == TradeStatus::Pending, DepthGuardError::TradeNotPending);

    guard.status = TradeStatus::Cancelled;

    emit!(TradeCancelled {
        trade_guard: guard.key(),
        trader: guard.trader,
        timestamp: Clock::get()?.unix_timestamp,
    });

    Ok(())
}
