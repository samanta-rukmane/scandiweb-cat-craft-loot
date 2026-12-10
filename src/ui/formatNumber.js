const UNITS = ["K", "M", "B", "T"];

export function formatNumber(value, maxFractionDigits = 0) {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0";

  if (Math.abs(number) < 10000) {
    return number.toLocaleString("en-US", {
      maximumFractionDigits: maxFractionDigits,
    });
  }

  let short = number / 1000;
  let unit = 0;

  while (Math.abs(short) >= 999.95 && unit < UNITS.length - 1) {
    short /= 1000;
    unit += 1;
  }

  return `${Number(short.toFixed(1))}${UNITS[unit]}`;
}