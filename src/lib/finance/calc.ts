/**
 * Shared shapes and helpers for the payment simulator. Pure functions, no UI.
 * The formulas for each method live in ./scenarios.ts.
 */

export interface ScheduleRow {
  /** 1 = first payment month (usually next month). 0 = paid today. */
  month: number;
  principal: number;
  interest: number;
  fee: number;
  payment: number;
  balance: number;
}

export interface ScenarioResult {
  method: Method;
  principal: number;
  months: number;
  paidToday: number;
  /** Typical monthly payment (excludes one-off fees billed in month 1). */
  monthly: number;
  totalInterest: number;
  totalFees: number;
  totalRepayment: number;
  /** totalRepayment − principal */
  extraCost: number;
  schedule: ScheduleRow[];
}

export type Method = "cash" | "installment" | "paylater";

const clean = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min;

/** Splits `total` into `n` integer parts whose sum is exactly `total` (last part absorbs rounding). */
export function splitEvenly(total: number, n: number): number[] {
  const count = Math.max(1, Math.round(n));
  const base = Math.floor(total / count);
  const parts = Array.from({ length: count }, () => base);
  parts[count - 1] += Math.round(total) - base * count;
  return parts;
}

// ───────────────────────────────── Cash

export function cashScenario(principalIn: number): ScenarioResult {
  const principal = Math.round(clean(principalIn));
  return {
    method: "cash",
    principal,
    months: 0,
    paidToday: principal,
    monthly: 0,
    totalInterest: 0,
    totalFees: 0,
    totalRepayment: principal,
    extraCost: 0,
    schedule: principal > 0 ? [{ month: 0, principal, interest: 0, fee: 0, payment: principal, balance: 0 }] : [],
  };
}
