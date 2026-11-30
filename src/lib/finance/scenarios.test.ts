import { describe, expect, it } from "vitest";
import { comparison, computeAll, installmentFor, paylaterDueDate, paylaterFor, paylaterLateExample } from "./scenarios";

describe("checkout scenarios", () => {
  it("matches the brief: Rp3.000.000 over 3 months at 0% is Rp1.000.000 a month", () => {
    const r = installmentFor(3_000_000, 3, false);
    expect(r.monthly).toBe(1_000_000);
    expect(r.totalRepayment).toBe(3_000_000);
    expect(r.totalInterest).toBe(0);
    expect(r.totalFees).toBe(0);
  });

  it("adds the hypothetical 2% flat monthly interest and 1% admin fee when chosen", () => {
    const r = installmentFor(3_000_000, 3, true);
    expect(r.totalInterest).toBe(180_000);
    expect(r.totalFees).toBe(30_000);
    expect(r.totalRepayment).toBe(3_210_000);
    expect(r.monthly).toBe(1_060_000);
  });

  it("bills paylater once, a month later, with a 3% hypothetical fee", () => {
    const r = paylaterFor(1_000_000);
    expect(r.paidToday).toBe(0);
    expect(r.schedule).toHaveLength(1);
    expect(r.totalRepayment).toBe(1_030_000);
    expect(paylaterLateExample(1_000_000).fee).toBe(Math.round(1_030_000 * 0.003 * 7));
  });

  it("sets the paylater due date 30 days ahead", () => {
    const d = paylaterDueDate(new Date(2026, 10, 30));
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 30]);
  });

  it("only offers three methods and keeps cash at face value", () => {
    const all = computeAll(2_500_000, { installment: { months: 6, withInterest: false } });
    expect(Object.keys(all).sort()).toEqual(["cash", "installment", "paylater"]);
    expect(all.cash.totalRepayment).toBe(2_500_000);
    expect(comparison(2_500_000, 6).map((c) => c.key)).toEqual(["cash", "installment-0", "installment-i", "paylater"]);
  });
});
