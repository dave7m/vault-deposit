import { useEffect, useMemo, useState } from "react";
import {
  useAccount,
  useSimulateContract,
  useWaitForTransactionReceipt,
  useWriteContract,
} from "wagmi";
import type { Address } from "viem";

import { erc20Abi, vaultAbi } from "@/lib/contracts/abis";
import {
  BASE_CHAIN_ID,
  BASE_EXPLORER_URL,
  MORPHO_VAULT_ADDRESS,
} from "@/lib/morpho/constants";

export type DepositFlowParameters = {
  assetAddress?: Address;
  assetSymbol?: string;
  parsedAmount?: bigint;
  walletBalance?: bigint;
  allowance?: bigint;
  refreshReads: () => Promise<unknown[]>;
};

type FlowAction = "approve" | "deposit" | null;
type FlowStatus =
  | "idle"
  | "awaiting_wallet_confirmation"
  | "submitted"
  | "confirming"
  | "success"
  | "failed";
type CtaState =
  | "loading"
  | "connect"
  | "wrong_network"
  | "invalid_amount"
  | "insufficient_balance"
  | "approve"
  | "deposit";

export type DepositFlowState = {
  ctaState: CtaState;
  ctaLabel: string;
  disabled: boolean;
  status: FlowStatus;
  activeAction: FlowAction;
  statusTitle: string;
  statusDetail: string;
  errorMessage?: string;
  txHash?: Address | `0x${string}`;
  explorerUrl?: string;
  handlePrimaryAction: () => Promise<void>;
};

export function useDepositFlow({
  assetAddress,
  assetSymbol,
  parsedAmount,
  walletBalance,
  allowance,
  refreshReads,
}: DepositFlowParameters): DepositFlowState {
  const { address, chainId, isConnected } = useAccount();
  const { writeContractAsync } = useWriteContract();
  const [status, setStatus] = useState<FlowStatus>("idle");
  const [activeAction, setActiveAction] = useState<FlowAction>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const [submittedHash, setSubmittedHash] = useState<`0x${string}` | undefined>();

  const hasValidAmount =
    parsedAmount !== undefined && parsedAmount > BigInt(0);
  const isOnBase = chainId === BASE_CHAIN_ID;
  const isWalletStateReady =
    !isConnected || (walletBalance !== undefined && allowance !== undefined);
  const hasSufficientBalance =
    hasValidAmount &&
    walletBalance !== undefined &&
    parsedAmount !== undefined &&
    walletBalance >= parsedAmount;
  const needsApproval =
    hasValidAmount &&
    allowance !== undefined &&
    parsedAmount !== undefined &&
    allowance < parsedAmount;

  const approveSimulation = useSimulateContract({
    address: assetAddress,
    abi: erc20Abi,
    functionName: "approve",
    args:
      assetAddress && parsedAmount !== undefined
        ? [MORPHO_VAULT_ADDRESS, parsedAmount]
        : undefined,
    chainId: BASE_CHAIN_ID,
    query: {
      enabled:
        Boolean(assetAddress) &&
        Boolean(address) &&
        isOnBase &&
        isWalletStateReady &&
        hasValidAmount &&
        hasSufficientBalance &&
        Boolean(needsApproval),
    },
  });

  const depositSimulation = useSimulateContract({
    address: MORPHO_VAULT_ADDRESS,
    abi: vaultAbi,
    functionName: "deposit",
    args:
      parsedAmount !== undefined && address
        ? [parsedAmount, address]
        : undefined,
    chainId: BASE_CHAIN_ID,
    query: {
      enabled:
        Boolean(address) &&
        isOnBase &&
        isWalletStateReady &&
        hasValidAmount &&
        hasSufficientBalance &&
        !needsApproval,
    },
  });

  const receiptQuery = useWaitForTransactionReceipt({
    chainId: BASE_CHAIN_ID,
    hash: submittedHash,
    query: {
      enabled: Boolean(submittedHash),
    },
  });

  useEffect(() => {
    if (submittedHash && status === "submitted" && receiptQuery.isPending) {
      setStatus("confirming");
    }
  }, [receiptQuery.isPending, status, submittedHash]);

  useEffect(() => {
    if (!submittedHash || !receiptQuery.isSuccess) {
      return;
    }

    setStatus("success");
    void refreshReads();
  }, [receiptQuery.isSuccess, refreshReads, submittedHash]);

  useEffect(() => {
    if (!submittedHash || !receiptQuery.error) {
      return;
    }

    setStatus("failed");
    setErrorMessage(receiptQuery.error.message);
  }, [receiptQuery.error, submittedHash]);

  const ctaState = useMemo<CtaState>(() => {
    if (!isConnected) {
      return "connect";
    }

    if (!isOnBase) {
      return "wrong_network";
    }

    if (!isWalletStateReady) {
      return "loading";
    }

    if (!hasValidAmount) {
      return "invalid_amount";
    }

    if (!hasSufficientBalance) {
      return "insufficient_balance";
    }

    if (needsApproval) {
      return "approve";
    }

    return "deposit";
  }, [
    hasSufficientBalance,
    hasValidAmount,
    isConnected,
    isOnBase,
    isWalletStateReady,
    needsApproval,
  ]);

  const disabled =
    status === "awaiting_wallet_confirmation" ||
    status === "submitted" ||
    status === "confirming" ||
    ctaState === "loading" ||
    ctaState === "connect" ||
    ctaState === "wrong_network" ||
    ctaState === "invalid_amount" ||
    ctaState === "insufficient_balance" ||
    (ctaState === "approve" && !approveSimulation.data?.request) ||
    (ctaState === "deposit" && !depositSimulation.data?.request);

  const ctaLabel = (() => {
    switch (ctaState) {
      case "loading":
        return "Loading wallet state";
      case "connect":
        return "Connect MetaMask to deposit";
      case "wrong_network":
        return "Switch to Base to deposit";
      case "invalid_amount":
        return `Enter ${assetSymbol ?? "asset"} amount`;
      case "insufficient_balance":
        return "Insufficient balance";
      case "approve":
        return `Approve ${assetSymbol ?? "asset"}`;
      case "deposit":
        return `Deposit ${assetSymbol ?? "asset"}`;
    }
  })();

  const explorerUrl = submittedHash
    ? `${BASE_EXPLORER_URL}/tx/${submittedHash}`
    : undefined;

  const statusTitle = (() => {
    switch (status) {
      case "awaiting_wallet_confirmation":
        return activeAction === "approve"
          ? "Awaiting approval signature"
          : "Awaiting deposit signature";
      case "submitted":
        return activeAction === "approve"
          ? "Approval submitted"
          : "Deposit submitted";
      case "confirming":
        return activeAction === "approve"
          ? "Approval confirming"
          : "Deposit confirming";
      case "success":
        return activeAction === "approve"
          ? "Approval confirmed"
          : "Deposit confirmed";
      case "failed":
        return activeAction === "approve" ? "Approval failed" : "Deposit failed";
      default:
        return "Ready";
    }
  })();

  const statusDetail = (() => {
    switch (status) {
      case "awaiting_wallet_confirmation":
        return "Confirm the transaction in MetaMask.";
      case "submitted":
        return "Transaction submitted to Base.";
      case "confirming":
        return "Waiting for Base confirmation.";
      case "success":
        return "Balances, allowance, and preview are refreshing.";
      case "failed":
        return errorMessage ?? "The transaction was rejected or reverted.";
      default:
        return ctaState === "loading"
          ? "Refreshing wallet balances and allowance."
          : ctaState === "approve"
            ? "Approval is required before the vault can pull the asset."
            : ctaState === "deposit"
              ? "Allowance is sufficient to deposit."
              : "Enter a valid amount to continue.";
    }
  })();

  const handlePrimaryAction = async () => {
    if (disabled) {
      return;
    }

    setErrorMessage(undefined);
    setSubmittedHash(undefined);

    try {
      if (ctaState === "approve" && approveSimulation.data?.request) {
        setActiveAction("approve");
        setStatus("awaiting_wallet_confirmation");
        const hash = await writeContractAsync(approveSimulation.data.request);
        setSubmittedHash(hash);
        setStatus("submitted");
        return;
      }

      if (ctaState === "deposit" && depositSimulation.data?.request) {
        setActiveAction("deposit");
        setStatus("awaiting_wallet_confirmation");
        const hash = await writeContractAsync(depositSimulation.data.request);
        setSubmittedHash(hash);
        setStatus("submitted");
      }
    } catch (error) {
      setStatus("failed");
      setErrorMessage(
        error instanceof Error ? error.message : "Transaction failed.",
      );
    }
  };

  return {
    ctaState,
    ctaLabel,
    disabled,
    status,
    activeAction,
    statusTitle,
    statusDetail,
    errorMessage:
      errorMessage ??
      approveSimulation.error?.message ??
      depositSimulation.error?.message,
    txHash: submittedHash,
    explorerUrl,
    handlePrimaryAction,
  };
}
