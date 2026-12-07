import { useAccount, useConnect, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";

export function useAliceWallet() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  return {
    address: address as `0x${string}` | undefined,
    isConnected,
    connect: () => connect({ connector: injected() }),
    disconnect,
  };
}
