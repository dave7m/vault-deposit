import { formatUnits, parseUnits } from "viem";

export function formatTokenAmount(value?: string | number | bigint): string {
  if (value === undefined || value === null) {
    return "Pending";
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (typeof value === "number") {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 4,
    }).format(value);
  }

  return value;
}

export function formatUnitsDisplay(
  value: bigint | undefined,
  decimals: number | undefined,
  options?: {
    fallback?: string;
    maximumFractionDigits?: number;
  },
): string {
  if (value === undefined || decimals === undefined) {
    return options?.fallback ?? "Pending";
  }

  const formatted = formatUnits(value, decimals);
  const numericValue = Number(formatted);

  if (Number.isFinite(numericValue)) {
    return new Intl.NumberFormat("en-US", {
      maximumFractionDigits: options?.maximumFractionDigits ?? 4,
    }).format(numericValue);
  }

  return formatted;
}

export function parseTokenInput(
  value: string,
  decimals: number | undefined,
): bigint | undefined {
  if (!value || decimals === undefined) {
    return undefined;
  }

  try {
    return parseUnits(value, decimals);
  } catch {
    return undefined;
  }
}
