type VaultStatsProps = {
  totalAssets: string;
  assetsPerShare: string;
  userShares: string;
};

export function VaultStats({
  totalAssets,
  assetsPerShare,
  userShares,
}: VaultStatsProps) {
  const statItems = [
    {
      label: "Vault total assets",
      value: totalAssets,
    },
    {
      label: "Assets per share",
      value: assetsPerShare,
    },
    {
      label: "Your shares",
      value: userShares,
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
