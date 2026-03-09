use anchor_lang::prelude::*;

declare_id!("B3z37U4VEmgiys8wbfqwAweBWNRyRXBpGykB5dY8oyPB");

#[program]
pub mod journal_dapp {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        msg!("Greetings from: {:?}", ctx.program_id);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize {}
