import { Router } from "express";
import { z } from "zod";
import { buildSiwe, verifySiwe } from "../lib/siwe.js";
import { newNonce } from "../lib/nonce.js";
import { config } from "../config.js";

export const auth = Router();

const nonces = new Map<string, number>();

/**
 * POST /api/auth/nonce
 * Retourne un message SIWE à signer par Alice.
 */
auth.post("/nonce", (req, res) => {
  const parsed = z
    .object({ address: z.string().regex(/^0x[a-fA-F0-9]{40}$/) })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const nonce = newNonce();
  nonces.set(nonce, Date.now());
  const message = buildSiwe({
    domain: new URL(config.appUrl).host,
    address: parsed.data.address,
    uri: config.appUrl,
    chainId: config.chainId,
    nonce,
    statement: "freeWallet — authentification de la demande de transfert",
  });
  res.json({ nonce, message });
});

const VerifySchema = z.object({
  message: z.string(),
  signature: z.string().regex(/^0x[a-fA-F0-9]+$/),
  nonce: z.string(),
});

/**
 * POST /api/auth/verify
 * Vérifie la signature SIWE → adresse authentifiée d'Alice.
 */
auth.post("/verify", async (req, res) => {
  const parsed = VerifySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { message, signature, nonce } = parsed.data;
  if (!nonces.has(nonce)) return res.status(401).json({ error: "unknown nonce" });

  try {
    const address = await verifySiwe(message, signature as `0x${string}`, nonce);
    nonces.delete(nonce);
    res.json({ address });
  } catch {
    res.status(401).json({ error: "invalid signature" });
  }
});
