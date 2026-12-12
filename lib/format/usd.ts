export function formatUsd(amount: string): string {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return amount;
  }

  const fraction = amount.split(".")[1] ?? "";
  const hasCents = /[1-9]/.test(fraction);

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(value);
}
