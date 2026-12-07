import { useState } from "react";
import { useMyWalletAddress } from "../hooks/useMyWalletAddress";

/**
 * Cas d'usage symétrique (NOTES.md §8, SPECS.md §5.2bis) :
 *  - Création du wallet SANS dépôt ni code de claim.
 *  - Le wallet de Bob est un **MPC** (EOA à clé à seuil), PAS un smart account :
 *    l'adresse existe dès la génération de la clé, sans déploiement ni gas.
 *  - Bob obtient une adresse permanente réutilisable à fournir à Alice.
 */
export function CreateWalletPage() {
  const wallet = useMyWalletAddress();
  const [copied, setCopied] = useState(false);

  async function copyAddress() {
    if (!wallet.paymentAddress) return;
    await navigator.clipboard.writeText(wallet.paymentAddress);
    setCopied(true);
  }

  return (
    <main>
      <h1>Créer mon wallet</h1>
      <p className="tagline">Un wallet en quelques secondes, sans dépôt, sans phrase de récupération.</p>

      <div className="card">
        {!wallet.isConnected && (
          <p className="steps">
            Connecte un wallet pour le squelette. En prod : la création MPC
            (passkey + part serveur) se fait directement ici, sans dépôt.
          </p>
        )}

        {wallet.isConnected && (
          <>
            <p className="steps">Ton adresse de réception (réutilisable) :</p>
            <div className="mono">{wallet.paymentAddress}</div>
            <p className="steps">
              Donne cette adresse à Alice. Elle pourra y envoyer les USDC
              directement.
            </p>
            <button className="primary" onClick={() => void copyAddress()}>
              {copied ? "Adresse copiée ✓" : "Copier l'adresse"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
