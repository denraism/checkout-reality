import {
  cashScenario,
  installmentScenario,
  loanScenario,
  paylaterScenario,
  type Method,
  type ScenarioResult,
} from "./calc";

export interface SimSettings {
  installment: { months: number; monthlyFlatPct: number; adminFeePct: number };
  paylater: {
    months: number;
    monthlyFeePct: number;
    adminFeePct: number;
    lateDays: number;
    lateFeePctPerDay: number;
    lateFeeCapPct: number;
  };
  loan: { months: number; annualRatePct: number; provisionPct: number };
}

/** Hypothetical defaults. Deliberately round numbers so nobody mistakes them for a real offer. */
export const defaultSettings: SimSettings = {
  installment: { months: 12, monthlyFlatPct: 2, adminFeePct: 1 },
  paylater: { months: 3, monthlyFeePct: 3, adminFeePct: 1, lateDays: 0, lateFeePctPerDay: 0.3, lateFeeCapPct: 100 },
  loan: { months: 12, annualRatePct: 24, provisionPct: 3 },
};

export const methodMeta: Record<Method, { label: string; short: string; line: string }> = {
  cash: {
    label: "Bayar tunai",
    short: "Tunai",
    line: "Sakitnya sekali, di depan. Setelah itu tenang.",
  },
  installment: {
    label: "Cicilan",
    short: "Cicilan",
    line: "Sakitnya dibagi rata. Tapi tetap sakit, tiap bulan.",
  },
  paylater: {
    label: "Paylater",
    short: "Paylater",
    line: "Hari ini nol rupiah. Bulan depan, kamu yang lain yang bayar.",
  },
  loan: {
    label: "Pinjaman berbunga",
    short: "Pinjaman",
    line: "Uangnya cair cepat. Bunganya jalan lebih cepat.",
  },
};

export type AllScenarios = Record<Method, ScenarioResult>;

export function computeAll(total: number, s: SimSettings): AllScenarios {
  return {
    cash: cashScenario(total),
    installment: installmentScenario({ principal: total, ...s.installment }),
    paylater: paylaterScenario({ principal: total, ...s.paylater }),
    loan: loanScenario({ principal: total, ...s.loan }),
  };
}

export const methods: Method[] = ["cash", "installment", "paylater", "loan"];
