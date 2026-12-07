# freeWallet — Notes de conception

> Fichier de travail. On y consigne les décisions au fil de la discussion.

## 1. Vision

**freeWallet** — un portefeuille crypto centré sur la simplicité et l'appropriation par
l'utilisateur. « free » = libre : les clés restent chez l'utilisateur.

Décidé :
- [x] Type : **portefeuille crypto** (clés privées, tokens, blockchain)
- [x] Plateformes : **web d'abord**, puis mobile
- [x] Priorité : **cadrer la conception** avant tout code
- [x] Custody : **hybride** → non-custodial par défaut, avec un service de
      récupération / sauvegarde côté serveur. Les clés ne quittent pas l'appareil
      en clair ; le serveur ne détient jamais de clé utilisable seul.
- [x] Public : **débutants crypto** → sécurité par défaut, pédagogie, garde-fous
- [x] Récupération : **MPC wallet** (signature à seuil, pas de seed phrase unique)
- [x] Blockchains : **Bitcoin + EVM + Solana** (cible long terme)
- [x] Stack MPC : **lib open source auto-hébergée** (contrôle total, pas de tiers)
- [x] Phase 1 : **EVM seul** (valider le concept), puis BTC, puis Solana
- [x] Différenciateur : **simplicité sans seed** (promesse n°1)
- [x] Modèle : **gratuit + partenariats** (ramp, échange), sans toucher aux clés
- [x] Auth : **passkeys** (FIDO, sans mot de passe)

À définir :
- [ ] Lib MPC précise (candidats à évaluer)
- [ ] Modèle de partenariats (qui, comment, cadre légal)
- [ ] Parcours UX détaillé

## 1bis. Implications du mode hybride (débutants)

Le couple « hybride + débutants » fixe plusieurs contraintes :

- **MPC wallet** : pas de seed phrase unique à mémoriser. La clé de signature est
  répartie en parts (ex. appareil + serveur). La signature nécessite un seuil de
  parts (ex. 2 sur 2 ou 2 sur 3) → une part seule ne permet jamais de signer.
- **Récupération** : si l'appareil est perdu, le serveur détient une part ;
  l'utilisateur prouve son identité (passkey sur un nouvel appareil) et récupère
  l'accès sans seed phrase. **C'est le vrai « hybride » : le serveur est un
  co-signataire, pas un dépositaire.**
- **Garde-fous** : validation d'adresse, avertissements d'envoi, simulation avant
  signature.
- **Pédagogie** : expliquer le modèle MPC sans jargon, onboarding guidé.
- **Risque à gérer** : disponibilité du co-signataire (si le serveur est down, pas
  de signature) → prévoir un mode de secours et une transparence sur ce point.

## 1ter. Blockchains de départ — décision

Cible : **Bitcoin + EVM (multi-chaînes) + Solana**.

| Écosystème | Signature | Notes |
|------------|-----------|-------|
| Bitcoin | ECDSA secp256k1 (BIP340/341 possible) | MPC ECDSA, adresses bech32/segwit |
| EVM | ECDSA secp256k1 | Ethereum, Base, Arbitrum, Polygon… |
| Solana | EdDSA (ed25519) | Signature et format différents |

**Implications MPC** :
- Bitcoin et EVM partagent **secp256k1** → une même infrastructure de signature
  peut couvrir les deux.
- Solana utilise **ed25519** → implémentation MPC distincte, à prévoir séparément.
- Les implémentations MPC ECDSA et EdDSA sont les plus délicates du projet ;
  envisager une lib éprouvée (ex. libs open source de seuil) plutôt que du sur-mesure.

Recommandation de séquencement : **EVM d'abord** (phase 1, valide le concept avec
une seule chaîne et une seule implémentation MPC), **Bitcoin en phase 2**
(secp256k1 réutilisé), **Solana en phase 3** (ed25519, implémentation MPC
distincte).

## 2. Fonctionnalités (brouillon)

- [ ] Création / import de portefeuille (MPC, sans seed phrase)
- [ ] Visualisation du solde et de l'historique
- [ ] Envoi / réception
- [ ] Ajout de tokens
- [ ] Phase 1 : EVM seul (Ethereum + L2) ; BTC puis Solana ensuite
- [ ] Récupération assistée via co-signataire MPC

## 3. Architecture technique (à définir)

- Stack :
- Base de données :
- Hébergement :
- Sécurité / chiffrement :

Choix acté : **hybride MPC** (voir §1bis). Architecture pressentie :

- **Client** : application web qui détient une part de la clé MPC et participe
  aux signatures à seuil. Le serveur ne voit jamais la clé reconstituée.
- **Serveur** : détient une part (co-signataire), orchestre les sessions MPC et
  gère l'authentification / récupération. **Il ne peut pas signer seul.**
- **Blockchains** : accès via RPC (publics ou fournisseur). Bitcoin, EVM, Solana.
- **Crypto** : MPC à seuil (ECDSA secp256k1 pour BTC/EVM, EdDSA ed25519 pour
  Solana). Pas de seed unique stockée.
- **Lib MPC** : **open source auto-hébergée** (à sélectionner). Candidats à
  évaluer : libs de signature à seuil secp256k1 en Rust/TypeScript. Contrainte :
  la même lib doit pouvoir tourner côté client (web, WASM) et côté serveur.
- **Phase 1** : EVM seul → une chaîne, une implémentation MPC, périmètre réduit.

## 4. Journal des décisions

| Date | Décision | Raison |
|------|----------|--------|
| 2026-12-07 | Démarrage du projet, création de ce fichier | Poser les bases |
| 2026-12-07 | Portefeuille crypto, web d'abord | Choix initial |
| 2026-12-07 | Custody hybride, cible débutants | Sécurité + récupération |
| 2026-12-07 | Recommandation EVM multi-chaînes | Une techno, L2 peu coûteux |
| 2026-12-07 | Récupération par **MPC wallet** (à seuil) | Pas de seed unique ; serveur co-signataire |
| 2026-12-07 | Blockchains : Bitcoin + EVM + Solana | Couverture large dès le départ |
| 2026-12-07 | MPC lib open source auto-hébergée | Contrôle, pas de dépendance tierce |
| 2026-12-07 | Phase 1 = EVM seul | Valider le concept avant d'élargir |
| 2026-12-07 | Différenciateur : simplicité sans seed | Promesse claire pour débutants |
| 2026-12-07 | Gratuit + partenariats | Financer le co-signataire sans vendre les données |
| 2026-12-07 | Auth par passkeys | Sans mot de passe, adapté au grand public |
| 2026-12-07 | Workflow « send to phone » | Paiement sans adresse on-chain, adoption facile |
| 2026-12-07 | Escrow on-chain + timelock 1 mois | Fonds bloqués sans custody, remboursement auto |
| 2026-12-07 | Claim = OTP + code Alice | Protection contre SIM swap / usurpation |
| 2026-12-07 | Frais : dépôt Alice, retrait Bob, annulation Alice | Clarté des coûts |
| 2026-12-07 | Escrow sur L2 (Base/Arbitrum) | Frais faibles pour petits montants |
| 2026-12-07 | Alice 100 % externe, dépôt vers le contrat | Pas de compte ni de wallet chez nous |
| 2026-12-07 | Alice se connecte via signature de message (SIWE) | Auth sans compte, gratuite |
| 2026-12-07 | Adresse escrow déterministe (alice, montant, bob) | Rattachement dépôt↔commande implicite |
| 2026-12-07 | Escrow = contrat sans clé privée | Non-custodial, obéit au code |
| 2026-12-07 | Claim par hash secret | Plateforme ne peut pas transférer seule |
| 2026-12-07 | Déploiement paresseux CREATE2 | Pas de gas de création à la plateforme |
| 2026-12-07 | **(remplacé)** Alice déploie elle-même | Elle n'est pas authority sur les fonds |

## 5. Authentification & récupération (passkeys + MPC)

Parcours pressenti :
1. L'utilisateur crée son wallet : une part MPC est générée et scellée sur
   l'appareil, protégée par une **passkey** (WebAuthn, biométrie / PIN).
2. Une seconde part est détenue par le serveur co-signataire.
3. Connexion = déverrouillage de la passkey → déverrouille la part locale.
4. Nouvel appareil : nouvelle passkey enregistrée sur le compte, l'ancienne peut
   être révoquée ; le serveur rejoint une session MPC pour récupérer l'accès.
5. Aucune seed phrase n'est jamais montrée.

Points ouverts :
- Gestion des passkeys multi-appareils (synchronisation via le navigateur/OS).
- Révocation d'appareil perdu et politique de seuil (2 sur 2 ? 2 sur 3 ?).
- Le serveur étant co-signataire : dépendance à sa disponibilité → SLA et mode
  dégradé à définir.

## 6. Workflow de paiement par téléphone (« send to phone »)
Parcours imaginé (scénario Alice → Bob, 50 USDC) :

1. **Alice ne connaît pas l'adresse de Bob**, seulement son téléphone / WhatsApp /
   Telegram. **Alice est 100 % externe** : elle n'a pas de compte ni de wallet
   chez freeWallet.
2. Alice reçoit une **adresse de dépôt = celle du contrat escrow**. Elle envoie
   les 50 USDC depuis son propre wallet (MetaMask, exchange, Revolut…).
3. Les 50 USDC sont **bloqués dans le contrat pendant 1 mois** ; après ce délai,
   non réclamés, ils retournent chez Alice (déduction faite des frais).
4. Un **lien avec code de transaction** est généré, à transmettre à Bob.
5. Deux cas pour Bob :
   - **5.1** Il a un wallet : OTP sur son téléphone, puis transfert des 50 USDC
     vers l'adresse de son choix.
   - **5.2** Il n'y connaît rien : création automatique (ultra simple) d'un wallet
     MPC sur la plateforme, dépôt des 50 USDC dessus. Plus tard, il pourra
     retirer vers une adresse on-chain.
6. **Aucune seed phrase** ; expérience proche de Revolut / PayPal ; récupération
   de compte possible ; adoption facilitée pour les débutants.

### Décisions prises

- [x] **Alice 100 % externe** : pas de compte, pas de wallet freeWallet. Elle
      envoie depuis son wallet à l'**adresse du contrat escrow**.
- [x] **Blocage** : **escrow on-chain** → contrat intelligent neutre qui détient
      réellement les USDC, vérifiable. **Aucune signature d'Alice** n'est requise
      pour créer l'escrow : son dépôt est un simple transfert vers le contrat.
- [x] **Lien dépôt ↔ commande** : un identifiant (code / memo / event on-chain)
      rattache le transfert d'Alice à la commande, pour que le contrat sache quel
      claim autoriser.
- [x] **Claim** : vérification **OTP (téléphone) + code fourni par Alice**. Le
      numéro identifie Bob, le code autorise le claim (protection contre
      l'usurpation du numéro).
- [x] **Frais** :
      - **Dépôt** : payé par Alice.
      - **Retrait** : payé par Bob.
      - **Annulation** (non réclamé au bout d'un mois) : payé par Alice.

### Points d'attention

- **Sémantique « non-custodial »** : avec l'escrow on-chain, les fonds en attente
  sont dans un contrat, hors des wallets. Le serveur ne les détient jamais.
  Juridiquement, ce n'est plus « les fonds d'Alice » dès le dépôt → à clarifier
  avec le cadre légal.
- **Le MPC ne concerne que Bob** (cas 5.2). Le parcours d'Alice est un simple
  transfert on-chain.
- **Onboarding Alice** : Alice se connecte avec son wallet (MetaMask, Rabby,
  WalletConnect…), puis **signe un message** (gratuit, pattern SIWE) qui :
  - l'authentifie sans compte freeWallet,
  - déclare la demande (montant, numéro de Bob, identifiant de commande),
  - lui fournit l'**adresse de dépôt déterministe** de sa commande.
- **Adresse de dépôt déterministe** : l'adresse de l'escrow est dérivée de
  `(adresse Alice, montant, identifiant Bob)` → le rattachement virement ↔
  commande est **implicite**, pas besoin de memo. Alice envoie simplement les
  USDC à cette adresse.
- **Le lien est un secret d'accès** : code à usage unique, durée de vie,
  révocable par Alice, page de claim clairement identifiée freeWallet.
- **Montant minimum** : en dessous d'un seuil, les frais dépassent l'intérêt →
  afficher un avertissement.
- **Canal OTP** : SMS coûteux/vulnérable (SIM swap) → envisager WhatsApp/
  Telegram en canal principal ; le code d'Alice reste la garde principale.
- **Notification** au donneur quand Bob réclame (statut du lien).
- **Remboursement** : renvoyer à l'adresse émettrice du dépôt (message sender) ;
  c'est forcément l'adresse d'Alice puisqu'elle a signé la demande.

### Questions encore ouvertes

- [x] **Rattachement dépôt ↔ commande** : adresse d'escrow **déterministe**
      dérivée de `(alice, montant, bob)` → identifiant implicite.
- [x] **Connexion Alice** : signature de message (gratuite), puis transfert.
- [ ] Réutilisation : si Alice refait une demande **identique** (même montant,
      même Bob), l'adresse déterministe serait la même → faut-il un **nonce**
      dans la dérivation ?
- [x] **Chaîne d'escrow** : **L2 (Base ou Arbitrum)** pour garder les frais
      faibles (montants type 50 USDC).
- [ ] Identité de Bob : téléphone obligatoire ou e-mail alternatif ? (RGPD)
- [ ] Que se passe-t-il si Bob réclame vers une adresse erronée ? (irréversible)
- [ ] Litiges / Bob ne reçoit pas le lien : support, délais.

## 7. Contrat escrow — modèle technique (CREATE2, hash-secret, lazy)

### 7.1 Une adresse de contrat n'a pas de clé privée

Point clé : **l'adresse d'escrow n'est pas un wallet**. C'est une **instance de
contrat**, sans clé privée. Elle n'obéit qu'à son code. Personne ne peut « la
vider » avec une clé : seules les conditions du contrat (claim/refund) font sortir
les fonds.

| Type | Clé privée ? | Qui peut retirer |
|------|--------------|------------------|
| EOA (wallet MetaMask) | Oui | Le propriétaire |
| **Contrat escrow** | **Non** | Le **code** du contrat |

### 7.2 Adresse déterministe (CREATE2)

- L'adresse est **précalculée** : `keccak256(salt, bytecode, factory)` avec
  `salt = keccak256(alice, amount, bobId, nonce, claimHash, deadline)`.
- Alice connaît l'adresse **avant** tout déploiement → elle peut y envoyer les
  USDC directement.
- Le **nonce** garantit qu'une commande identique (même alice, montant, bob) ne
  réutilise pas la même adresse.

### 7.3 Déploiement par Alice

- **C'est Alice qui déploie le contrat** (transaction de déploiement avec sa
  signature) et qui paie le gas de création.
- L'adresse est toutefois **déterministe (CREATE2)** : elle reste calculable à
  l'avance et identique pour une même commande + nonce.
- **Ce n'est pas un problème** : Alice n'est **pas « authority »** sur le
  contrat. Une fois déployé, le contrat exécute uniquement :
  - le **claim** (si la préimage du hash secret est fournie, vers l'adresse
    indiquée par le claimer, avant deadline) ;
  - le **refund** (après deadline, vers l'adresse qui a déposé).
  Alice ne peut **pas** récupérer les fonds unilatéralement ni les détourner, et
  ne peut pas modifier les paramètres après déploiement.
- Avantages du modèle : plus de problème d'adresse « vide » non déployée, ni de
  garde-fou de déploiement paresseux. Le déploiement précède le dépôt.
- Inconvénient : Alice paie un peu plus de gas (déploiement + dépôt). Sur un L2,
  c'est négligeable (≈ quelques centimes).

### 7.4 Machine à états

```
(Déploiement par Alice) → Vide
Vide → (dépôt Alice : transfert USDC) → Financé
Financé → (claim avec preimage valide) → Réclamé (USDC → Bob)
Financé → (deadline atteint + refund)  → Remboursé (USDC → Alice)
Réclamé / Remboursé → terminal
```

- **Claim** : `hash(preimage) == claimHash` et `deadline` non atteinte.
  - Le **code secret** (préimage) est fourni à Bob par le lien ; il vaut
    **autorisation** on-chain.
- **Refund** : seulement après `deadline`, **refundTo = adresse émettrice du
  dépôt** (message sender = Alice), **non modifiable**.
- Aucun rôle admin capable de déplacer les fonds.

### 7.5 Où se situe l'OTP

- L'OTP est vérifié **hors-chaîne** (serveur) avant de laisser Bob soumettre son
  claim.
- Le contrat lui-même ne connaît pas l'OTP : il ne vérifie que le **hash secret**.
- Conséquence : **la plateforme ne peut pas transférer les fonds à Bob** (elle ne
  connaît pas forcément le code) ; elle peut seulement retarder/malhonnêtement
  relayer. Choix **non-custodial**.

### 7.6 Décisions

- [x] **Qui autorise le claim** : **hash secret** (préimage fournie par Alice via
      le lien). Non-custodial.
- [x] **Déploiement** : **par Alice** (signature + gas de création). Elle n'est
      **pas authority** sur le contrat : aucun pouvoir unilatéral sur les fonds.
- [x] **Clé privée de l'escrow** : **aucune** (contrat).
- [x] Garde-fou du déploiement : plus de problème d'adresse « vide », le
      déploiement précède le dépôt.
## 8. Cas d'usage symétrique : Bob crée son wallet sans dépôt

Cas manquant : Bob **a déjà un freeWallet** (créé en visitant le site) et a
besoin qu'Alice lui envoie **100 USDT**. C'est **Bob qui fournit son adresse à
Alice** ; Alice fait un **virement direct**.

### 8.1 Principe (corrigé)

- **Il n'y a PAS d'escrow dans ce sens.** Bob détient déjà une adresse
  **permanente et réutilisable** (son wallet MPC). Alice lui envoie les USDT
  directement sur cette adresse.
- La vraie brique manquante est de **créer un freeWallet sans avoir de code de
  dépôt** : l'onboarding ne doit pas dépendre d'un dépôt / d'un lien de claim en
  attente.
- Distinction :
  - **Wallet MPC** = adresse **fixe, réutilisable** (Bob).
  - **Escrow one-shot** = adresse **à usage unique** (paiement Alice → Bob sans
    compte en face).

### 8.2 Parcours

1. Bob visite freeWallet → **« Créer mon wallet »** (passkey + part MPC locale +
   part serveur). Aucun dépôt, aucun escrow, aucun OTP nécessaire.
2. Il obtient une **adresse permanente** qu'il peut réutiliser.
3. Bob la fournit à Alice (WhatsApp, e-mail…).
4. Alice envoie les **100 USDT depuis son wallet** à cette adresse. Virement
   direct, frais payés par elle.
5. Bob voit ses fonds dans son freeWallet (dépôt on-chain de son wallet).

### 8.3 Conséquences

- [x] **Pas d'escrow Bob → Alice** : le virement direct suffit.
- [x] **Adresse réutilisable** : c'est celle du wallet MPC de Bob.
- [x] **Onboarding autonome** : création sans code de dépôt.
- [x] **Le wallet de Bob est un wallet MPC** (EOA à clé à seuil), **pas un
      smart account / pas un contrat déployé**.
  - Il existe dès la génération de la clé : **aucun déploiement, aucun gas**.
  - Alice peut y envoyer des USDC immédiatement → **pas de fonds bloqués** dans
    une adresse « non déployée » sur ce sens.
  - Sortie des fonds (Bob → extérieur) = signature à seuil : part locale (passkey)
    + part serveur.
- **Deux objets, deux rôles** :
  - **escrow** = contrat one-shot, **sans clé privée** ;
  - **wallet MPC** = EOA permanent, **clé privée répartie à seuil**.
- Le wallet MPC **ne dépend pas** de l'escrow : les virements directs ne passent
  pas par le contrat.

### 8.4 Objets on-chain : escrow vs wallet MPC

| | escrow (one-shot) | wallet MPC (Bob) |
|---|---|---|
| Nature | **contrat** | **EOA** (clé à seuil) |
| Déploiement | oui (par Alice, CREATE2) | non — existe dès la clé |
| Clé privée | **aucune** | **répartie** (locale + serveur) |
| Adresse | usage unique | **permanente, réutilisable** |
| Sortie des fonds | conditions du contrat (hash/timelock) | signature à seuil (passkey + serveur) |
| Gas d'init | payé par Alice | nul |
