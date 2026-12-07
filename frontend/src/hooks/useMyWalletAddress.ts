import { useAccount } from "wagmi";

/**
 * Adresse permanente du wallet freeWallet de Bob (cas 8 : Bob fournit son
 * adresse à Alice pour un virement direct).
 *
 * Dans le squelette, on réutilise l'adresse du wallet injecté. À l'intégration
 * réelle, elle vient du wallet MPC (part locale + part serveur) créé sans dépôt.
 */
export function useMyWalletAddress() {
  const { address, isConnected } = useAccount();
  return {
    address: address as `0x${string}` | undefined,
    isConnected,
    /**
     * Adresse EOA du wallet MPC de Bob — existe dès la génération de la clé,
     * sans déploiement. C'est elle qu'on fournit à Alice pour un virement direct.
     */
    paymentAddress: address as `0x${string}` | undefined,
  };
}
