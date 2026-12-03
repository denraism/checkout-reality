import { describe, expect, it } from "vitest";
import {
  SimulationInputError,
  cashFor,
  computeAll,
  defaultSettings,
  installmentFor,
  interestRates,
  methodLabel,
  monthlyPayments,
  paylaterDueDate,
  paylaterFees,
  paylaterFor,
  sanitizeSettings,
  tenors,
  validateTotal,
} from "./scenarios";

describe("bayar langsung", () => {
  it("is the cart total, paid today, with nothing left to pay", () => {
    const r = cashFor(2_500_000);
    expect(r.totalRepayment).toBe(2_500_000);
    expect(r.paidToday).toBe(2_500_000);
    expect(r.extraCost).toBe(0);
  });
});

describe("cicilan (flat formula from the brief)", () => {
  it("Rp3.000.000, 3 bulan, 0%: Rp1.000.000 per bulan, no interest", () => {
    const r = installmentFor(3_000_000, 3, 0);
    expect(r.totalInterest).toBe(0);
    expect(r.monthly).toBe(1_000_000);
    expect(r.totalRepayment).toBe(3_000_000);
  });

  it("Rp3.000.000, 3 bulan, 2%: bunga Rp180.000, cicilan Rp1.060.000, total Rp3.180.000", () => {
    const r = installmentFor(3_000_000, 3, 2);
    expect(r.totalInterest).toBe(3_000_000 * 0.02 * 3);
    expect(r.monthly).toBe((3_000_000 + 180_000) / 3);
    expect(r.totalRepayment).toBe(3_180_000);
    expect(r.totalFees).toBe(0);
  });

  it("Rp1.200.000, 12 bulan, 1%: bunga Rp144.000, cicilan Rp112.000", () => {
    const r = installmentFor(1_200_000, 12, 1);
    expect(r.totalInterest).toBe(144_000);
    expect(r.monthly).toBe(112_000);
    expect(r.schedule).toHaveLength(12);
  });

  it("for every tenor and rate: the schedule adds up exactly and matches the formula", () => {
    for (const total of [1_000, 99_000, 1_099_000, 4_999_999, 27_499_000]) {
      for (const months of tenors) {
        for (const rate of interestRates) {
          const r = installmentFor(total, months, rate);
          const interest = Math.round((total * rate * months) / 100);
          expect(r.totalInterest).toBe(interest);
          expect(r.totalRepayment).toBe(total + interest);
          expect(r.monthly).toBe(Math.round((total + interest) / months));
          expect(r.schedule.reduce((a, row) => a + row.payment, 0)).toBe(total + interest);
          expect(r.schedule.reduce((a, row) => a + row.interest, 0)).toBe(interest);
          expect(r.schedule.reduce((a, row) => a + row.principal, 0)).toBe(total);
          for (const row of r.schedule) {
            expect(row.principal).toBeGreaterThanOrEqual(0);
            expect(row.interest).toBeGreaterThanOrEqual(0);
            // Every month pays exactly the advertised amount; only the last absorbs rounding (a few rupiah).
            if (row.month < months) expect(row.payment).toBe(r.monthly);
            else expect(Math.abs(row.payment - r.monthly)).toBeLessThanOrEqual(months / 2);
          }
          expect(r.schedule.at(-1)!.balance).toBe(0);
        }
      }
    }
  });

  it("Rp4.000.000 over 6 months: five payments of Rp666.667, last Rp666.665", () => {
    const r = installmentFor(4_000_000, 6, 0);
    expect(r.monthly).toBe(666_667);
    expect(r.schedule.map((x) => x.payment)).toEqual([666_667, 666_667, 666_667, 666_667, 666_667, 666_665]);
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

  it("rejects a tenor or rate outside the options", () => {
    expect(() => installmentFor(1_000_000, 4 as never, 0)).toThrow(SimulationInputError);
    expect(() => installmentFor(1_000_000, 3, 3 as never)).toThrow(SimulationInputError);
  });
});

describe("paylater", () => {
  it("bills the total plus the chosen fee once, nothing today", () => {
    const r = paylaterFor(1_000_000, 3);
    expect(r.paidToday).toBe(0);
    expect(r.totalFees).toBe(30_000);
    expect(r.totalRepayment).toBe(1_030_000);
    expect(r.schedule).toHaveLength(1);
    expect(paylaterFor(1_000_000, 0).totalRepayment).toBe(1_000_000);
    expect(paylaterFor(1_000_000, 5).totalRepayment).toBe(1_050_000);
  });

  it("only accepts the listed fee options", () => {
    expect(paylaterFees).toEqual([0, 3, 5]);
    expect(() => paylaterFor(1_000_000, 4 as never)).toThrow(SimulationInputError);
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

  it("repairs saved settings field by field", () => {
    expect(sanitizeSettings(undefined)).toEqual(defaultSettings);
    expect(sanitizeSettings({ installment: { months: 3, withInterest: true } })).toEqual(defaultSettings);
    expect(sanitizeSettings({ installment: { months: 12, ratePct: 7 }, paylater: { feePct: 5 } })).toEqual({
      installment: { months: 12, ratePct: 0 },
      paylater: { feePct: 5 },
    });
  });

  it("computes the three methods for an empty cart without errors", () => {
    const all = computeAll(0, defaultSettings);
    expect(Object.keys(all).sort()).toEqual(["cash", "installment", "paylater"]);
    expect(all.installment.monthly).toBe(0);
    expect(all.paylater.totalRepayment).toBe(0);
  });

  it("labels the chosen options", () => {
    const s = { installment: { months: 6, ratePct: 1 }, paylater: { feePct: 5 } } as const;
    expect(methodLabel("installment", s)).toBe("Cicilan 6 bulan, bunga 1%");
    expect(methodLabel("paylater", s)).toBe("Paylater, biaya 5%");
    expect(methodLabel("cash", s)).toBe("Bayar langsung");
  });
});
