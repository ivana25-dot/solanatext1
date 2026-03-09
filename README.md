#Solana Journal — dApp on-chain

Aplicación descentralizada CRUD construida en Solana usando Rust, Anchor y PDAs.

## ecnologías
- **Smart Contract:** Rust + Anchor 0.32
- **Blockchain:** Solana Devnet
- **Frontend:** Next.js 14 + TypeScript
- **Wallet:** Phantom / Solflare via @solana/wallet-adapter
- **Almacenamiento:** PDAs (Program Derived Addresses)

## Funcionalidades
- ✅ Crear entradas on-chain
- ✅ Leer todas tus entradas
- ✅ Editar entradas existentes
- ✅ Eliminar entradas y recuperar rent
- ✅ Autenticación via wallet de Solana

## Cómo funcionan los PDAs
Cada entrada se guarda en una cuenta PDA derivada de:
seeds = ["journal_entry", wallet_pubkey, title]

## Program ID (Devnet)
Fk1rj1Th6mcGavBwKqBHHj6QnoJo8mkSe5CLp7hkEHfG

##  Estructura
- /programs/journal — Programa Rust (smart contract)
- /journal-frontend — Frontend Next.js
