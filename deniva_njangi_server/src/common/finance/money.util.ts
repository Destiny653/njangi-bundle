/**
 * Fixed-precision financial arithmetic utilities.
 * Uses integer minor units (e.g. cents / 100ths) internally so no floating-point
 * drift occurs during authoritative ledger, savings, Njangi, or loan calculations.
 */

export type RoundingMode = 'HALF_UP' | 'FLOOR' | 'CEIL';

export function parseMoneyToMinorUnits(
  value: string | number | bigint | null | undefined,
  decimals = 2,
): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  if (typeof value === 'bigint') {
    return Number(value);
  }

  const raw = typeof value === 'number' ? value.toFixed(decimals + 4) : String(value).trim();
  const normalized = raw.replace(/,/g, '');
  const match = normalized.match(/^(-)?(\d+)(?:\.(\d+))?$/);
  if (!match) {
    throw new Error(`Invalid monetary amount: "${String(value)}"`);
  }

  const negative = Boolean(match[1]);
  const whole = match[2];
  const fracRaw = match[3] || '';
  const padded = fracRaw.padEnd(decimals + 1, '0');
  const fracMain = padded.slice(0, decimals);
  const roundDigit = Number(padded.charAt(decimals) || '0');

  let units = Number(whole) * 10 ** decimals + (decimals > 0 ? Number(fracMain) : 0);
  if (roundDigit >= 5) {
    units += 1;
  }

  return negative ? -units : units;
}

export function formatMinorUnits(units: number, decimals = 2): string {
  const safe = Math.round(units);
  const negative = safe < 0;
  const abs = Math.abs(safe);
  const factor = 10 ** decimals;
  const whole = Math.floor(abs / factor);
  const frac = abs % factor;
  const base = decimals > 0 ? `${whole}.${String(frac).padStart(decimals, '0')}` : `${whole}`;
  return negative && abs > 0 ? `-${base}` : base;
}

export function addMoney(a: string | number, b: string | number, decimals = 2): string {
  return formatMinorUnits(
    parseMoneyToMinorUnits(a, decimals) + parseMoneyToMinorUnits(b, decimals),
    decimals,
  );
}

export function subtractMoney(a: string | number, b: string | number, decimals = 2): string {
  return formatMinorUnits(
    parseMoneyToMinorUnits(a, decimals) - parseMoneyToMinorUnits(b, decimals),
    decimals,
  );
}

export function multiplyMinorUnitsByRatio(
  units: number,
  numerator: number,
  denominator: number,
  rounding: RoundingMode = 'HALF_UP',
): number {
  if (denominator === 0) {
    throw new Error('Division by zero in monetary ratio');
  }
  const exact = (units * numerator) / denominator;
  if (rounding === 'FLOOR') {
    return Math.floor(exact);
  }
  if (rounding === 'CEIL') {
    return Math.ceil(exact);
  }
  return exact >= 0 ? Math.round(exact) : -Math.round(Math.abs(exact));
}

/**
 * Splits totalMinorUnits evenly across `parts` installments without losing or creating money.
 * Any remainder units are added to the final installment (or distributed 1 per installment from the start).
 */
export function divideEvenlyWithFinalAdjustment(
  totalMinorUnits: number,
  parts: number,
): number[] {
  if (parts <= 0 || !Number.isInteger(parts)) {
    throw new Error(`Parts must be a positive integer, got ${parts}`);
  }
  const base = Math.trunc(totalMinorUnits / parts);
  const remainder = totalMinorUnits - base * parts;
  const result = Array<number>(parts).fill(base);
  result[parts - 1] += remainder;
  return result;
}

/**
 * Splits totalMinorUnits proportionally across weights using largest-remainder allocation
 * so the sum of allocations equals totalMinorUnits exactly.
 */
export function allocateProportionally(
  totalMinorUnits: number,
  weights: number[],
): number[] {
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (totalWeight === 0) {
    return divideEvenlyWithFinalAdjustment(totalMinorUnits, weights.length);
  }

  const rawShares = weights.map((w) => (totalMinorUnits * Math.max(0, w)) / totalWeight);
  const floored = rawShares.map((s) => Math.floor(s));
  let remainder = totalMinorUnits - floored.reduce((acc, v) => acc + v, 0);

  const indexedRemainders = rawShares
    .map((s, idx) => ({ idx, rem: s - floored[idx] }))
    .sort((a, b) => b.rem - a.rem);

  for (let i = 0; i < indexedRemainders.length && remainder > 0; i++) {
    floored[indexedRemainders[i].idx] += 1;
    remainder -= 1;
  }

  return floored;
}

export function generateUniqueReference(prefix: string): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}
