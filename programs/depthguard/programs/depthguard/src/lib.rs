use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS");

#[program]
pub mod depthguard {
    use super::*;

    pub fn begin_trade(
        ctx: Context<BeginTrade>,
        input_mint: Pubkey,
        output_mint: Pubkey,
        in_amount: u64,
        min_out_amount: u64,
        max_risk_score: u8,
    ) -> Result<()> {
        instructions::begin_trade::handler(
            ctx,
            input_mint,
            output_mint,
            in_amount,
            min_out_amount,
            max_risk_score,
        )
    }

    pub fn finalize_trade(ctx: Context<FinalizeTrade>, actual_out_amount: u64) -> Result<()> {
        instructions::finalize_trade::handler(ctx, actual_out_amount)
    }

    pub fn cancel_trade(ctx: Context<CancelTrade>) -> Result<()> {
        instructions::cancel_trade::handler(ctx)
    }
}
