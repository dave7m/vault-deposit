import { createConfig, http } from "wagmi";
import { base } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

import {
  getOptionalWalletConnectProjectId,
  getRequiredBaseRpcUrl,
} from "@/lib/config/env";

const walletConnectProjectId = getOptionalWalletConnectProjectId();

const connectors = [
  injected(),
  ...(walletConnectProjectId
    ? [walletConnect({ projectId: walletConnectProjectId })]
    : []),
];

export const wagmiConfig = createConfig({
  chains: [base],
  connectors,
  transports: {
    [base.id]: http(getRequiredBaseRpcUrl()),
  },
  ssr: true,
});
