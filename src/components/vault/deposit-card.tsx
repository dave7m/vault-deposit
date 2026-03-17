"use client";

import type { ChangeEvent } from "react";

import { ConnectButton } from "@/components/wallet/connect-button";

type DepositCardProps = {
  amount: string;
  assetLabel: string;
  walletBalance: string;
  estimatedShares: string;
  allowance: string;
  allowanceStatus: string;
  onAmountChange: (value: string) => void;
  actionLabel: string;
  actionDisabled: boolean;
  actionStatusTitle: string;
  actionStatusDetail: string;
  actionError?: string;
  explorerUrl?: string;
  onPrimaryAction: () => void | Promise<void>;
};

export function DepositCard({
  amount,
  assetLabel,
  walletBalance,
  estimatedShares,
  allowance,
  allowanceStatus,
  onAmountChange,
  actionLabel,
  actionDisabled,
  actionStatusTitle,
  actionStatusDetail,
  actionError,
  explorerUrl,
  onPrimaryAction,
}: DepositCardProps) {
  const handleAmountChange = (event: ChangeEvent<HTMLInputElement>) => {
    onAmountChange(event.target.value);
  };

  return (
    <section className="rounded-[1.75rem] border border-border bg-white/85 p-5 shadow-[0_18px_40px_rgba(17,17,17,0.08)] backdrop-blur">
      <div className="flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-muted">
              Deposit
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-foreground">
              {assetLabel} into vault
            </h2>
          </div>
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
            Base
          </span>
        </div>

        <div className="rounded-2xl border border-border bg-[rgba(243,239,229,0.55)] p-4">
          <div className="flex items-center justify-between text-sm text-muted">
            <span>Amount</span>
            <span>{walletBalance}</span>
          </div>
          <label className="mt-3 block rounded-xl border border-dashed border-border bg-white/80 px-4 py-4">
            <input
              className="w-full bg-transparent text-lg text-foreground outline-none placeholder:text-muted"
              inputMode="decimal"
              onChange={handleAmountChange}
              placeholder={`Enter ${assetLabel} amount`}
              type="text"
              value={amount}
            />
          </label>
        </div>

        <div className="grid gap-3 text-sm">
          <div className="flex items-center justify-between rounded-xl border border-border bg-[rgba(255,255,255,0.75)] px-4 py-3">
            <span className="text-muted">Estimated shares</span>
            <span className="text-foreground">{estimatedShares}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border bg-[rgba(255,255,255,0.75)] px-4 py-3">
            <span className="text-muted">Allowance</span>
            <span className="text-right text-foreground">
              {allowanceStatus}: {allowance}
            </span>
          </div>
        </div>

        <ConnectButton />

        <button
          className="w-full rounded-2xl bg-foreground px-4 py-4 text-sm font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={actionDisabled}
          onClick={onPrimaryAction}
          type="button"
        >
          {actionLabel}
        </button>

        <div className="rounded-2xl border border-border bg-[rgba(255,255,255,0.72)] p-4">
          <p className="text-sm font-medium text-foreground">{actionStatusTitle}</p>
          <p className="mt-1 text-sm leading-6 text-muted">{actionStatusDetail}</p>
          {explorerUrl ? (
            <a
              className="mt-3 inline-flex text-sm font-medium text-accent underline-offset-4 hover:underline"
              href={explorerUrl}
              rel="noreferrer"
              target="_blank"
            >
              View on BaseScan
            </a>
          ) : null}
          {actionError ? (
            <p className="mt-3 text-xs leading-5 text-[#a83f2f]">{actionError}</p>
          ) : null}
        </div>

        <p className="text-xs leading-6 text-muted">
          The write path uses a standard ERC-20 approval followed by the vault
          deposit call. No withdrawal flow is implemented in this app.
        </p>
      </div>
    </section>
  );
}
