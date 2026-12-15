use anchor_lang::prelude::*;

pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("6gMmVMju3Gom9tpdBrXBFtSSJuzLTtyYTc1WY3uiF1zc");

/// DepthGuard is a non-custodial execution guard. It never holds or moves
/// user funds. `begin_trade` records the user's output-token balance,
/// external swap instructions run, and `finalize_trade` reverts the whole
/// transaction unless the balance grew by at least `minimum_output`.
#[program]
pub mod depthguard {
    use super::*;

    pub fn begin_trade(ctx: Context<BeginTrade>, trade_id: u64, minimum_output: u64) -> Result<()> {
        instructions::begin_trade::handler(ctx, trade_id, minimum_output)
    }

    pub fn finalize_trade(ctx: Context<FinalizeTrade>, trade_id: u64) -> Result<()> {
        instructions::finalize_trade::handler(ctx, trade_id)
    }
}
