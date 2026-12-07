# freeWallet — Spécifications

> Document de spécifications. Voir `NOTES.md` pour le journal des décisions.
> Version : 0.1 — 2026-12-07

---

## 1. Résumé exécutif

freeWallet est un portefeuille crypto **non-custodial** pour **débutants**, sans
seed phrase. Point d'entrée différenciant : **payer par téléphone** (numéro /
WhatsApp / Telegram) sans connaître l'adresse on-chain du destinataire.

Promesse : « Envoie de la crypto aussi simplement que sur Revolut ou PayPal —
sans adresse, sans phrase de récupération, avec un compte récupérable. »

## 2. Objectifs & non-objectifs

### Objectifs (v1)
- Créer un wallet en < 60 s, sans seed phrase, via passkey.
- Envoyer des USDC à un numéro de téléphone, même sans wallet en face.
- Récupérer un compte (nouvel appareil) sans seed phrase.
- Signer côté client via MPC ; le serveur ne peut jamais signer seul.

### Non-objectifs (v1)
- Bitcoin, Solana (phase 2/3).
- DeFi, staking, swaps.
- Custody totale des fonds (le serveur est co-signataire, pas dépositaire).

## 3. Personas

- **Alice, l'expéditrice** : **n'a pas de wallet freeWallet**. Elle envoie de
  l'argent à quelqu'un en connaissant seulement son numéro ; elle dépose les
  fonds depuis son propre wallet (MetaMask, exchange, Revolut…) vers l'adresse
  du contrat escrow freeWallet.
- **Bob, le destinataire débutant** : n'a pas de wallet, entend parler de
  freeWallet pour la première fois via un lien. Doit pouvoir récupérer les
  fonds en quelques écrans.

## 4. Périmètre technique (v1)

| Élément | Choix |
|---------|-------|
| Plateforme | Web d'abord (responsive), mobile ensuite |
| Chaîne (phase 1) | EVM multi-chaînes, escrow sur **L2 (Base/Arbitrum)** |
| Actif de départ | USDC |
| Custody | Hybride : MPC à seuil, serveur co-signataire |
| Authentification | Passkeys (WebAuthn), sans mot de passe |
| Signature | Côté client (WASM) + serveur (session MPC) |
| Seed phrase | **Aucune** |

## 5. Parcours utilisateurs

### 5.1 Onboarding Alice (connexion wallet)

Alice n'a pas de wallet freeWallet : elle utilise **son propre wallet**
(MetaMask, Rabby, Coinbase Wallet… via WalletConnect).

1. Elle arrive sur la page de demande de transfert.
2. Elle **connecte son wallet**.
3. Elle **signe un message** (gratuit, pattern SIWE) qui l'authentifie et déclare
   la commande : montant, téléphone de Bob.
4. La plateforme calcule l'**adresse de dépôt déterministe** de la commande
   (dérivée de `alice, montant, bob`) et l'affiche à Alice.
5. **Aucune seed phrase**, aucun mot de passe. Le MPC ne concerne pas Alice.

### 5.2 Envoi « send to phone » (Alice → Bob)

> **Deux sens possibles** — voir 5.2bis pour le cas « Bob à l'initiative ».

1. Alice se **connecte avec son wallet** et **signe un message** dans le contexte
   de la commande (voir 5.1) : elle déclare le montant et le contact de Bob, et
   s'engage à déposer.
2. Elle envoie les USDC **depuis son wallet** vers l'**adresse d'escrow
   déterministe** de la commande.
   - **Dépôt payé par Alice** (frais réseau L2 + frais de service).
3. Le **code secret** est généré ; il est partagé avec Bob (lien + code).
4. Alice partage le lien manuellement (WhatsApp/Telegram/e-mail).

**Timelock** : si non réclamé pendant **1 mois**, un remboursement automatique
vers l'adresse d'Alice est déclenché par le contrat.

### 5.2bis Bob crée son wallet sans dépôt (cas symétrique)

Bob a **déjà un freeWallet** et a besoin qu'Alice lui envoie **100 USDT**. C'est
Bob qui **fournit son adresse** à Alice.

**Il n'y a pas d'escrow dans ce sens.** Le wallet MPC de Bob possède une adresse
**permanente et réutilisable** (EOA à clé à seuil, **pas un contrat**) ; Alice
fait un **virement direct**.

1. Bob **crée son wallet** sans dépôt ni code de claim : passkey + part MPC
   locale + part serveur.
2. Il obtient une **adresse permanente réutilisable** (EOA MPC). Pas de
   déploiement, pas de gas : elle existe dès la génération de la clé.
3. Il la copie et la **fournit à Alice**.
4. Alice envoie les 100 USDT depuis son wallet → virement direct (aucun risque
   de fonds bloqués, l'adresse existe déjà).

**Ce qui manquait** : pouvoir créer un freeWallet **sans code de dépôt** — c'est
corrigé, l'onboarding autonome est un parcours à part entière.

### 5.2ter Symétrie du modèle

| | Alice initiative (sans wallet) | Bob initiative (a un wallet) |
|---|---|---|
| Mécanisme | **escrow one-shot** | **virement direct** |
| Adresse | escrow à usage unique | **wallet MPC réutilisable** |
| Ce qui circule | **lien + code secret** | **adresse de réception** |
| OTP | oui (au claim de Bob) | non |
| Frais | dépôt Alice | virement Alice |

### 5.3 Claim Bob — cas A : il a déjà un wallet

1. Bob ouvre le lien → page de claim identifiée freeWallet.
2. Saisie du **code fourni par Alice**.
3. **OTP** envoyé sur son téléphone (canal WhatsApp/Telegram en priorité).
4. Saisie de l'**adresse** de destination (ou connexion d'un wallet).
5. Confirmation → le contrat transfère les USDC vers l'adresse choisie.
   - **Retrait/frais payés par Bob.**
6. Notifications : Bob reçoit un reçu ; Alice voit « réclamé ».

### 5.4 Claim Bob — cas B : il n'a pas de wallet

1. Bob ouvre le lien, saisit le code + OTP.
2. Création **automatique et guidée** d'un wallet MPC (passkey en 2 écrans).
3. Les 50 USDC sont déposés sur ce wallet.
4. Bob peut **retirer plus tard** vers une adresse on-chain quand il en aura une.

### 5.5 Récupération (nouvel appareil)

1. Connexion → nouvelle passkey enregistrée sur l'appareil.
2. L'ancien appareil peut être **révoqué**.
3. Le serveur co-signataire participe à la reconstitution de l'accès via MPC.
4. **Aucune seed phrase** n'est jamais demandée ni affichée.

## 6. Contrat escrow (spécification fonctionnelle)

> Détails d'implémentation à écrire en phase de dev.

Fonctions attendues :
- **Factory** `createEscrow(alice, amount, bobId, nonce, claimHash, deadline)` →
  calcule l'adresse déterministe (CREATE2). **C'est Alice qui déploie** le
  contrat avec sa signature et paie le gas de création.
- **Dépôt** : une fois le contrat déployé, Alice y envoie les USDC. Payé par elle.
- `claim(preimage, recipient)` — libère les fonds si `hash(preimage) == claimHash`
  et `deadline` non atteinte. Payé par le claimer (Bob). Non-custodial : la
  plateforme ne peut pas transférer seule.
- `refund()` — après `deadline`, renvoie les fonds **à l'adresse émettrice du
  dépôt** (Alice, figée, non modifiable).
- Frais de service : à définir (prélèvement à la source ou séparé).

Contraintes :
- **Aucune clé privée** : l'escrow est un contrat qui n'obéit qu'à son code.
- **Alice déploie, mais n'est pas authority** : aucun pouvoir unilatéral sur les
  fonds ; paramètres figés au déploiement.
- Un claim ne peut réussir qu'**une fois**.
- Le remboursement ne peut aller qu'à **l'adresse émettrice du dépôt**.
- Aucun rôle « admin » capable de détourner les fonds.
- **Nonce** dans la dérivation pour éviter la réutilisation d'adresse.
- **OTP hors-chaîne** : vérifié par le serveur avant de relayer le claim.

## 7. Sécurité & conformité

- **MPC** : seuil (ex. 2 sur 2 ou 2 sur 3), lib open source auto-hébergée.
- **Passkeys** : aucune authentification par mot de passe.
- **OTP + code** : le code d'Alice est la garde principale ; l'OTP protège
  contre le SIM swap.
- **Anti-phishing** : page de claim aux couleurs de freeWallet, jamais de lien
  brut.
- **RGPD** : un téléphone = donnée personnelle ; durées de conservation et base
  légale à définir.
- **Juridique** : les fonds en escrow ne sont plus « ceux d'Alice » dès le
  dépôt → cadre à valider (VASP ?).

## 8. Roadmap

| Phase | Périmètre |
|-------|-----------|
| **1** | EVM + USDC, onboarding, send-to-phone, escrow L2, claim A/B, récupération |
| **2** | Bitcoin (secp256k1 réutilisé) |
| **3** | Solana (ed25519) |
| **4** | Mobile natif, autres actifs |

## 9. Questions ouvertes
- Chaîne exacte : **Base ou Arbitrum** ?
- Lib MPC précise (critère clé : WASM navigateur + serveur).
- Politique de frais chiffrée (montants) et seuil minimum.
- Identité de Bob : téléphone obligatoire ou alternative e-mail ? (RGPD)
- Cadre légal de l'escrow.
- Gestion des litiges (Bob injoignable, adresse erronée).
- **Rattachement dépôt ↔ commande** : résolu par l'**adresse déterministe** ;
  reste à trancher la question du **nonce** si la commande est identique.
- Adresse de remboursement : **message sender du dépôt** (Alice).
