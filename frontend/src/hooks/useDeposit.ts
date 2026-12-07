import { useWriteContract } from "wagmi";
import type { OrderCreated } from "../lib/api";
import { FACTORY_ABI, ESCROW_ABI, ERC20_ABI, type Address } from "../lib/contracts";

/**
 * Alice déploie l'escrow (tx 1), approuve l'USDC (tx 2), puis dépose (tx 3).
 * Total : 3 transactions, gas payé par Alice sur L2.
 *
 * NOTE : l'escrow étant déployé avec les paramètres de la commande, l'adresse
 * `order.escrowAddress` est calculée off-chain (factory.computeAddress) mais le
 * déploiement doit utiliser les MÊMES args. Les helpers ici sont un squelette
 * de wiring : brancher `orderId`/`deadline` depuis l'API et le hash du code
 * secret est à compléter à l'intégration.
 */
export function useDeposit(order: OrderCreated, depositor: Address) {
  const { writeContractAsync } = useWriteContract();

  async function deployEscrow(args: {
    claimHash: `0x${string}`;
    deadline: bigint;
    orderId: `0x${string}`;
  }) {
    return writeContractAsync({
      address: order.factory as Address,
      abi: FACTORY_ABI,
      functionName: "createEscrow",
      args: [
        order.usdc as Address,
        depositor,
        args.claimHash,
        args.deadline,
        args.orderId,
        order.salt as `0x${string}`,
      ],
    });
  }

  async function approve(amount: bigint) {
    return writeContractAsync({
      address: order.usdc as Address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [order.escrowAddress as Address, amount],
    });
  }

  async function deposit(amount: bigint) {
    return writeContractAsync({
      address: order.escrowAddress as Address,
      abi: ESCROW_ABI,
      functionName: "deposit",
      args: [amount],
    });
  }

  return { deployEscrow, approve, deposit };
}
