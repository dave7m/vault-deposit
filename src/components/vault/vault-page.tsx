"use client";

import { useState } from "react";

import { DepositCard } from "@/components/vault/deposit-card";
import { useDepositFlow } from "@/hooks/use-deposit-flow";
import { VaultStats } from "@/components/vault/vault-stats";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  MORPHO_VAULT_ADDRESS,
  SUPPORTED_CHAIN_LABEL,
} from "@/lib/morpho/constants";

export function VaultPage() {
  const [amount, setAmount] = useState("");
  const vaultData = useVaultData(amount);
  const depositFlow = useDepositFlow({
    assetAddress: vaultData.vault.assetAddress,
    assetSymbol: vaultData.asset.symbol,
    allowance: vaultData.asset.allowance,
    parsedAmount: vaultData.preview.parsedAmount,
    refreshReads: vaultData.refresh,
    walletBalance: vaultData.asset.userBalance,
  });

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <section className="overflow-hidden rounded-[2rem] border border-border bg-card/90 shadow-[0_24px_80px_rgba(17,17,17,0.08)] backdrop-blur">
          <div className="grid gap-8 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 lg:py-10">
            <div className="flex flex-col gap-8">
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="rounded-full border border-border bg-white/70 px-3 py-1 text-foreground">
                    {SUPPORTED_CHAIN_LABEL}
                  </span>
                  <span className="rounded-full border border-border bg-white/70 px-3 py-1 text-foreground">
                    {vaultData.display.assetLabel}
                  </span>
                  <span className="rounded-full border border-border bg-white/70 px-3 py-1 text-muted">
                    Single vault
                  </span>
                </div>

                <div className="max-w-3xl">
                  <p className="text-sm uppercase tracking-[0.28em] text-muted">
                    Morpho deposit frontend
                  </p>
                  <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                    {vaultData.display.title}
                  </h1>
                  <p className="mt-4 max-w-2xl text-base leading-7 text-muted sm:text-lg">
                    Base-only deposit surface for a single Morpho vault. The
                    current UI is reading live vault and wallet state from the
                    configured Base RPC endpoint.
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-white/55 p-4 font-mono text-xs text-muted">
                  Vault address: {MORPHO_VAULT_ADDRESS}
                </div>
              </div>

              <VaultStats
                assetsPerShare={vaultData.display.assetsPerShare}
                totalAssets={vaultData.display.totalAssets}
                userShares={vaultData.display.userShares}
              />

              <div className="flex flex-wrap gap-3 border-b border-border pb-2">
                {["Deposit", "Vault details", "Activity"].map((tab, index) => (
                  <button
                    key={tab}
                    className={[
                      "rounded-full px-4 py-2 text-sm transition",
                      index === 0
                        ? "bg-foreground text-background"
                        : "border border-border bg-white/60 text-muted",
                    ].join(" ")}
                    type="button"
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <aside className="lg:pt-2">
              <DepositCard
                allowance={vaultData.display.allowance}
                allowanceStatus={vaultData.display.allowanceStatus}
                actionDisabled={depositFlow.disabled}
                actionError={depositFlow.errorMessage}
                actionLabel={depositFlow.ctaLabel}
                actionStatusDetail={depositFlow.statusDetail}
                actionStatusTitle={depositFlow.statusTitle}
                amount={amount}
                assetLabel={vaultData.display.assetLabel}
                estimatedShares={vaultData.display.estimatedShares}
                explorerUrl={depositFlow.explorerUrl}
                onAmountChange={setAmount}
                onPrimaryAction={depositFlow.handlePrimaryAction}
                walletBalance={vaultData.display.walletBalance}
              />
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
