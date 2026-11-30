import { cashScenario, installmentScenario, paylaterScenario, type Method, type ScenarioResult } from "./calc";

/** The three payment methods the simulator offers. All of them are virtual. */
export type PayMethod = Exclude<Method, "loan">;
export const methods: PayMethod[] = ["cash", "installment", "paylater"];

export type Tenor = 3 | 6 | 12;
export const tenors: Tenor[] = [3, 6, 12];

/** The only choices the visitor makes: tenor, and whether to see the hypothetical-interest version. */
export interface SimSettings {
  installment: { months: Tenor; withInterest: boolean };
}

export const defaultSettings: SimSettings = { installment: { months: 3, withInterest: false } };

/**
 * Hypothetical assumptions. Round numbers on purpose, so nobody mistakes them for a real offer.
 * They are not the terms of any bank, paylater provider or lender.
 */
export const ASSUMPTIONS = {
  installmentFlatPctPerMonth: 2,
  installmentAdminPct: 1,
  paylaterFeePct: 3,
  paylaterDueDays: 30,
  paylaterLateFeePctPerDay: 0.3,
  paylaterLateDaysExample: 7,
} as const;

export const methodMeta: Record<PayMethod, { label: string; short: string; line: string }> = {
  cash: { label: "Bayar Langsung", short: "Bayar langsung", line: "Lunas hari ini. Tidak ada tagihan yang menunggu." },
  installment: { label: "Cicilan Simulasi", short: "Cicilan", line: "Dibagi rata per bulan. Bebannya ikut ke bulan berikutnya." },
  paylater: { label: "Bayar Nanti (Paylater Simulasi)", short: "Paylater", line: "Bayar nanti bukan berarti gratis." },
};

export function installmentFor(total: number, months: Tenor, withInterest: boolean): ScenarioResult {
  return installmentScenario({
    principal: total,
    months,
    monthlyFlatPct: withInterest ? ASSUMPTIONS.installmentFlatPctPerMonth : 0,
    adminFeePct: withInterest ? ASSUMPTIONS.installmentAdminPct : 0,
  });
}

export function paylaterFor(total: number): ScenarioResult {
  return paylaterScenario({
    principal: total,
    months: 1,
    monthlyFeePct: ASSUMPTIONS.paylaterFeePct,
    adminFeePct: 0,
    lateDays: 0,
    lateFeePctPerDay: ASSUMPTIONS.paylaterLateFeePctPerDay,
    lateFeeCapPct: 100,
  });
}

/** Illustrative late fee if the single paylater bill is paid a few days late. */
export function paylaterLateExample(total: number): { days: number; fee: number } {
  const bill = paylaterFor(total).totalRepayment;
  const days = ASSUMPTIONS.paylaterLateDaysExample;
  return { days, fee: Math.round(bill * (ASSUMPTIONS.paylaterLateFeePctPerDay / 100) * days) };
}

export function paylaterDueDate(from: Date | number): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + ASSUMPTIONS.paylaterDueDays);
  return d;
}

export type AllScenarios = Record<PayMethod, ScenarioResult>;

export function computeAll(total: number, s: SimSettings): AllScenarios {
  return {
    cash: cashScenario(total),
    installment: installmentFor(total, s.installment.months, s.installment.withInterest),
    paylater: paylaterFor(total),
  };
}

/** Every option side by side, for the "same items, different totals" comparison. */
export function comparison(total: number, months: Tenor) {
  return [
    { key: "cash", label: "Bayar langsung", result: cashScenario(total) },
    { key: "installment-0", label: `Cicilan ${months} bln, 0%`, result: installmentFor(total, months, false) },
    { key: "installment-i", label: `Cicilan ${months} bln, bunga simulasi`, result: installmentFor(total, months, true) },
    { key: "paylater", label: "Paylater", result: paylaterFor(total) },
  ];
}
