"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  useAccount,
  useConnect,
  useDisconnect,
  useSwitchChain,
  type Connector,
} from "wagmi";

import { BASE_CHAIN_ID, SUPPORTED_CHAIN_LABEL } from "@/lib/morpho/constants";
import { formatAddress } from "@/lib/format/address";

type EthereumProvider = {
  isMetaMask?: boolean;
  providers?: EthereumProvider[];
};

function getInjectedMetaMaskProvider(): EthereumProvider | null {
  if (typeof window === "undefined") {
    return null;
  }

  const ethereum = (window as Window & {
    ethereum?: EthereumProvider;
  }).ethereum;

  if (!ethereum) {
    return null;
  }

  if (Array.isArray(ethereum.providers)) {
    return ethereum.providers.find((provider) => provider.isMetaMask) ?? null;
  }

  return ethereum.isMetaMask ? ethereum : null;
}

function pickPreferredConnector(connectors: readonly Connector[]): Connector | null {
  const metaMaskConnector =
    connectors.find((connector) => connector.id === "metaMask") ??
    connectors.find((connector) => connector.name.toLowerCase() === "metamask");

  if (metaMaskConnector) {
    return metaMaskConnector;
  }

  const injectedConnector = connectors.find(
    (connector) => connector.id === "injected",
  );

  return injectedConnector ?? null;
}

export function ConnectButton() {
  const { address, chainId, connector, status } = useAccount();
  const { connect, connectors, status: connectStatus, error, variables } =
    useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitchingChain } = useSwitchChain();
  const handleDisconnect = () => disconnect();
  const preferredConnector = useMemo(
    () => pickPreferredConnector(connectors),
    [connectors],
  );
  const hasMetaMaskProvider = useSyncExternalStore(
    () => () => undefined,
    () => Boolean(getInjectedMetaMaskProvider()),
    () => false,
  );

  const isConnected = status === "connected";
  const isConnecting =
    connectStatus === "pending" ||
    status === "connecting" ||
    status === "reconnecting";
  const isOnSupportedChain = chainId === BASE_CHAIN_ID;
  const isMetaMaskPreferred =
    preferredConnector?.id === "metaMask" ||
    preferredConnector?.name.toLowerCase() === "metamask";
  const showMetaMaskDetected = hasMetaMaskProvider || isMetaMaskPreferred;

  const handleConnect = () => {
    if (!preferredConnector) {
      return;
    }

    connect({ connector: preferredConnector });
  };

  const handleSwitchToBase = () => {
    if (!switchChain) {
      return;
    }

    switchChain({ chainId: BASE_CHAIN_ID });
  };

  return (
    <div className="w-full">
      {isConnecting ? (
        <div className="rounded-2xl border border-border bg-[rgba(255,255,255,0.78)] p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-muted">
            Wallet
          </p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-foreground">
                Connecting MetaMask...
              </p>
              <p className="mt-1 text-sm text-muted">
                {variables?.connector?.name
                  ? `Waiting for ${variables.connector.name}.`
                  : "Approve the connection in MetaMask."}
              </p>
            </div>
            <div className="h-2.5 w-2.5 rounded-full bg-[#c6922d]" />
          </div>
        </div>
      ) : !isConnected ? (
        <div className="rounded-2xl border border-border bg-[rgba(255,255,255,0.78)] p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-muted">
            Wallet
          </p>
          <div className="mt-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-foreground">
                {showMetaMaskDetected
                  ? "MetaMask available"
                  : "MetaMask not detected"}
              </p>
              <p className="mt-1 text-sm text-muted">
                {showMetaMaskDetected
                  ? `Connect MetaMask to continue on ${SUPPORTED_CHAIN_LABEL}.`
                  : "Install or unlock MetaMask in this browser to continue."}
              </p>
            </div>
            <div
              className={`h-2.5 w-2.5 rounded-full ${
                showMetaMaskDetected ? "bg-[#0b6b57]" : "bg-[#b7aa97]"
              }`}
            />
          </div>

          <button
            className="mt-4 min-h-14 w-full rounded-2xl bg-foreground px-4 py-4 text-base font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
            disabled={!showMetaMaskDetected || !preferredConnector}
            onClick={handleConnect}
            type="button"
          >
            {showMetaMaskDetected ? "Connect MetaMask" : "MetaMask not detected"}
          </button>

          {error ? (
            <p className="mt-3 text-xs leading-5 text-[#a83f2f]">
              {error.message}
            </p>
          ) : null}
        </div>
      ) : !isOnSupportedChain ? (
        <div className="rounded-2xl border border-[#a83f2f]/25 bg-[#fff6f2] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-[#a83f2f]">
                Wallet
              </p>
              <p className="mt-3 text-sm font-medium text-foreground">
                Wrong network
              </p>
              <p className="mt-1 text-sm text-muted">
                Connected as {formatAddress(address)} via{" "}
                {connector?.name ?? "wallet"}.
              </p>
            </div>
            <div className="h-2.5 w-2.5 rounded-full bg-[#a83f2f]" />
          </div>

          <div className="mt-4 grid gap-3">
            <button
              className="min-h-14 w-full rounded-2xl bg-[#a83f2f] px-4 py-4 text-base font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSwitchingChain || !switchChain}
              onClick={handleSwitchToBase}
              type="button"
            >
              {isSwitchingChain ? "Switching network..." : "Switch to Base"}
            </button>
            <button
              className="min-h-14 w-full rounded-2xl border border-border bg-white px-4 py-4 text-base font-medium text-foreground transition hover:bg-[rgba(17,17,17,0.03)]"
              onClick={handleDisconnect}
              type="button"
            >
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-[rgba(255,255,255,0.78)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-muted">
                Wallet
              </p>
              <p className="mt-3 text-sm font-medium text-foreground">
                Connected on {SUPPORTED_CHAIN_LABEL}
              </p>
              <p className="mt-1 text-sm text-muted">
                {formatAddress(address)} via {connector?.name ?? "wallet"}
              </p>
            </div>
            <div className="h-2.5 w-2.5 rounded-full bg-accent" />
          </div>

          <div className="mt-4">
            <button
              className="min-h-14 w-full rounded-2xl border border-border bg-white px-4 py-4 text-base font-medium text-foreground transition hover:bg-[rgba(17,17,17,0.03)]"
              onClick={handleDisconnect}
              type="button"
            >
              Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
