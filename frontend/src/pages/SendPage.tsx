import { useState } from "react";
import { Link } from "react-router-dom";
import { useSignMessage } from "wagmi";
import { api, type OrderCreated } from "../lib/api";
import { useAliceWallet } from "../hooks/useAliceWallet";

/**
 * Parcours Alice (spec §5.1–5.2) :
 *  1. connecter son wallet (injecté : MetaMask, Rabby…)
 *  2. signer un message SIWE (gratuit)
 *  3. déclarer montant + contact de Bob → adresse escrow déterministe + code
 *  4. déployer l'escrow (tx)
 *  5. approuver + déposer les USDC (tx)
 *  6. partager le lien de claim avec Bob
 */
export function SendPage() {
  const wallet = useAliceWallet();
  const { signMessageAsync } = useSignMessage();

  const [amount, setAmount] = useState("50");
  const [contact, setContact] = useState("");
  const [contactType, setContactType] = useState<"phone" | "whatsapp" | "telegram">("phone");
  const [order, setOrder] = useState<OrderCreated | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onClickRequest() {
    setError(null);
    setBusy(true);
    try {
      if (!wallet.address) throw new Error("connecte ton wallet d'abord");

      // Signature SIWE : authentifie Alice sans compte.
      const { nonce, message } = await api.siweNonce(wallet.address);
      const signature = await signMessageAsync({ message });
      await api.siweVerify(message, signature, nonce);

      // Création de la commande (montant en unités minimales USDC, 6 décimales).
      const created = await api.createOrder({
        depositor: wallet.address,
        bobContact: contact,
        bobContactType: contactType,
        amount: (Number(amount) * 1e6).toFixed(0),
      });
      setOrder(created);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>Envoyer</h1>
      <p className="tagline">Alice envoie à Bob, sans connaître son adresse on-chain.</p>

      <div className="card">
        <button className="secondary" onClick={wallet.connect} disabled={busy}>
          {wallet.address
            ? `Connecté : ${wallet.address.slice(0, 6)}…${wallet.address.slice(-4)}`
            : "Connecter mon wallet"}
        </button>

        {!order && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onClickRequest();
            }}
          >
            <label>
              Montant (USDC)
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label>
              Contact de Bob
              <input
                placeholder="+33 6 12 34 56 78 / @handle"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </label>
            <label>
              Canal
              <select
                value={contactType}
                onChange={(e) => setContactType(e.target.value as typeof contactType)}
              >
                <option value="phone">Téléphone</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="telegram">Telegram</option>
              </select>
            </label>
            <button className="primary" type="submit" disabled={busy || !wallet.address}>
              {busy ? "Signature…" : "Signer et créer la demande"}
            </button>
          </form>
        )}

        {error && <p className="error">{error}</p>}
      </div>

      {order && (
        <div className="card">
          <h2>Partage ce lien avec Bob</h2>
          <div className="mono">
            {location.origin}/claim/{order.orderId}
          </div>

          <p className="steps">
            Adresse escrow (déterministe) :<br />
            <span className="mono">{order.escrowAddress}</span>
          </p>

          <p className="steps">
            ⚠️ Déploie l'escrow puis dépose {amount} USDC — hooks wagmi à brancher
            dans `useDeposit`.
          </p>

          <Link className="btn primary" to={`/status/${order.orderId}`}>
            Suivre la commande
          </Link>
        </div>
      )}
    </main>
  );
}
