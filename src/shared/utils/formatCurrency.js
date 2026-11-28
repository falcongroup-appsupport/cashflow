/**
 * Formats a numeric value into AED currency with 2 decimals and thousands separators.
 * Example: 12345.6 -> "AED 12,345.60" or "12,345.60"
 */
export function formatCurrency(value, showPrefix = true) {
  if (value === null || value === undefined || value === "") return "—";
  const num = typeof value === "number" ? value : parseFloat(value);
  if (isNaN(num)) return "—";

  const formatted = new Intl.NumberFormat("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);

  return showPrefix ? `AED ${formatted}` : formatted;
}

/**
 * Format a pure number string with thousands separators and 2 decimals
 */
export function formatAmount(value) {
  if (value === null || value === undefined || value === "") return "0.00";
  const num = typeof value === "number" ? value : parseFloat(value);
  if (isNaN(num)) return "0.00";
  return new Intl.NumberFormat("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}
