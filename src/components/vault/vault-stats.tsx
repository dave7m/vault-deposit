type VaultStatsProps = {
  totalAssets: string;
  idleLiquidity: string;
  destinationCount: string;
};

export function VaultStats({
  totalAssets,
  idleLiquidity,
  destinationCount,
}: VaultStatsProps) {
  const statItems = [
    {
      label: "Vault total assets",
      value: totalAssets,
    },
    {
      label: "Idle liquidity",
      value: idleLiquidity,
    },
    {
      label: "Configured markets",
      value: destinationCount,
    },
  ];

  return (
    <section className="grid gap-4 md:grid-cols-3">
      {statItems.map((item) => (
        <div
          key={item.label}
          className="rounded-[1.5rem] border border-border bg-white/65 p-5"
        >
          <p className="text-sm text-muted">{item.label}</p>
          <p className="mt-3 text-xl font-semibold tracking-tight text-foreground">
            {item.value}
          </p>
        </div>
      ))}
    </section>
  );
}
