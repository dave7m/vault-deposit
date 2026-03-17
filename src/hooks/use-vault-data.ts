import { useMemo } from "react";
import { useAccount, useReadContracts } from "wagmi";
import type { Address, Abi } from "viem";

import { erc20Abi, vaultAbi } from "@/lib/contracts/abis";
import { formatUnitsDisplay, parseTokenInput } from "@/lib/format/amount";
import { BASE_CHAIN_ID, MORPHO_VAULT_ADDRESS } from "@/lib/morpho/constants";

type ReadResult<T> =
  | {
      result: T;
      status: "success";
    }
  | {
      result?: undefined;
      status: "failure";
    }
  | undefined;

function getReadResult<T>(item: ReadResult<T>): T | undefined {
  return item?.status === "success" ? item.result : undefined;
}

function formatAmountWithSymbol(
  value: bigint | undefined,
  decimals: number | undefined,
  symbol: string | undefined,
  options?: { fallback?: string; maximumFractionDigits?: number },
): string {
  const amount = formatUnitsDisplay(value, decimals, options);

  if (!symbol || amount === (options?.fallback ?? "Pending")) {
    return amount;
  }

  return `${amount} ${symbol}`;
}

type ReadContractConfig = {
  address: Address;
  abi: Abi;
  functionName: string;
  args?: readonly unknown[];
  chainId: number;
};

export type VaultDataState = {
  amount: string;
  isConnected: boolean;
  isLoading: boolean;
  isVaultLoading: boolean;
  isAssetLoading: boolean;
  isWalletLoading: boolean;
  vault: {
    name?: string;
    symbol?: string;
    decimals?: number;
    assetAddress?: Address;
    totalAssets?: bigint;
    totalSupply?: bigint;
  };
  asset: {
    name?: string;
    symbol?: string;
    decimals?: number;
    userBalance?: bigint;
    allowance?: bigint;
  };
  preview: {
    parsedAmount?: bigint;
  };
  refresh: () => Promise<unknown[]>;
  display: {
    title: string;
    assetLabel: string;
    totalAssets: string;
    walletBalance: string;
    allowance: string;
    allowanceStatus: string;
  };
};

export function useVaultData(amount: string): VaultDataState {
  const { address } = useAccount();

  const vaultContracts = [
    {
      address: MORPHO_VAULT_ADDRESS,
      abi: vaultAbi,
      functionName: "name",
      chainId: BASE_CHAIN_ID,
    },
    {
      address: MORPHO_VAULT_ADDRESS,
      abi: vaultAbi,
      functionName: "symbol",
      chainId: BASE_CHAIN_ID,
    },
    {
      address: MORPHO_VAULT_ADDRESS,
      abi: vaultAbi,
      functionName: "decimals",
      chainId: BASE_CHAIN_ID,
    },
    {
      address: MORPHO_VAULT_ADDRESS,
      abi: vaultAbi,
      functionName: "asset",
      chainId: BASE_CHAIN_ID,
    },
    {
      address: MORPHO_VAULT_ADDRESS,
      abi: vaultAbi,
      functionName: "totalAssets",
      chainId: BASE_CHAIN_ID,
    },
    {
      address: MORPHO_VAULT_ADDRESS,
      abi: vaultAbi,
      functionName: "totalSupply",
      chainId: BASE_CHAIN_ID,
    },
  ] as const;

  const vaultQuery = useReadContracts({
    contracts: vaultContracts,
    allowFailure: true,
  });

  const vaultName = getReadResult<string>(vaultQuery.data?.[0]);
  const vaultSymbol = getReadResult<string>(vaultQuery.data?.[1]);
  const vaultDecimals = getReadResult<number>(vaultQuery.data?.[2]);
  const assetAddress = getReadResult<Address>(vaultQuery.data?.[3]);
  const totalAssets = getReadResult<bigint>(vaultQuery.data?.[4]);
  const totalSupply = getReadResult<bigint>(vaultQuery.data?.[5]);

  const assetContracts = useMemo<ReadContractConfig[]>(() => {
    if (!assetAddress) {
      return [];
    }

    return [
      {
        address: assetAddress,
        abi: erc20Abi,
        functionName: "name",
        chainId: BASE_CHAIN_ID,
      },
      {
        address: assetAddress,
        abi: erc20Abi,
        functionName: "symbol",
        chainId: BASE_CHAIN_ID,
      },
      {
        address: assetAddress,
        abi: erc20Abi,
        functionName: "decimals",
        chainId: BASE_CHAIN_ID,
      },
    ];
  }, [assetAddress]);

  const assetQuery = useReadContracts({
    contracts: assetContracts,
    allowFailure: true,
    query: {
      enabled: assetContracts.length > 0,
    },
  });

  const assetName = getReadResult<string>(
    assetQuery.data?.[0] as ReadResult<string>,
  );
  const assetSymbol = getReadResult<string>(
    assetQuery.data?.[1] as ReadResult<string>,
  );
  const assetDecimals = getReadResult<number>(
    assetQuery.data?.[2] as ReadResult<number>,
  );

  const walletContracts = useMemo<ReadContractConfig[]>(() => {
    if (!address || !assetAddress) {
      return [];
    }

    return [
      {
        address: assetAddress,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [address],
        chainId: BASE_CHAIN_ID,
      },
      {
        address: assetAddress,
        abi: erc20Abi,
        functionName: "allowance",
        args: [address, MORPHO_VAULT_ADDRESS],
        chainId: BASE_CHAIN_ID,
      },
    ];
  }, [address, assetAddress]);

  const walletQuery = useReadContracts({
    contracts: walletContracts,
    allowFailure: true,
    query: {
      enabled: walletContracts.length > 0,
    },
  });

  const userAssetBalance = getReadResult<bigint>(
    walletQuery.data?.[0] as ReadResult<bigint>,
  );
  const allowance = getReadResult<bigint>(
    walletQuery.data?.[1] as ReadResult<bigint>,
  );

  const parsedAmount = useMemo(
    () => parseTokenInput(amount, assetDecimals),
    [amount, assetDecimals],
  );

  const allowanceStatus = useMemo(() => {
    if (!address) {
      return "Connect wallet";
    }

    if (allowance === undefined) {
      return "Loading...";
    }

    if (parsedAmount !== undefined && allowance < parsedAmount) {
      return "Approval required";
    }

    if (allowance === BigInt(0)) {
      return "No approval";
    }

    return "Allowance available";
  }, [address, allowance, parsedAmount]);

  return {
    amount,
    isConnected: Boolean(address),
    isLoading:
      vaultQuery.isLoading ||
      assetQuery.isLoading ||
      walletQuery.isLoading,
    isVaultLoading: vaultQuery.isLoading,
    isAssetLoading: assetQuery.isLoading,
    isWalletLoading: walletQuery.isLoading,
    vault: {
      name: vaultName,
      symbol: vaultSymbol,
      decimals: vaultDecimals,
      assetAddress,
      totalAssets,
      totalSupply,
    },
    asset: {
      name: assetName,
      symbol: assetSymbol,
      decimals: assetDecimals,
      userBalance: userAssetBalance,
      allowance,
    },
    preview: {
      parsedAmount,
    },
    refresh: () =>
      Promise.all([
        vaultQuery.refetch(),
        assetQuery.refetch(),
        walletQuery.refetch(),
      ]),
    display: {
      title: vaultName ?? "Morpho Vault",
      assetLabel: assetSymbol ?? "Asset pending",
      totalAssets: formatAmountWithSymbol(totalAssets, assetDecimals, assetSymbol),
      walletBalance: formatAmountWithSymbol(
        userAssetBalance,
        assetDecimals,
        assetSymbol,
        { fallback: address ? "Pending" : "Connect wallet" },
      ),
      allowance: formatAmountWithSymbol(
        allowance,
        assetDecimals,
        assetSymbol,
        { fallback: address ? "Pending" : "Connect wallet" },
      ),
      allowanceStatus,
    },
  };
}
