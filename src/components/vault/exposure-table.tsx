type ExposureRow = {
  id: string;
  label: string;
  allocation: string;
  absoluteCap: string;
  relativeCap: string;
};

type ExposureTableProps = {
  rows: ExposureRow[];
  isLoading: boolean;
  sourceLabel: string;
};

export function ExposureTable({ rows, isLoading, sourceLabel }: ExposureTableProps) {
  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-border bg-white/85 shadow-[0_18px_40px_rgba(17,17,17,0.08)] backdrop-blur">
      <div className="border-b border-border px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-muted">
              Exposure
            </p>
            <h2 className="mt-2 text-xl font-semibold text-foreground">
              Current allocation
            </h2>
          </div>
          <p className="text-sm text-muted">{sourceLabel}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm text-foreground">
          <thead className="border-b border-border text-xs uppercase tracking-[0.18em] text-muted">
            <tr>
              <th className="px-5 py-4 font-medium sm:px-6">Market</th>
              <th className="px-5 py-4 font-medium sm:px-6">Allocation</th>
              <th className="px-5 py-4 font-medium sm:px-6">Absolute Cap</th>
              <th className="px-5 py-4 font-medium sm:px-6">Relative Cap</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="px-5 py-6 text-muted sm:px-6" colSpan={4}>
                  Loading vault exposure...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-5 py-6 text-muted sm:px-6" colSpan={4}>
                  No onchain exposure rows are currently available for this vault.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-border/70 last:border-b-0">
                  <td className="px-5 py-5 sm:px-6">
                    <div className="font-medium text-foreground">{row.label}</div>
                  </td>
                  <td className="px-5 py-5 text-foreground sm:px-6">
                    {row.allocation}
                  </td>
                  <td className="px-5 py-5 text-muted sm:px-6">{row.absoluteCap}</td>
                  <td className="px-5 py-5 text-muted sm:px-6">{row.relativeCap}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
