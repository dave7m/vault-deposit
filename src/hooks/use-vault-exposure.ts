"use client";

import { useMemo } from "react";
import {
  type Abi,
  decodeAbiParameters,
  encodeAbiParameters,
  keccak256,
  type Address,
} from "viem";
import { useReadContract, useReadContracts } from "wagmi";

import {
  erc20Abi,
  morphoBlueAbi,
  morphoMarketAdapterAbi,
  vaultAbi,
} from "@/lib/contracts/abis";
import { formatUnitsDisplay } from "@/lib/format/amount";
import {
  BASE_CHAIN_ID,
  MORPHO_BLUE_ADDRESS,
  MORPHO_VAULT_ADDRESS,
} from "@/lib/morpho/constants";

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

type MarketParams = {
  loanToken: Address;
  collateralToken: Address;
  oracle: Address;
  irm: Address;
  lltv: bigint;
};

type ExposureRow = {
  id: string;
  label: string;
  allocation: string;
  absoluteCap: string;
  relativeCap: string;
};

type ExposureDataState = {
  rows: ExposureRow[];
  idleLiquidity: string;
  destinationCount: string;
  sourceLabel: string;
};

type ReadContractConfig = {
  address: Address;
  abi: Abi;
  functionName: string;
  args?: readonly unknown[];
  chainId: number;
};

function getReadResult<T>(item: ReadResult<T>): T | undefined {
  return item?.status === "success" ? item.result : undefined;
}

function formatPercentFromWad(value?: bigint): string {
  if (value === undefined) {
    return "—";
  }

  return `${(Number(value) / 1e16).toFixed(2)}%`;
}

function formatExposureAmount(
  value: bigint | undefined,
  decimals: number | undefined,
  symbol: string | undefined,
): string {
  if (value === undefined || decimals === undefined) {
    return "—";
  }

  const amount = formatUnitsDisplay(value, decimals, {
    maximumFractionDigits: 4,
  });

  return symbol ? `${amount} ${symbol}` : amount;
}

export function useVaultExposure(
  assetAddress: Address | undefined,
  assetDecimals: number | undefined,
  assetSymbol: string | undefined,
  _totalAssets: bigint | undefined,
) {
  const vaultMetaQuery = useReadContracts({
    contracts: [
      {
        address: MORPHO_VAULT_ADDRESS,
        abi: vaultAbi,
        functionName: "liquidityAdapter",
        chainId: BASE_CHAIN_ID,
      },
      {
        address: MORPHO_VAULT_ADDRESS,
        abi: vaultAbi,
        functionName: "liquidityData",
        chainId: BASE_CHAIN_ID,
      },
    ],
    allowFailure: true,
  });

  const liquidityAdapter = getReadResult<Address>(vaultMetaQuery.data?.[0]);
  const liquidityData = getReadResult<`0x${string}`>(vaultMetaQuery.data?.[1]);

  const activeMarketParams = useMemo(() => {
    if (!liquidityData) {
      return undefined;
    }

    try {
      const [loanToken, collateralToken, oracle, irm, lltv] =
        decodeAbiParameters(
          [
            { name: "loanToken", type: "address" },
            { name: "collateralToken", type: "address" },
            { name: "oracle", type: "address" },
            { name: "irm", type: "address" },
            { name: "lltv", type: "uint256" },
          ],
          liquidityData,
        );

      return {
        loanToken,
        collateralToken,
        oracle,
        irm,
        lltv,
      } as MarketParams;
    } catch {
      return undefined;
    }
  }, [liquidityData]);

  const activeMarketId = useMemo(() => {
    if (!activeMarketParams) {
      return undefined;
    }

    return keccak256(
      encodeAbiParameters(
        [
          {
            type: "tuple",
            components: [
              { name: "loanToken", type: "address" },
              { name: "collateralToken", type: "address" },
              { name: "oracle", type: "address" },
              { name: "irm", type: "address" },
              { name: "lltv", type: "uint256" },
            ],
          },
        ],
        [activeMarketParams],
      ),
    );
  }, [activeMarketParams]);

  const marketIdsLengthQuery = useReadContract({
    address: liquidityAdapter,
    abi: morphoMarketAdapterAbi,
    functionName: "marketIdsLength",
    chainId: BASE_CHAIN_ID,
    query: {
      enabled: Boolean(liquidityAdapter),
    },
  });

  const marketIdContracts = useMemo<ReadContractConfig[]>(() => {
    const length = Number(marketIdsLengthQuery.data ?? BigInt(0));

    if (!liquidityAdapter || length === 0) {
      return [];
    }

    return Array.from({ length }, (_, index) => ({
      address: liquidityAdapter,
      abi: morphoMarketAdapterAbi,
      functionName: "marketIds" as const,
      args: [BigInt(index)] as const,
      chainId: BASE_CHAIN_ID,
    }));
  }, [liquidityAdapter, marketIdsLengthQuery.data]);

  const marketIdsQuery = useReadContracts({
    contracts: marketIdContracts,
    allowFailure: true,
    query: {
      enabled: marketIdContracts.length > 0,
    },
  });

  const marketIds = useMemo(
    () =>
      (marketIdsQuery.data ?? [])
        .map((item) => getReadResult<`0x${string}`>(item as ReadResult<`0x${string}`>))
        .filter((item): item is `0x${string}` => Boolean(item)),
    [marketIdsQuery.data],
  );

  const marketParamsContracts = useMemo<ReadContractConfig[]>(() => {
    if (marketIds.length === 0) {
      return [];
    }

    return marketIds.map((marketId) => ({
      address: MORPHO_BLUE_ADDRESS,
      abi: morphoBlueAbi,
      functionName: "idToMarketParams" as const,
      args: [marketId] as const,
      chainId: BASE_CHAIN_ID,
    }));
  }, [marketIds]);

  const marketParamsQuery = useReadContracts({
    contracts: marketParamsContracts,
    allowFailure: true,
    query: {
      enabled: marketParamsContracts.length > 0,
    },
  });

  const marketParamsList = useMemo(
    () =>
      (marketParamsQuery.data ?? [])
        .map((item) => getReadResult<MarketParams>(item as ReadResult<MarketParams>))
        .filter((item): item is MarketParams => Boolean(item)),
    [marketParamsQuery.data],
  );

  const tokenContracts = useMemo<ReadContractConfig[]>(() => {
    const tokenAddresses = new Set<Address>();

    marketParamsList.forEach((market) => {
      tokenAddresses.add(market.loanToken);
      tokenAddresses.add(market.collateralToken);
    });

    if (tokenAddresses.size === 0) {
      return [];
    }

    return Array.from(tokenAddresses).map((tokenAddress) => ({
      address: tokenAddress,
      abi: erc20Abi,
      functionName: "symbol" as const,
      chainId: BASE_CHAIN_ID,
    }));
  }, [marketParamsList]);

  const tokenSymbolsQuery = useReadContracts({
    contracts: tokenContracts,
    allowFailure: true,
    query: {
      enabled: tokenContracts.length > 0,
    },
  });

  const tokenSymbolMap = useMemo(() => {
    const map = new Map<Address, string>();

    tokenContracts.forEach((contract, index) => {
      const symbol = getReadResult<string>(
        tokenSymbolsQuery.data?.[index] as ReadResult<string>,
      );

      if (symbol) {
        map.set(contract.address, symbol);
      }
    });

    return map;
  }, [tokenContracts, tokenSymbolsQuery.data]);

  const capContracts = useMemo<ReadContractConfig[]>(() => {
    if (!liquidityAdapter || marketParamsList.length === 0) {
      return [];
    }

    return marketParamsList.flatMap((marketParams) => {
      const marketIdData = encodeAbiParameters(
        [
          { type: "string" },
          { type: "address" },
          {
            type: "tuple",
            components: [
              { name: "loanToken", type: "address" },
              { name: "collateralToken", type: "address" },
              { name: "oracle", type: "address" },
              { name: "irm", type: "address" },
              { name: "lltv", type: "uint256" },
            ],
          },
        ],
        ["this/marketParams", liquidityAdapter, marketParams],
      );
      const marketRiskId = keccak256(marketIdData);

      return [
        {
          address: MORPHO_VAULT_ADDRESS,
          abi: vaultAbi,
          functionName: "allocation" as const,
          args: [marketRiskId] as const,
          chainId: BASE_CHAIN_ID,
        },
        {
          address: MORPHO_VAULT_ADDRESS,
          abi: vaultAbi,
          functionName: "absoluteCap" as const,
          args: [marketRiskId] as const,
          chainId: BASE_CHAIN_ID,
        },
        {
          address: MORPHO_VAULT_ADDRESS,
          abi: vaultAbi,
          functionName: "relativeCap" as const,
          args: [marketRiskId] as const,
          chainId: BASE_CHAIN_ID,
        },
      ];
    });
  }, [liquidityAdapter, marketParamsList]);

  const capsQuery = useReadContracts({
    contracts: capContracts,
    allowFailure: true,
    query: {
      enabled: capContracts.length > 0,
    },
  });

  const idleLiquidityQuery = useReadContract({
    address: assetAddress,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [MORPHO_VAULT_ADDRESS],
    chainId: BASE_CHAIN_ID,
    query: {
      enabled: Boolean(assetAddress),
    },
  });

  const rows = useMemo<ExposureRow[]>(() => {
    return marketParamsList.map((marketParams, index) => {
      const allocation = getReadResult<bigint>(
        capsQuery.data?.[index * 3] as ReadResult<bigint>,
      );
      const absoluteCap = getReadResult<bigint>(
        capsQuery.data?.[index * 3 + 1] as ReadResult<bigint>,
      );
      const relativeCap = getReadResult<bigint>(
        capsQuery.data?.[index * 3 + 2] as ReadResult<bigint>,
      );
      const loanSymbol =
        tokenSymbolMap.get(marketParams.loanToken) ?? marketParams.loanToken.slice(0, 6);
      const collateralSymbol =
        tokenSymbolMap.get(marketParams.collateralToken) ??
        marketParams.collateralToken.slice(0, 6);
      const marketId = marketIds[index];

      return {
        id: marketId,
        label: `${loanSymbol} / ${collateralSymbol}`,
        allocation: formatExposureAmount(
          allocation,
          assetDecimals,
          assetSymbol,
        ),
        absoluteCap: formatExposureAmount(
          absoluteCap,
          assetDecimals,
          assetSymbol,
        ),
        relativeCap: formatPercentFromWad(relativeCap),
      };
    });
  }, [
    activeMarketId,
    assetDecimals,
    assetSymbol,
    capContracts.length,
    capsQuery.data,
    marketIds,
    marketParamsList,
    tokenSymbolMap,
  ]);

  const idleLiquidity = formatExposureAmount(
    idleLiquidityQuery.data,
    assetDecimals,
    assetSymbol,
  );

  return {
    isLoading:
      vaultMetaQuery.isLoading ||
      marketIdsLengthQuery.isLoading ||
      marketIdsQuery.isLoading ||
      marketParamsQuery.isLoading ||
      tokenSymbolsQuery.isLoading ||
      capsQuery.isLoading ||
      idleLiquidityQuery.isLoading,
    data: {
      rows,
      idleLiquidity,
      destinationCount: `${rows.length}`,
      sourceLabel: "Onchain vault, adapter, and market configuration",
    } satisfies ExposureDataState,
  };
}
