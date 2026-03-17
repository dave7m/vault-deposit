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
  isPreviewLoading: boolean;
  vault: {
    name?: string;
    symbol?: string;
    decimals?: number;
    assetAddress?: Address;
    totalAssets?: bigint;
    totalSupply?: bigint;
    userShares?: bigint;
    assetsPerShare?: bigint;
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
    estimatedShares?: bigint;
  };
  refresh: () => Promise<unknown[]>;
  display: {
    title: string;
    assetLabel: string;
    totalAssets: string;
    assetsPerShare: string;
    userShares: string;
    walletBalance: string;
    allowance: string;
    allowanceStatus: string;
    estimatedShares: string;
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
        address: MORPHO_VAULT_ADDRESS,
        abi: vaultAbi,
        functionName: "balanceOf",
        args: [address],
        chainId: BASE_CHAIN_ID,
      },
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

  const userShares = getReadResult<bigint>(
    walletQuery.data?.[0] as ReadResult<bigint>,
  );
  const userAssetBalance = getReadResult<bigint>(
    walletQuery.data?.[1] as ReadResult<bigint>,
  );
  const allowance = getReadResult<bigint>(
    walletQuery.data?.[2] as ReadResult<bigint>,
  );

  const parsedAmount = useMemo(
    () => parseTokenInput(amount, assetDecimals),
    [amount, assetDecimals],
  );

  const previewContracts = useMemo(() => {
    const previewReads: {
      address: Address;
      abi: typeof vaultAbi;
      functionName: "previewDeposit" | "convertToAssets";
      args: [bigint];
      chainId: number;
    }[] = [];

    if (parsedAmount !== undefined) {
      previewReads.push({
        address: MORPHO_VAULT_ADDRESS,
        abi: vaultAbi,
        functionName: "previewDeposit",
        args: [parsedAmount],
        chainId: BASE_CHAIN_ID,
      });
    }

    if (vaultDecimals !== undefined) {
      previewReads.push({
        address: MORPHO_VAULT_ADDRESS,
        abi: vaultAbi,
        functionName: "convertToAssets",
        args: [BigInt(10) ** BigInt(vaultDecimals)],
        chainId: BASE_CHAIN_ID,
      });
    }

    return previewReads;
  }, [parsedAmount, vaultDecimals]);

  const previewQuery = useReadContracts({
    contracts: previewContracts,
    allowFailure: true,
    query: {
      enabled: previewContracts.length > 0,
    },
  });

  const estimatedShares =
    parsedAmount !== undefined
      ? getReadResult<bigint>(previewQuery.data?.[0])
      : undefined;
  const assetsPerShare =
    vaultDecimals !== undefined
      ? getReadResult<bigint>(
          previewQuery.data?.[parsedAmount !== undefined ? 1 : 0],
        )
      : undefined;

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
      walletQuery.isLoading ||
      previewQuery.isLoading,
    isVaultLoading: vaultQuery.isLoading,
    isAssetLoading: assetQuery.isLoading,
    isWalletLoading: walletQuery.isLoading,
    isPreviewLoading: previewQuery.isLoading,
    vault: {
      name: vaultName,
      symbol: vaultSymbol,
      decimals: vaultDecimals,
      assetAddress,
      totalAssets,
      totalSupply,
      userShares,
      assetsPerShare,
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
      estimatedShares,
    },
    refresh: () =>
      Promise.all([
        vaultQuery.refetch(),
        assetQuery.refetch(),
        walletQuery.refetch(),
        previewQuery.refetch(),
      ]),
    display: {
      title: vaultName ?? "Morpho Vault",
      assetLabel: assetSymbol ?? "Asset pending",
      totalAssets: formatAmountWithSymbol(totalAssets, assetDecimals, assetSymbol),
      assetsPerShare:
        assetsPerShare !== undefined
          ? formatAmountWithSymbol(
              assetsPerShare,
              assetDecimals,
              assetSymbol,
              { maximumFractionDigits: 6 },
            )
          : totalAssets !== undefined &&
              totalSupply !== undefined &&
              totalSupply > BigInt(0) &&
              assetDecimals !== undefined
            ? `${formatUnitsDisplay(
                (totalAssets * (BigInt(10) ** BigInt(vaultDecimals ?? 0))) /
                  totalSupply,
                assetDecimals,
                { maximumFractionDigits: 6 },
              )} ${assetSymbol ?? ""}`.trim()
            : "Pending",
      userShares: formatAmountWithSymbol(
        userShares,
        vaultDecimals,
        vaultSymbol,
        { fallback: address ? "Pending" : "Connect wallet" },
      ),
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
      estimatedShares: formatAmountWithSymbol(
        estimatedShares,
        vaultDecimals,
        vaultSymbol,
        {
          fallback: amount ? "Pending" : "Enter amount",
        },
      ),
    },
  };
}
