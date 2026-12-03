import { describe, expect, it } from "vitest";
import { products } from "@/lib/data/products";
import {
  INTEREST_RANGE,
  PAYLATER_FEE_RANGE,
  SimulationInputError,
  cashFor,
  computeAll,
  defaultSettings,
  installmentFor,
  installmentRounding,
  isInRange,
  methodLabel,
  monthlyPayments,
  paylaterDueDate,
  paylaterFor,
  paylaterRounding,
  sanitizeSettings,
  snapToRange,
  tenors,
  validateTotal,
} from "./scenarios";

/** Every value a slider can produce. */
const stepsOf = (r: { min: number; max: number; step: number }) =>
  Array.from({ length: Math.round((r.max - r.min) / r.step) + 1 }, (_, i) => r.min + i * r.step);
const rates = stepsOf(INTEREST_RANGE);
const fees = stepsOf(PAYLATER_FEE_RANGE);

/** Independent reference in BigInt: amount × pct / 100, rounded half up to whole rupiah. */
const pctOf = (amount: number, pct: number, times = 1) =>
  Number((BigInt(amount) * BigInt(Math.round(pct * 2)) * BigInt(times) * BigInt(2) + BigInt(200)) / BigInt(400));

const totals = [...new Set([0, 1_000, 1_100, 54_999, 99_000, 1_099_000, 4_999_999, 27_499_000, ...products.map((p) => p.price)])];

describe("tunai", () => {
  it("is the cart total, paid today, with nothing left to pay", () => {
    const r = cashFor(2_500_000);
    expect(r.totalRepayment).toBe(2_500_000);
    expect(r.paidToday).toBe(2_500_000);
    expect(r.extraCost).toBe(0);
  });
});

describe("cicilan (flat)", () => {
  it("matches the brief's example: Rp1.200.000, 6 bulan, 1%", () => {
    const r = installmentFor(1_200_000, 6, 1);
    expect(r.totalInterest).toBe(72_000);
    expect(r.totalRepayment).toBe(1_272_000);
    expect(r.monthly).toBe(212_000);
    expect(r.schedule.map((x) => x.payment)).toEqual(Array(6).fill(212_000));
  });

  it("handles half-percent rates exactly: Rp1.099.000, 3 bulan, 2,5%", () => {
    const r = installmentFor(1_099_000, 3, 2.5);
    expect(r.totalInterest).toBe(82_425); // 1.099.000 × 0,025 × 3
    expect(r.totalRepayment).toBe(1_181_425);
    expect(r.monthly).toBe(393_808); // 393.808,33 rounded
    expect(installmentRounding(1_099_000, 3, 2.5)).toEqual({ interest: false, monthly: true });
  });

  it("rounds half up once, at the end: Rp1.100 × 0,5% × 3 = 16,5 → Rp17", () => {
    expect(installmentFor(1_100, 3, 0.5).totalInterest).toBe(17);
    expect(installmentRounding(1_100, 3, 0.5).interest).toBe(true);
  });

  it("is correct for every tenor, every slider value 0–5% and every catalog price", () => {
    for (const total of totals) {
      for (const months of tenors) {
        for (const rate of rates) {
          const r = installmentFor(total, months, rate);
          const interest = pctOf(total, rate, months);
          expect(r.totalInterest).toBe(interest);
          expect(r.totalRepayment).toBe(total + interest);
          if (total === 0) {
            expect(r.schedule).toEqual([]);
            continue;
          }
          expect(r.monthly).toBe(Math.round((total + interest) / months));
          expect(r.schedule.reduce((a, row) => a + row.payment, 0)).toBe(total + interest);
          expect(r.schedule.reduce((a, row) => a + row.interest, 0)).toBe(interest);
          expect(r.schedule.reduce((a, row) => a + row.principal, 0)).toBe(total);
          for (const row of r.schedule) {
            expect(row.principal).toBeGreaterThanOrEqual(0);
            expect(row.interest).toBeGreaterThanOrEqual(0);
            if (row.month < months) expect(row.payment).toBe(r.monthly);
            else expect(Math.abs(row.payment - r.monthly)).toBeLessThanOrEqual(months / 2);
          }
          expect(r.schedule.at(-1)!.balance).toBe(0);
        }
      }
    }
  });

  it("a higher rate or a longer tenor never lowers the total", () => {
    for (const months of tenors) {
      const totalsByRate = rates.map((rate) => installmentFor(2_000_000, months, rate).totalRepayment);
      expect([...totalsByRate].sort((a, b) => a - b)).toEqual(totalsByRate);
    }
    const byTenor = tenors.map((m) => installmentFor(2_000_000, m, 1).totalRepayment);
    expect(byTenor).toEqual([2_060_000, 2_120_000, 2_240_000]);
  });

  it("never produces a negative payment, even for tiny bills", () => {
    for (let bill = 0; bill <= 200; bill++) {
      for (const n of tenors) {
        const { payments } = monthlyPayments(bill, n);
        expect(payments.reduce((a, b) => a + b, 0)).toBe(bill);
        expect(Math.min(...payments)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("rejects a tenor or rate outside the slider", () => {
    expect(() => installmentFor(1_000_000, 4 as never, 1)).toThrow(SimulationInputError);
    for (const bad of [5.5, -0.5, 0.25, 1.3, Number.NaN]) {
      expect(() => installmentFor(1_000_000, 3, bad)).toThrow(SimulationInputError);
    }
  });
});

describe("paylater", () => {
  it("bills the total plus the chosen fee once, nothing today", () => {
    const r = paylaterFor(1_000_000, 2);
    expect(r.paidToday).toBe(0);
    expect(r.totalFees).toBe(20_000);
    expect(r.totalRepayment).toBe(1_020_000);
    expect(r.schedule).toHaveLength(1);
    expect(paylaterFor(1_000_000, 0).totalRepayment).toBe(1_000_000);
    expect(paylaterFor(1_000_000, 10).totalRepayment).toBe(1_100_000);
  });

  it("is correct for every slider value 0–10% and every catalog price", () => {
    for (const total of totals) {
      for (const fee of fees) {
        const r = paylaterFor(total, fee);
        expect(r.totalFees).toBe(pctOf(total, fee));
        expect(r.totalRepayment).toBe(total + pctOf(total, fee));
      }
    }
    expect(paylaterFor(54_999, 0.5).totalFees).toBe(275); // 274,995 rounded
    expect(paylaterRounding(54_999, 0.5).fee).toBe(true);
    expect(paylaterRounding(1_000_000, 2.5).fee).toBe(false);
  });

  it("rejects fees outside the slider", () => {
    for (const bad of [10.5, -1, 0.1, Number.POSITIVE_INFINITY]) {
      expect(() => paylaterFor(1_000_000, bad)).toThrow(SimulationInputError);
    }
  });

  it("is due 30 days later", () => {
    const d = paylaterDueDate(new Date(2026, 10, 30));
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 30]);
    expect(() => paylaterDueDate(Number.NaN)).toThrow(SimulationInputError);
  });
});

describe("validation", () => {
  it("accepts whole non-negative totals and rejects the rest", () => {
    expect(validateTotal(0)).toBe(0);
    expect(validateTotal(1_500_000)).toBe(1_500_000);
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY, "1000", null, undefined, 1e13]) {
      expect(() => validateTotal(bad)).toThrow(SimulationInputError);
    }
  });

  it("knows which slider values are valid", () => {
    expect(rates).toHaveLength(11);
    expect(fees).toHaveLength(21);
    expect(rates.every((v) => isInRange(INTEREST_RANGE, v))).toBe(true);
    expect(fees.every((v) => isInRange(PAYLATER_FEE_RANGE, v))).toBe(true);
    expect(isInRange(INTEREST_RANGE, 5.5)).toBe(false);
    expect(isInRange(PAYLATER_FEE_RANGE, 2.25)).toBe(false);
  });

  it("starts at 1% interest and a 2% paylater fee", () => {
    expect(defaultSettings).toEqual({ installment: { months: 3, ratePct: 1 }, paylater: { feePct: 2 } });
  });

  it("repairs saved settings: clamps, snaps to 0,5%, falls back to defaults", () => {
    expect(sanitizeSettings(undefined)).toEqual(defaultSettings);
    expect(sanitizeSettings({ installment: { months: 3, withInterest: true } })).toEqual(defaultSettings);
    expect(sanitizeSettings({ installment: { months: 12, ratePct: 7 }, paylater: { feePct: 12 } })).toEqual({
      installment: { months: 12, ratePct: 5 },
      paylater: { feePct: 10 },
    });
    expect(snapToRange(INTEREST_RANGE, 1.3)).toBe(1.5);
    expect(snapToRange(INTEREST_RANGE, -2)).toBe(0);
    expect(snapToRange(INTEREST_RANGE, "2")).toBe(1);
    expect(snapToRange(PAYLATER_FEE_RANGE, 2.24)).toBe(2);
  });

  it("computes the three methods for an empty cart without errors", () => {
    const all = computeAll(0, defaultSettings);
    expect(Object.keys(all).sort()).toEqual(["cash", "installment", "paylater"]);
    expect(all.installment.monthly).toBe(0);
    expect(all.paylater.totalRepayment).toBe(0);
  });

  it("labels the chosen options with Indonesian decimals", () => {
    const s = { installment: { months: 6 as const, ratePct: 1.5 }, paylater: { feePct: 2.5 } };
    expect(methodLabel("installment", s)).toBe("Cicilan 6 bulan, bunga 1,5%/bulan");
    expect(methodLabel("paylater", s)).toBe("Paylater, biaya 2,5%");
    expect(methodLabel("cash", s)).toBe("Tunai");
  });
});
