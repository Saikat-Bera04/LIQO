use anchor_lang::prelude::*;

use crate::errors::DepthGuardError;
use crate::events::TradeBegun;
use crate::state::{TradeGuard, TradeStatus};

#[derive(Accounts)]
pub struct BeginTrade<'info> {
    #[account(mut)]
    pub trader: Signer<'info>,
    #[account(
        init,
        payer = trader,
        space = 8 + TradeGuard::INIT_SPACE,
        seeds = [b"trade_guard", trader.key().as_ref()],
        bump
    )]
    pub trade_guard: Account<'info, TradeGuard>,
    pub system_program: Program<'info, System>,
}

pub fn handler(
    ctx: Context<BeginTrade>,
    input_mint: Pubkey,
    output_mint: Pubkey,
    in_amount: u64,
    min_out_amount: u64,
    max_risk_score: u8,
) -> Result<()> {
    require!(in_amount > 0 && min_out_amount > 0, DepthGuardError::InvalidAmount);

    let guard = &mut ctx.accounts.trade_guard;
    guard.trader = ctx.accounts.trader.key();
    guard.input_mint = input_mint;
    guard.output_mint = output_mint;
    guard.in_amount = in_amount;
    guard.min_out_amount = min_out_amount;
    guard.actual_out_amount = 0;
    guard.max_risk_score = max_risk_score;
    guard.status = TradeStatus::Pending;
    guard.bump = ctx.bumps.trade_guard;

    emit!(TradeBegun {
        trade_guard: guard.key(),
        trader: guard.trader,
        in_amount,
        min_out_amount,
        timestamp: Clock::get()?.unix_timestamp,
    });

    Ok(())
}
