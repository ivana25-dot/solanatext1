import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Journal } from "../target/types/journal";
import { expect } from "chai";

describe("journal", () => {
  // Configura el cliente con el proveedor local
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Journal as Program<Journal>;
  const owner = provider.wallet as anchor.Wallet;

  // Título de prueba (es parte del seed del PDA)
  const TEST_TITLE = "Mi Primera Entrada";
  const TEST_MESSAGE = "Hola Solana! Esta es mi primera entrada en el journal.";

  // Función helper para derivar el PDA
  const getJournalPDA = (title: string) => {
    return anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("journal_entry"),
        owner.publicKey.toBuffer(),
        Buffer.from(title),
      ],
      program.programId
    );
  };

  // ──────────────────────────────────────────
  //  TEST 1: Crear una entrada
  // ──────────────────────────────────────────
  it("✅ Crea una entrada en el journal", async () => {
    const [journalPDA] = getJournalPDA(TEST_TITLE);

    await program.methods
      .createJournalEntry(TEST_TITLE, TEST_MESSAGE)
      .accounts({
        journalEntry: journalPDA,
        owner: owner.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    // Verificar que el estado se guardó correctamente
    const entry = await program.account.journalEntryState.fetch(journalPDA);

    expect(entry.title).to.equal(TEST_TITLE);
    expect(entry.message).to.equal(TEST_MESSAGE);
    expect(entry.owner.toBase58()).to.equal(owner.publicKey.toBase58());
    expect(entry.createdAt.toNumber()).to.be.greaterThan(0);

    console.log("📝 Entrada creada en PDA:", journalPDA.toBase58());
    console.log("   Título:", entry.title);
    console.log("   Mensaje:", entry.message);
  });

  // ──────────────────────────────────────────
  //  TEST 2: Actualizar una entrada
  // ──────────────────────────────────────────
  it("✅ Actualiza el mensaje de una entrada", async () => {
    const [journalPDA] = getJournalPDA(TEST_TITLE);
    const NEW_MESSAGE = "Mensaje actualizado: Solana es increíble!";

    await program.methods
      .updateJournalEntry(TEST_TITLE, NEW_MESSAGE)
      .accounts({
        journalEntry: journalPDA,
        owner: owner.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    const entry = await program.account.journalEntryState.fetch(journalPDA);

    expect(entry.message).to.equal(NEW_MESSAGE);
    expect(entry.updatedAt.toNumber()).to.be.greaterThanOrEqual(
      entry.createdAt.toNumber()
    );

    console.log("✏️  Entrada actualizada");
    console.log("   Nuevo mensaje:", entry.message);
  });

  // ──────────────────────────────────────────
  //  TEST 3: Leer todas las entradas del owner
  // ──────────────────────────────────────────
  it("✅ Lee todas las entradas del owner", async () => {
    // Crear una segunda entrada para la prueba
    const TITLE_2 = "Segunda Entrada";
    const [pda2] = getJournalPDA(TITLE_2);

    await program.methods
      .createJournalEntry(TITLE_2, "Contenido de la segunda entrada")
      .accounts({
        journalEntry: pda2,
        owner: owner.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    // Filtrar por owner
    const entries = await program.account.journalEntryState.all([
      {
        memcmp: {
          offset: 8, // después del discriminador de Anchor
          bytes: owner.publicKey.toBase58(),
        },
      },
    ]);

    expect(entries.length).to.be.greaterThanOrEqual(2);
    console.log(`📚 Total de entradas del owner: ${entries.length}`);
    entries.forEach((e) => console.log("   -", e.account.title));
  });

  // ──────────────────────────────────────────
  //  TEST 4: Eliminar una entrada
  // ──────────────────────────────────────────
  it("✅ Elimina una entrada y recupera el rent", async () => {
    const [journalPDA] = getJournalPDA(TEST_TITLE);

    const balanceBefore = await provider.connection.getBalance(owner.publicKey);

    await program.methods
      .deleteJournalEntry(TEST_TITLE)
      .accounts({
        journalEntry: journalPDA,
        owner: owner.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    // Verificar que la cuenta fue cerrada
    const accountInfo = await provider.connection.getAccountInfo(journalPDA);
    expect(accountInfo).to.be.null;

    const balanceAfter = await provider.connection.getBalance(owner.publicKey);
    expect(balanceAfter).to.be.greaterThan(balanceBefore);

    console.log("🗑️  Entrada eliminada, cuenta PDA cerrada");
    console.log(
      `   Rent recuperado: ${(balanceAfter - balanceBefore) / anchor.web3.LAMPORTS_PER_SOL} SOL`
    );
  });

  // ──────────────────────────────────────────
  //  TEST 5: Error - título vacío
  // ──────────────────────────────────────────
  it("❌ Falla si el título está vacío", async () => {
    const [pda] = getJournalPDA("");

    try {
      await program.methods
        .createJournalEntry("", "algún mensaje")
        .accounts({
          journalEntry: pda,
          owner: owner.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .rpc();
      expect.fail("Debería haber fallado");
    } catch (err: any) {
      expect(err.message).to.include("TitleTooLong");
      console.log("✅ Error capturado correctamente:", err.error?.errorMessage);
    }
  });
});
