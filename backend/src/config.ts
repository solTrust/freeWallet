import { createPublicClient, http, type PublicClient } from "viem";

export const config = {
  rpcUrl: process.env.RPC_URL!,
  chainId: Number(process.env.CHAIN_ID ?? 84532),
  usdc: (process.env.USDC_ADDRESS ?? "") as `0x${string}`,
  factory: (process.env.FACTORY_ADDRESS ?? "") as `0x${string}`,
  appUrl: process.env.APP_URL ?? "http://localhost:5173",
  port: Number(process.env.PORT ?? 8787),
  otpTtl: Number(process.env.OTP_TTL_SECONDS ?? 300),
};

export const publicClient: PublicClient = createPublicClient({
  transport: http(config.rpcUrl),
});

/** Vérifie on-chain que l'escrow a bien été déployée et est financée. */
export async function isEscrowFunded(escrow: `0x${string}`): Promise<boolean> {
  const code = await publicClient.getBytecode({ address: escrow });
  if (!code || code === "0x") return false;
  const state = await publicClient.readContract({
    address: escrow,
    abi: [
      {
        type: "function",
        name: "state",
        stateMutability: "view",
        inputs: [],
        outputs: [{ type: "uint8" }],
      },
    ],
    functionName: "state",
  });
  return Number(state) === 1; // State.Funded
}
