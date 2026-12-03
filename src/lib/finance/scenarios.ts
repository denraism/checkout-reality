import { cashScenario, splitEvenly, type ScenarioResult } from "./calc";

/**
 * Payment simulator logic: pure functions, no UI.
 *
 * Every rate here is a hypothetical, round-number assumption the visitor picks. None of them is the
 * offer of any bank, paylater provider or lender, and nothing is ever charged.
 */

export type PayMethod = "cash" | "installment" | "paylater";
export const methods: PayMethod[] = ["cash", "installment", "paylater"];

export type Tenor = 3 | 6 | 12;
export const tenors: readonly Tenor[] = [3, 6, 12];

/** Simulated flat interest per month, % of the item price. */
export type InterestRate = 0 | 1 | 2;
export const interestRates: readonly InterestRate[] = [0, 1, 2];

/** Simulated one-off paylater fee, % of the bill. */
export type PaylaterFee = 0 | 3 | 5;
export const paylaterFees: readonly PaylaterFee[] = [0, 3, 5];

/** Days from checkout to the simulated paylater due date. */
export const PAYLATER_DUE_DAYS = 30;

/** Largest total the simulator accepts. Far above any realistic cart, small enough for exact integer maths. */
export const MAX_TOTAL = 10_000_000_000;

export interface SimSettings {
  installment: { months: Tenor; ratePct: InterestRate };
  paylater: { feePct: PaylaterFee };
}

export const defaultSettings: SimSettings = {
  installment: { months: 3, ratePct: 0 },
  paylater: { feePct: 3 },
};

export const methodMeta: Record<PayMethod, { label: string; short: string; line: string }> = {
  cash: {
    label: "Bayar langsung",
    short: "Bayar langsung",
    line: "Lunas hari ini. Tidak ada kewajiban pembayaran lanjutan.",
  },
  installment: {
    label: "Cicilan",
    short: "Cicilan",
    line: "Ada kewajiban membayar setiap bulan sampai tenor selesai.",
  },
  paylater: {
    label: "Paylater",
    short: "Paylater",
    line: "Pembayaran hanya ditunda. Tagihan harus dilunasi penuh sebelum jatuh tempo.",
  },
};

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

export const isTenor = (v: unknown): v is Tenor => tenors.includes(v as Tenor);
export const isInterestRate = (v: unknown): v is InterestRate => interestRates.includes(v as InterestRate);
export const isPaylaterFee = (v: unknown): v is PaylaterFee => paylaterFees.includes(v as PaylaterFee);
export const isPayMethod = (v: unknown): v is PayMethod => methods.includes(v as PayMethod);

/** Turns anything (saved state, older versions, bad input) into valid settings, field by field. */
export function sanitizeSettings(raw: unknown): SimSettings {
  const r = (raw ?? {}) as { installment?: { months?: unknown; ratePct?: unknown }; paylater?: { feePct?: unknown } };
  return {
    installment: {
      months: pick(tenors, r.installment?.months, defaultSettings.installment.months),
      ratePct: pick(interestRates, r.installment?.ratePct, defaultSettings.installment.ratePct),
    },
    paylater: { feePct: pick(paylaterFees, r.paylater?.feePct, defaultSettings.paylater.feePct) },
  };
}

// ───────────────────────────── Calculations

/** Bayar langsung: the whole total, paid today. */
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
 *   Total bunga     = Harga barang × bunga bulanan × jumlah bulan
 *   Cicilan bulanan = (Harga barang + total bunga) / jumlah bulan
 * Rounded to whole rupiah. Every month pays the same amount except the last, which absorbs rounding,
 * so the schedule adds up to the total bill exactly.
 */
export function installmentFor(total: number, months: Tenor, ratePct: InterestRate): ScenarioResult {
  const price = validateTotal(total);
  if (!isTenor(months)) throw new SimulationInputError("Tenor harus 3, 6, atau 12 bulan.");
  if (!isInterestRate(ratePct)) throw new SimulationInputError("Bunga simulasi harus 0%, 1%, atau 2% per bulan.");

  const totalInterest = Math.round((price * ratePct * months) / 100);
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

/** Paylater: one bill for the whole total plus the chosen simulated fee, due PAYLATER_DUE_DAYS later. */
export function paylaterFor(total: number, feePct: PaylaterFee): ScenarioResult {
  const price = validateTotal(total);
  if (!isPaylaterFee(feePct)) throw new SimulationInputError("Biaya paylater simulasi harus 0%, 3%, atau 5%.");

  const fee = Math.round((price * feePct) / 100);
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

/** Short label for a method with its chosen options, e.g. "Cicilan 6 bulan, bunga 1%". */
export function methodLabel(method: PayMethod, settings: SimSettings): string {
  const s = sanitizeSettings(settings);
  if (method === "installment") return `Cicilan ${s.installment.months} bulan, bunga ${s.installment.ratePct}%`;
  if (method === "paylater") return `Paylater, biaya ${s.paylater.feePct}%`;
  return methodMeta.cash.label;
}
