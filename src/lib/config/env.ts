const publicEnv = {
  baseRpcUrl: process.env.NEXT_PUBLIC_BASE_RPC_URL,
  walletConnectProjectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID,
};

export function getRequiredBaseRpcUrl(): string {
  if (!publicEnv.baseRpcUrl) {
    throw new Error(
      "NEXT_PUBLIC_BASE_RPC_URL is required to configure Base RPC reads.",
    );
  }

  return publicEnv.baseRpcUrl;
}

export function getOptionalWalletConnectProjectId(): string | undefined {
  return publicEnv.walletConnectProjectId || undefined;
}
