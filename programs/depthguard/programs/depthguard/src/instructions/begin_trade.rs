use anchor_lang::prelude::*;
use anchor_lang::solana_program::sysvar::instructions::{
    load_current_index_checked, load_instruction_at_checked, ID as INSTRUCTIONS_SYSVAR_ID,
};
use anchor_lang::Discriminator;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::errors::DepthGuardError;
use crate::state::ExecutionSession;

#[derive(Accounts)]
#[instruction(trade_id: u64)]
pub struct BeginTrade<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        init,
        payer = user,
        space = 8 + ExecutionSession::INIT_SPACE,
        seeds = [ExecutionSession::SEED, user.key().as_ref(), &trade_id.to_le_bytes()],
        bump
    )]
    pub session: Account<'info, ExecutionSession>,

    #[account(
        token::token_program = token_program,
        constraint = output_token_account.mint == output_mint.key() @ DepthGuardError::MintMismatch,
        constraint = output_token_account.owner == user.key() @ DepthGuardError::TokenAccountOwnerMismatch,
    )]
    pub output_token_account: InterfaceAccount<'info, TokenAccount>,

    #[account(mint::token_program = token_program)]
    pub output_mint: InterfaceAccount<'info, Mint>,

    /// CHECK: address is constrained to the instructions sysvar.
    #[account(address = INSTRUCTIONS_SYSVAR_ID)]
    pub instructions_sysvar: UncheckedAccount<'info>,

    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

pub fn handler(ctx: Context<BeginTrade>, trade_id: u64, minimum_output: u64) -> Result<()> {
    require!(minimum_output > 0, DepthGuardError::ZeroMinimumOutput);

    let session_key = ctx.accounts.session.key();
    require!(
        finalize_follows(&ctx.accounts.instructions_sysvar, &session_key)?,
        DepthGuardError::FinalizeNotInTransaction
    );

    let session = &mut ctx.accounts.session;
    session.user = ctx.accounts.user.key();
    session.trade_id = trade_id;
    session.output_mint = ctx.accounts.output_mint.key();
    session.output_token_account = ctx.accounts.output_token_account.key();
    session.initial_balance = ctx.accounts.output_token_account.amount;
    session.minimum_output = minimum_output;
    session.created_slot = Clock::get()?.slot;
    session.bump = ctx.bumps.session;
    Ok(())
}

/// True if a later top-level instruction in this transaction is this
/// program's `finalize_trade` for `session`. Finalize closes the session, so
/// a session can never outlive the transaction that created it.
fn finalize_follows(sysvar: &AccountInfo, session: &Pubkey) -> Result<bool> {
    let current = load_current_index_checked(sysvar)? as usize;
    let mut index = current + 1;
    while let Ok(ix) = load_instruction_at_checked(index, sysvar) {
        if ix.program_id == crate::ID
            && ix.data.starts_with(crate::instruction::FinalizeTrade::DISCRIMINATOR)
            // Account 1 of FinalizeTrade is `session`.
            && ix.accounts.get(1).map(|m| m.pubkey) == Some(*session)
        {
            return Ok(true);
        }
        index += 1;
    }
    Ok(false)
}
