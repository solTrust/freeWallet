import { useState } from "react";
import { useParams } from "react-router-dom";
import { useWriteContract } from "wagmi";
import { api } from "../lib/api";
import { ESCROW_ABI, type Address } from "../lib/contracts";
import { useAliceWallet } from "../hooks/useAliceWallet";

/**
 * Parcours Bob (spec §5.3–5.4) :
 *  - cas A : OTP + code → claim vers l'adresse de son choix.
 *  - cas B : création automatique d'un wallet (hook à brancher) puis claim.
 */
export function ClaimPage() {
  const { id = "" } = useParams();
  const wallet = useAliceWallet();
  const { writeContractAsync } = useWriteContract();

  const [contact, setContact] = useState("");
  const [code, setCode] = useState("");
  const [otp, setOtp] = useState("");
  const [recipient, setRecipient] = useState("");
  const [step, setStep] = useState<"otp" | "claim">("otp");
  const [error, setError] = useState<string | null>(null);

  async function onRequestOtp() {
    setError(null);
    try {
      const r = await api.requestOtp(id, contact);
      if (r.devOtp) setOtp(r.devOtp);
      setStep("claim");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  async function onClaim() {
    setError(null);
    try {
      const r = await api.claim({ id, preimage: code, otp, recipient });
      // Le serveur a validé OTP + code : reste à relayer le claim on-chain.
      await writeContractAsync({
        address: r.claim.escrow as Address,
        abi: ESCROW_ABI,
        functionName: "claim",
        args: [toHex(code), r.claim.recipient as Address],
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <main>
      <h1>Réclamer</h1>
      <p className="tagline">Bob récupère les fonds envoyés par Alice.</p>

      {step === "otp" && (
        <div className="card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onRequestOtp();
            }}
          >
            <label>
              Ton numéro (celui qui a reçu le lien)
              <input
                placeholder="+33 6 12 34 56 78"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </label>
            <button className="primary" type="submit">
              Recevoir le code de vérification
            </button>
          </form>
          {error && <p className="error">{error}</p>}
        </div>
      )}

      {step === "claim" && (
        <div className="card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onClaim();
            }}
          >
            <label>
              Code fourni par Alice
              <input value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            <label>
              Code OTP reçu
              <input
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </label>
            <label>
              Adresse de réception
              <input
                placeholder="0x…"
                value={recipient || wallet.address || ""}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </label>
            <button className="primary" type="submit">
              Réclamer les fonds
            </button>
          </form>
          {error && <p className="error">{error}</p>}
        </div>
      )}
    </main>
  );
}

function toHex(s: string): `0x${string}` {
  const bytes = new TextEncoder().encode(s);
  return ("0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")) as `0x${string}`;
}
