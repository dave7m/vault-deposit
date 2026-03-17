"use client";

import { useState } from "react";

import { QrCode } from "@/components/qr/qr-code";
import { DepositCard } from "@/components/vault/deposit-card";
import { ExposureTable } from "@/components/vault/exposure-table";
import { useDepositFlow } from "@/hooks/use-deposit-flow";
import { useVaultExposure } from "@/hooks/use-vault-exposure";
import { VaultStats } from "@/components/vault/vault-stats";
import { useVaultData } from "@/hooks/use-vault-data";
import {
  MORPHO_VAULT_ADDRESS,
  SUPPORTED_CHAIN_LABEL,
} from "@/lib/morpho/constants";

export function VaultPage() {
  const [amount, setAmount] = useState("");
  const vaultData = useVaultData(amount);
  const exposure = useVaultExposure(
    vaultData.vault.assetAddress,
    vaultData.asset.decimals,
    vaultData.asset.symbol,
    vaultData.vault.totalAssets,
  );
  const depositFlow = useDepositFlow({
    assetAddress: vaultData.vault.assetAddress,
    assetSymbol: vaultData.asset.symbol,
    allowance: vaultData.asset.allowance,
    parsedAmount: vaultData.preview.parsedAmount,
    refreshReads: vaultData.refresh,
    walletBalance: vaultData.asset.userBalance,
  });

  return (
    <main className="min-h-screen px-3 py-4 sm:px-6 sm:py-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 sm:gap-6">
        <section className="overflow-hidden rounded-[2rem] border border-border bg-card/90 shadow-[0_24px_80px_rgba(17,17,17,0.08)] backdrop-blur">
          <div className="grid gap-6 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:px-8 lg:py-10">
            <div className="flex flex-col gap-8">
              <div className="flex flex-col gap-4 sm:gap-5">
                <div className="flex flex-wrap items-center gap-2 text-xs sm:gap-3 sm:text-sm">
                  <span className="rounded-full border border-border bg-white/70 px-3 py-1 text-foreground">
                    {SUPPORTED_CHAIN_LABEL}
                  </span>
                  <span className="rounded-full border border-border bg-white/70 px-3 py-1 text-foreground">
                    {vaultData.display.assetLabel}
                  </span>
                  <span className="rounded-full border border-border bg-white/70 px-3 py-1 text-muted">
                    Vault V2
                  </span>
                </div>

                <div className="max-w-3xl">
                  <p className="text-sm uppercase tracking-[0.28em] text-muted">
                    Morpho Vault Deposit
                  </p>
                  <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-6xl">
                    {vaultData.display.title}
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:mt-4 sm:text-base sm:leading-7 lg:text-lg">
                    Deposit your USDC to our vault now - at your own risk!
                  </p>
                </div>

                <div className="rounded-2xl border border-border bg-white/55 p-3 font-mono text-[11px] leading-5 text-muted sm:p-4 sm:text-xs">
                  <span className="mr-2 text-foreground/80">Vault address:</span>
                  <span className="break-all sm:break-words">
                    {MORPHO_VAULT_ADDRESS}
                  </span>
                </div>
              </div>

              <aside className="order-first lg:order-none lg:hidden">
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
                  explorerUrl={depositFlow.explorerUrl}
                  onAmountChange={setAmount}
                  onPrimaryAction={depositFlow.handlePrimaryAction}
                  walletBalance={vaultData.display.walletBalance}
                />
              </aside>

              <VaultStats
                destinationCount={exposure.data?.destinationCount ?? "Loading..."}
                idleLiquidity={exposure.data?.idleLiquidity ?? "Loading..."}
                totalAssets={vaultData.display.totalAssets}
              />


              <ExposureTable
                isLoading={exposure.isLoading}
                rows={exposure.data?.rows ?? []}
                sourceLabel={exposure.data?.sourceLabel ?? "Loading source..."}
              />
            </div>

            <aside className="hidden lg:block lg:pt-2">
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
                explorerUrl={depositFlow.explorerUrl}
                onAmountChange={setAmount}
                onPrimaryAction={depositFlow.handlePrimaryAction}
                walletBalance={vaultData.display.walletBalance}
              />
            </aside>
          </div>
        </section>

        <QrCode />
      </div>
    </main>
  );
}
