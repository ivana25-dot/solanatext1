use anchor_lang::prelude::*;

declare_id!("Fk1rj1Th6mcGavBwKqBHHj6QnoJo8mkSe5CLp7hkEHfG");

#[program]
pub mod journal {
    use super::*;

    /// Crea una nueva entrada en el journal
    /// PDA derivada de: ["journal_entry", author.key(), title]
    pub fn create_journal_entry(
        ctx: Context<CreateEntry>,
        title: String,
        message: String,
    ) -> Result<()> {
        require!(title.len() > 0 && title.len() <= 50, JournalError::TitleTooLong);
        require!(message.len() > 0 && message.len() <= 1000, JournalError::MessageTooLong);

        let entry = &mut ctx.accounts.journal_entry;
        entry.owner   = ctx.accounts.owner.key();
        entry.title   = title;
        entry.message = message;
        entry.created_at = Clock::get()?.unix_timestamp;
        entry.updated_at = Clock::get()?.unix_timestamp;

        msg!("Entrada creada: {}", entry.title);
        Ok(())
    }

    /// Actualiza el mensaje de una entrada existente
    pub fn update_journal_entry(
        ctx: Context<UpdateEntry>,
        _title: String,       // usado solo como seed para encontrar el PDA
        new_message: String,
    ) -> Result<()> {
        require!(new_message.len() > 0 && new_message.len() <= 1000, JournalError::MessageTooLong);

        let entry = &mut ctx.accounts.journal_entry;
        entry.message    = new_message;
        entry.updated_at = Clock::get()?.unix_timestamp;

        msg!("Entrada actualizada: {}", entry.title);
        Ok(())
    }

    /// Elimina una entrada (cierra la cuenta PDA y devuelve el rent al owner)
    pub fn delete_journal_entry(
        _ctx: Context<DeleteEntry>,
        title: String,
    ) -> Result<()> {
        msg!("Entrada eliminada: {}", title);
        Ok(())
    }
}

// ─────────────────────────────────────────────
//  CONTEXTS (instrucciones + cuentas requeridas)
// ─────────────────────────────────────────────

#[derive(Accounts)]
#[instruction(title: String)]
pub struct CreateEntry<'info> {
    #[account(
        init,
        seeds = [b"journal_entry", owner.key().as_ref(), title.as_bytes()],
        bump,
        payer = owner,
        space = JournalEntryState::space(&title),
    )]
    pub journal_entry: Account<'info, JournalEntryState>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(title: String)]
pub struct UpdateEntry<'info> {
    #[account(
        mut,
        seeds = [b"journal_entry", owner.key().as_ref(), title.as_bytes()],
        bump,
        realloc = JournalEntryState::space(&title),
        realloc::payer = owner,
        realloc::zero = true,
    )]
    pub journal_entry: Account<'info, JournalEntryState>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(title: String)]
pub struct DeleteEntry<'info> {
    #[account(
        mut,
        seeds = [b"journal_entry", owner.key().as_ref(), title.as_bytes()],
        bump,
        close = owner,   // cierra la cuenta y devuelve lamports al owner
    )]
    pub journal_entry: Account<'info, JournalEntryState>,

    #[account(mut)]
    pub owner: Signer<'info>,

    pub system_program: Program<'info, System>,
}

// ─────────────────────────────────────────────
//  ESTADO ON-CHAIN (lo que se guarda en el PDA)
// ─────────────────────────────────────────────

#[account]
pub struct JournalEntryState {
    pub owner:      Pubkey,   // 32 bytes
    pub title:      String,   // 4 + N bytes
    pub message:    String,   // 4 + N bytes
    pub created_at: i64,      // 8 bytes
    pub updated_at: i64,      // 8 bytes
}

impl JournalEntryState {
    /// Calcula el espacio necesario dinámicamente
    /// discriminador(8) + pubkey(32) + title(4+50) + message(4+1000) + timestamps(16)
    pub fn space(title: &str) -> usize {
        8           // discriminador de Anchor
        + 32        // owner pubkey
        + 4 + title.len().min(50)  // title string
        + 4 + 1000  // message string (máximo)
        + 8         // created_at
        + 8         // updated_at
    }
}

// ─────────────────────────────────────────────
//  ERRORES PERSONALIZADOS
// ─────────────────────────────────────────────

#[error_code]
pub enum JournalError {
    #[msg("El título no puede estar vacío ni superar 50 caracteres")]
    TitleTooLong,
    #[msg("El mensaje no puede estar vacío ni superar 1000 caracteres")]
    MessageTooLong,
    #[msg("No tienes permiso para modificar esta entrada")]
    Unauthorized,
}
