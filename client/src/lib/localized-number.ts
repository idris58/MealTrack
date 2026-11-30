/** Convert Bengali numerals to ASCII digits for JavaScript numeric parsing. */
export function normalizeBengaliDigits(value: string): string {
  return value.replace(/[\u09E6-\u09EF]/g, (digit) =>
    String(digit.charCodeAt(0) - 0x09e6),
  );
}

export const LOCALIZED_DECIMAL_INPUT_PATTERN = /^[0-9\u09E6-\u09EF]*\.?[0-9\u09E6-\u09EF]*$/;

export function parseLocalizedDecimal(value: string) {
  const normalized = normalizeBengaliDigits(value.trim());
  return normalized ? Number.parseFloat(normalized) : Number.NaN;
}
