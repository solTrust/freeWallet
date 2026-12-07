# freeWallet — Monorepo

Trois briques, dans l'ordre de la spec (`SPECS.md`, `NOTES.md`) :

| Dossier | Techno | Rôle |
|---------|--------|------|
| `contracts/` | Solidity + Foundry | Escrow déterministe (CREATE2), claim par hash secret, refund timelock |
| `backend/`  | Node + TypeScript + PostgreSQL (postgres.js) | API : commandes, OTP, lien de claim, relai du claim |
| `frontend/` | TypeScript (Vite + React) | Upstream : Alice (signature + dépôt), Bob (claim / création wallet) |

## Démarrage rapide

```bash
# contrats
cd contracts && forge build && forge test

# backend
cd backend && npm install && cp .env.example .env && npm run db:migrate && npm run dev

# frontend
cd frontend && npm install && npm run dev
```

## Ordre de lecture

1. `contracts/src/FreeWalletEscrow.sol` — le cœur crypto (machine à états).
2. `contracts/src/FreeWalletFactory.sol` — déploiement déterministe par Alice.
3. `backend/src/` — API et flux OTP / claim.
4. `frontend/src/` — parcours Alice et Bob.

## Nomenclature

- **commande** = une demande de transfert (Alice → Bob), identifiée par `orderId`.
- **nonce** = garantit une adresse escrow unique par commande.
- **claimHash** = `keccak256(preimage)` ; la préimage est le code secret du lien.
- **deadline** = timestamp du refund automatique.
