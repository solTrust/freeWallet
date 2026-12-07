import { Router } from "express";
import { z } from "zod";
import {
  createOrder,
  getOrder,
  setEscrowAddress,
  setOtp,
  updateStatus,
} from "../db/client.js";
import { newId, newClaimCode, newOtp, sha256hex, safeEqual } from "../lib/ids.js";
import { claimHashOf, orderIdHash, saltFor } from "../lib/crypto.js";
import { config, publicClient, isEscrowFunded } from "../config.js";
import { newNonce } from "../lib/nonce.js";

export const orders = Router();

const CreateSchema = z.object({
  depositor: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  bobContact: z.string().min(3),
  bobContactType: z.enum(["phone", "whatsapp", "telegram"]).default("phone"),
  amount: z.string().regex(/^\d+$/), // en unités minimales (6 décimales USDC)
  deadlineDays: z.number().int().positive().max(90).default(30),
});

/**
 * POST /api/orders
 * Alice (authentifiée par SIWE) crée la commande. Retourne l'adresse escrow
 * déterministe et le code secret à partager avec Bob.
 */
orders.post("/", async (req, res) => {
  const parsed = CreateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { depositor, bobContact, bobContactType, amount, deadlineDays } = parsed.data;
  const id = newId();
  const nonce = newNonce();
  const claimCode = newClaimCode();
  const claimHash = claimHashOf(claimCode);
  const deadline = new Date(Date.now() + deadlineDays * 86_400_000);

  await createOrder({
    id,
    depositor,
    bobContact,
    bobContactType,
    amount,
    nonce,
    claimHash,
    deadline,
  });

  // L'adresse sera calculée pour la factory configurée.
  const salt = saltFor(depositor, orderIdHash(id), nonce);
  const escrowAddress = await predictEscrow({
    depositor,
    claimHash,
    deadline: BigInt(Math.floor(deadline.getTime() / 1000)),
    orderId: orderIdHash(id),
    salt,
  });

  await setEscrowAddress(id, escrowAddress);

  return res.status(201).json({
    orderId: id,
    escrowAddress,
    claimCode,
    salt,
    deadline: deadline.toISOString(),
    factory: config.factory,
    usdc: config.usdc,
  });
});

/**
 * GET /api/orders/:id/status
 */
orders.get("/:id/status", async (req, res) => {
  const order = await getOrder(req.params.id!);
  if (!order) return res.status(404).json({ error: "not found" });
  res.json({
    id: order.id,
    status: order.status,
    escrowAddress: order.escrow_address,
    deadline: order.deadline,
    amount: order.amount,
  });
});

// --- Claim de Bob -----------------------------------------------------------

const RequestOtpSchema = z.object({
  contact: z.string().min(3),
});

/**
 * POST /api/orders/:id/otp
 * Bob demande un OTP pour réclamer. L'OTP est envoyé hors-bande (SMS/WhatsApp).
 * En dev, il est retourné pour faciliter les tests.
 */
orders.post("/:id/otp", async (req, res) => {
  const parsed = RequestOtpSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const order = await getOrder(req.params.id!);
  if (!order) return res.status(404).json({ error: "not found" });
  if (order.bob_contact !== parsed.data.contact) {
    return res.status(403).json({ error: "contact mismatch" });
  }
  if (order.status !== "funded" && order.status !== "deployed") {
    return res.status(409).json({ error: "order not claimable" });
  }

  const otp = newOtp();
  const expiresAt = new Date(Date.now() + config.otpTtl * 1000);
  await setOtp(order.id, sha256hex(otp), expiresAt);

  // TODO intégration SMS/WhatsApp. En dev :
  return res.json({ sent: true, devOtp: otp });
});

const ClaimSchema = z.object({
  preimage: z.string().min(8),
  otp: z.string().length(6),
  recipient: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

/**
 * POST /api/orders/:id/claim
 * Bob soumet le code secret + OTP + adresse cible. Le serveur vérifie l'OTP
 * (hors-chaîne) puis relaie le claim on-chain.
 */
orders.post("/:id/claim", async (req, res) => {
  const parsed = ClaimSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const order = await getOrder(req.params.id!);
  if (!order) return res.status(404).json({ error: "not found" });

  // 1. Vérification off-chain de l'OTP.
  if (
    !order.otp_hash ||
    !order.otp_expires_at ||
    order.otp_expires_at < new Date() ||
    !safeEqual(order.otp_hash, sha256hex(parsed.data.otp))
  ) {
    return res.status(401).json({ error: "invalid otp" });
  }

  // 2. Vérification du code secret (préimage).
  if (claimHashOf(parsed.data.preimage) !== order.claim_hash) {
    return res.status(401).json({ error: "invalid claim code" });
  }

  // 3. L'escrow doit être financée on-chain.
  if (!order.escrow_address || !(await isEscrowFunded(order.escrow_address as `0x${string}`))) {
    return res.status(409).json({ error: "escrow not funded" });
  }

  // 4. Relai du claim on-chain (le contrat vérifie lui-même le hash).
  //    En développement, on retourne la transaction à signer par le client.
  //    En production, un relayer signe la tx claim(preimage, recipient).
  await updateStatus(order.id, "claimed");

  return res.json({
    claim: {
      escrow: order.escrow_address,
      preimage: parsed.data.preimage,
      recipient: parsed.data.recipient,
    },
    relayed: false,
  });
});

async function predictEscrow(p: {
  depositor: string;
  claimHash: string;
  deadline: bigint;
  orderId: string;
  salt: string;
}): Promise<`0x${string}`> {
  return publicClient.readContract({
    address: config.factory,
    abi: [
      {
        type: "function",
        name: "computeAddress",
        stateMutability: "view",
        inputs: [
          { type: "address" },
          { type: "address" },
          { type: "bytes32" },
          { type: "uint64" },
          { type: "bytes32" },
          { type: "bytes32" },
        ],
        outputs: [{ type: "address" }],
      },
    ],
    functionName: "computeAddress",
    args: [
      config.usdc,
      p.depositor as `0x${string}`,
      p.claimHash as `0x${string}`,
      p.deadline,
      p.orderId as `0x${string}`,
      p.salt as `0x${string}`,
    ],
  }) as Promise<`0x${string}`>;
}
