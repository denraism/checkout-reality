import { cashScenario, splitEvenly, type ScenarioResult } from "./calc";
import { formatPct } from "./format";

/**
 * Payment simulator logic: pure functions, no UI.
 *
 * Every percentage here is an assumption the visitor sets for an educational simulation. None of them
 * is the rate of any bank, paylater provider or lender, and nothing is ever charged.
 */

export type PayMethod = "cash" | "installment" | "paylater";
export const methods: PayMethod[] = ["cash", "installment", "paylater"];

export type Tenor = 3 | 6 | 12;
export const tenors: readonly Tenor[] = [3, 6, 12];

/** A percentage the visitor sets with a slider. */
export interface PercentRange {
  min: number;
  max: number;
  step: number;
  default: number;
}

/** Simulated flat interest per month, % of the item price. */
export type InterestRate = number;
export const INTEREST_RANGE: PercentRange = { min: 0, max: 5, step: 0.5, default: 1 };

/** Simulated one-off paylater fee, % of the bill. */
export type PaylaterFee = number;
export const PAYLATER_FEE_RANGE: PercentRange = { min: 0, max: 10, step: 0.5, default: 2 };

/** Days from checkout to the simulated paylater due date. */
export const PAYLATER_DUE_DAYS = 30;

/** Largest total the simulator accepts. Far above any realistic cart, small enough for exact integer maths. */
export const MAX_TOTAL = 10_000_000_000;

export interface SimSettings {
  installment: { months: Tenor; ratePct: InterestRate };
  paylater: { feePct: PaylaterFee };
}

export const defaultSettings: SimSettings = {
  installment: { months: 3, ratePct: INTEREST_RANGE.default },
  paylater: { feePct: PAYLATER_FEE_RANGE.default },
};

export const methodMeta: Record<PayMethod, { label: string; short: string; line: string }> = {
  cash: {
    label: "Tunai",
    short: "Tunai",
    line: "Pembayaran selesai tanpa kewajiban tagihan lanjutan.",
  },
  installment: {
    label: "Cicilan",
    short: "Cicilan",
    line: "Pembayaran terasa lebih ringan setiap bulan, tetapi kamu memiliki kewajiban selama tenor berlangsung.",
  },
  paylater: {
    label: "Paylater",
    short: "Paylater",
    line: "Pembayaran ditunda, bukan dihilangkan. Pastikan kamu memahami jumlah tagihan dan waktu pembayarannya.",
  },
};

export const DISCLAIMER = "Perhitungan ini merupakan simulasi edukasi dan bukan penawaran kredit atau pinjaman nyata.";

// ───────────────────────────── Validation

export class SimulationInputError extends Error {}

/** A cart total must be a whole, non-negative number of rupiah within MAX_TOTAL. */
export function validateTotal(total: unknown): number {
  if (typeof total !== "number" || !Number.isFinite(total)) throw new SimulationInputError("Total belanja tidak valid.");
  if (total < 0) throw new SimulationInputError("Total belanja tidak boleh negatif.");
  if (total > MAX_TOTAL) throw new SimulationInputError("Total belanja melebihi batas simulasi.");
  return Math.round(total);
}

const pick = <T extends number>(allowed: readonly T[], value: unknown, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** True for a finite number inside the range that lands exactly on one of its steps. */
export function isInRange(range: PercentRange, v: unknown): v is number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < range.min || v > range.max) return false;
  // Steps are 0.5, a power of two, so this division is exact for every valid value.
  return Number.isInteger((v - range.min) / range.step);
}

/** Clamps a number into the range and onto the nearest step. Anything that is not a number becomes the default. */
export function snapToRange(range: PercentRange, v: unknown): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return range.default;
  const clamped = Math.min(range.max, Math.max(range.min, v));
  return range.min + Math.round((clamped - range.min) / range.step) * range.step;
}

export const isTenor = (v: unknown): v is Tenor => tenors.includes(v as Tenor);
export const isInterestRate = (v: unknown): v is InterestRate => isInRange(INTEREST_RANGE, v);
export const isPaylaterFee = (v: unknown): v is PaylaterFee => isInRange(PAYLATER_FEE_RANGE, v);
export const isPayMethod = (v: unknown): v is PayMethod => methods.includes(v as PayMethod);

/** Turns anything (saved state, older versions, bad input) into valid settings, field by field. */
export function sanitizeSettings(raw: unknown): SimSettings {
  const r = (raw ?? {}) as { installment?: { months?: unknown; ratePct?: unknown }; paylater?: { feePct?: unknown } };
  return {
    installment: {
      months: pick(tenors, r.installment?.months, defaultSettings.installment.months),
      ratePct: snapToRange(INTEREST_RANGE, r.installment?.ratePct),
    },
    paylater: { feePct: snapToRange(PAYLATER_FEE_RANGE, r.paylater?.feePct) },
  };
}

// ───────────────────────────── Calculations

/**
 * Percentages move in 0.5 steps, so `amount × pct / 100` equals `amount × (pct × 2) / 200`, which keeps
 * every product an exact integer. Rounding to rupiah happens once, at the end, half up.
 */
const halfSteps = (pct: number) => Math.round(pct * 2);
const roundDiv = (n: number, d: number) => Math.floor((2 * n + d) / (2 * d));

/** Which displayed amounts had to be rounded to whole rupiah (for an honest "≈" in the UI). */
export function installmentRounding(total: number, months: Tenor, ratePct: InterestRate): { interest: boolean; monthly: boolean } {
  const price = validateTotal(total);
  const numerator = price * halfSteps(ratePct) * months;
  const bill = price + roundDiv(numerator, 200);
  return { interest: numerator % 200 !== 0, monthly: bill % months !== 0 };
}

export function paylaterRounding(total: number, feePct: PaylaterFee): { fee: boolean } {
  return { fee: (validateTotal(total) * halfSteps(feePct)) % 200 !== 0 };
}

/** Tunai (bayar langsung): the whole total, paid today. */
export function cashFor(total: number): ScenarioResult {
  return cashScenario(validateTotal(total));
}

/**
 * Splits a bill into `n` monthly payments: every month pays the rounded formula amount, and the last
 * month takes whatever rounding is left so the payments add up to the bill exactly.
 */
export function monthlyPayments(bill: number, n: number): { monthly: number; payments: number[] } {
  let monthly = Math.round(bill / n);
  // For tiny bills, rounding up could leave the last month negative; round down instead.
  if (bill - monthly * (n - 1) < 0) monthly = Math.floor(bill / n);
  const payments = Array.from({ length: n }, (_, i) => (i < n - 1 ? monthly : bill - monthly * (n - 1)));
  return { monthly, payments };
}

/**
 * Cicilan, flat rate:
 *   Total bunga       = Harga produk × (Bunga bulanan / 100) × Tenor
 *   Total pembayaran  = Harga produk + Total bunga
 *   Cicilan per bulan = Total pembayaran / Tenor
 * Interest is computed exactly and rounded once to whole rupiah. Every month pays the same amount
 * except the last, which absorbs rounding, so the schedule adds up to the total exactly.
 */
export function installmentFor(total: number, months: Tenor, ratePct: InterestRate): ScenarioResult {
  const price = validateTotal(total);
  if (!isTenor(months)) throw new SimulationInputError("Tenor harus 3, 6, atau 12 bulan.");
  if (!isInterestRate(ratePct))
    throw new SimulationInputError("Bunga simulasi harus antara 0% dan 5% per bulan, dengan kelipatan 0,5%.");

  const totalInterest = roundDiv(price * halfSteps(ratePct) * months, 200);
  const totalBill = price + totalInterest;
  const { monthly, payments } = monthlyPayments(totalBill, months);
  // Interest is spread evenly over the months; the rest of each payment is principal.
  const interestParts = splitEvenly(totalInterest, months);

  let balance = totalBill;
  const schedule =
    price > 0
      ? payments.map((payment, i) => {
          balance -= payment;
          return {
            month: i + 1,
            principal: payment - interestParts[i],
            interest: interestParts[i],
            fee: 0,
            payment,
            balance: Math.max(0, balance),
          };
        })
      : [];

  return {
    method: "installment",
    principal: price,
    months,
    paidToday: 0,
    monthly: price > 0 ? monthly : 0,
    totalInterest,
    totalFees: 0,
    totalRepayment: totalBill,
    extraCost: totalInterest,
    schedule,
  };
}

/**
 * Paylater: one bill for the whole total plus the chosen simulated fee, due PAYLATER_DUE_DAYS later.
 *   Biaya Paylater = Harga produk × (Persentase biaya / 100)
 *   Total tagihan  = Harga produk + Biaya Paylater
 */
export function paylaterFor(total: number, feePct: PaylaterFee): ScenarioResult {
  const price = validateTotal(total);
  if (!isPaylaterFee(feePct))
    throw new SimulationInputError("Biaya paylater simulasi harus antara 0% dan 10%, dengan kelipatan 0,5%.");

  const fee = roundDiv(price * halfSteps(feePct), 200);
  const bill = price + fee;
  return {
    method: "paylater",
    principal: price,
    months: 1,
    paidToday: 0,
    monthly: bill,
    totalInterest: 0,
    totalFees: fee,
    totalRepayment: bill,
    extraCost: fee,
    schedule: price > 0 ? [{ month: 1, principal: price, interest: 0, fee, payment: bill, balance: 0 }] : [],
  };
}

/** The simulated due date: PAYLATER_DUE_DAYS calendar days after `from`. */
export function paylaterDueDate(from: Date | number): Date {
  const d = new Date(from);
  if (Number.isNaN(d.getTime())) throw new SimulationInputError("Tanggal tidak valid.");
  d.setDate(d.getDate() + PAYLATER_DUE_DAYS);
  return d;
}

export type AllScenarios = Record<PayMethod, ScenarioResult>;

/** All three methods for one cart total, with the visitor's chosen tenor, rate and fee. */
export function computeAll(total: number, settings: SimSettings): AllScenarios {
  const s = sanitizeSettings(settings);
  return {
    cash: cashFor(total),
    installment: installmentFor(total, s.installment.months, s.installment.ratePct),
    paylater: paylaterFor(total, s.paylater.feePct),
  };
}

/** Short label for a method with its chosen options, e.g. "Cicilan 6 bulan, bunga 1,5%/bulan". */
export function methodLabel(method: PayMethod, settings: SimSettings): string {
  const s = sanitizeSettings(settings);
  if (method === "installment") return `Cicilan ${s.installment.months} bulan, bunga ${formatPct(s.installment.ratePct, 1)}/bulan`;
  if (method === "paylater") return `Paylater, biaya ${formatPct(s.paylater.feePct, 1)}`;
  return methodMeta.cash.label;
}
