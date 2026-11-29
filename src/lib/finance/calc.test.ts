import { describe, expect, it } from "vitest";
import {
  annuityPayment,
  budgetTimeline,
  cashScenario,
  dailyRateCost,
  flatToEffectiveAnnual,
  futureValueOfSavings,
  installmentScenario,
  irrPerPeriod,
  loanScenario,
  monthsToSave,
  paylaterScenario,
  splitEvenly,
} from "./calc";
import { formatIDR, formatIDRCompact, parseIDR } from "./format";

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe("splitEvenly", () => {
  it("keeps the exact total", () => {
    const parts = splitEvenly(1_000_000, 3);
    expect(sum(parts)).toBe(1_000_000);
    expect(parts).toEqual([333_333, 333_333, 333_334]);
  });
});

describe("cash", () => {
  it("is paid in full today with no extra cost", () => {
    const r = cashScenario(5_000_000);
    expect(r.paidToday).toBe(5_000_000);
    expect(r.extraCost).toBe(0);
  });
  it("handles an empty cart", () => {
    expect(cashScenario(0).schedule).toEqual([]);
  });
});

describe("flat installment", () => {
  it("charges flat interest on the original principal", () => {
    const r = installmentScenario({ principal: 6_000_000, months: 6, monthlyFlatPct: 2, adminFeePct: 0 });
    expect(r.monthly).toBe(1_120_000);
    expect(r.totalInterest).toBe(720_000);
    expect(r.totalRepayment).toBe(6_720_000);
    expect(sum(r.schedule.map((x) => x.payment))).toBe(r.totalRepayment);
    expect(r.schedule.at(-1)?.balance).toBe(0);
  });

  it("bills the admin fee once, with the first payment", () => {
    const r = installmentScenario({ principal: 10_000_000, months: 10, monthlyFlatPct: 0, adminFeePct: 1 });
    expect(r.schedule[0].fee).toBe(100_000);
    expect(r.schedule[1].fee).toBe(0);
    expect(r.totalRepayment).toBe(10_100_000);
  });

  it("treats a true 0% plan as costless", () => {
    const r = installmentScenario({ principal: 3_000_000, months: 3, monthlyFlatPct: 0, adminFeePct: 0 });
    expect(r.extraCost).toBe(0);
    expect(r.effectiveAnnualPct).toBeCloseTo(0, 6);
  });

  it("clamps nonsense input", () => {
    const r = installmentScenario({ principal: -5, months: 0, monthlyFlatPct: Number.NaN, adminFeePct: -1 });
    expect(r.principal).toBe(0);
    expect(r.months).toBe(1);
    expect(r.totalRepayment).toBe(0);
  });

  it("shows that 1% flat per month is roughly 1.79% effective per month over 12 months", () => {
    const r = installmentScenario({ principal: 12_000_000, months: 12, monthlyFlatPct: 1, adminFeePct: 0 });
    const monthly = Math.pow(1 + (r.effectiveAnnualPct ?? 0) / 100, 1 / 12) - 1;
    expect(monthly).toBeCloseTo(0.01788, 4);
  });
});

describe("annuity loan", () => {
  it("matches the textbook payment (12 jt, 12 months, 12% p.a.)", () => {
    expect(annuityPayment(12_000_000, 0.01, 12)).toBeCloseTo(1_066_185.46, 1);
    const r = loanScenario({ principal: 12_000_000, months: 12, annualRatePct: 12, provisionPct: 0 });
    expect(r.monthly).toBe(1_066_185);
    expect(r.schedule.at(-1)?.balance).toBe(0);
    expect(sum(r.schedule.map((x) => x.principal))).toBe(12_000_000);
    expect(r.totalInterest).toBeGreaterThan(794_000);
    expect(r.totalInterest).toBeLessThan(795_000);
  });

  it("handles a 0% rate without dividing by zero", () => {
    const r = loanScenario({ principal: 1_200_000, months: 12, annualRatePct: 0, provisionPct: 0 });
    expect(r.monthly).toBe(100_000);
    expect(r.totalInterest).toBe(0);
  });

  it("includes the provision fee in the effective cost", () => {
    const noFee = loanScenario({ principal: 10_000_000, months: 12, annualRatePct: 24, provisionPct: 0 });
    const withFee = loanScenario({ principal: 10_000_000, months: 12, annualRatePct: 24, provisionPct: 3 });
    expect(withFee.paidToday).toBe(300_000);
    expect(withFee.totalRepayment - noFee.totalRepayment).toBe(300_000);
    expect(withFee.effectiveAnnualPct!).toBeGreaterThan(noFee.effectiveAnnualPct!);
    // 24% nominal compounds to ~26.8% effective
    expect(noFee.effectiveAnnualPct!).toBeCloseTo(26.82, 1);
  });
});

describe("paylater", () => {
  it("defers everything to next month when tenor is 1", () => {
    const r = paylaterScenario({
      principal: 2_000_000,
      months: 1,
      monthlyFeePct: 3,
      adminFeePct: 0,
      lateDays: 0,
      lateFeePctPerDay: 0.3,
      lateFeeCapPct: 100,
    });
    expect(r.paidToday).toBe(0);
    expect(r.schedule).toHaveLength(1);
    expect(r.schedule[0].month).toBe(1);
    expect(r.totalRepayment).toBe(2_060_000);
  });

  it("adds a capped late fee to the first payment", () => {
    const base = {
      principal: 1_000_000,
      months: 1,
      monthlyFeePct: 0,
      adminFeePct: 0,
      lateFeePctPerDay: 1,
      lateFeeCapPct: 10,
    };
    expect(paylaterScenario({ ...base, lateDays: 5 }).lateFee).toBe(50_000);
    expect(paylaterScenario({ ...base, lateDays: 60 }).lateFee).toBe(100_000);
  });
});

describe("irr", () => {
  it("returns 0 when payments equal the amount received", () => {
    expect(irrPerPeriod(300, [100, 100, 100])).toBe(0);
  });
  it("returns null when you get back less than you borrowed", () => {
    expect(irrPerPeriod(300, [100, 100])).toBeNull();
  });
});

describe("timeline and savings", () => {
  it("puts paylater payments after the purchase month", () => {
    const r = installmentScenario({ principal: 3_000_000, months: 3, monthlyFlatPct: 0, adminFeePct: 0 });
    const t = budgetTimeline(5_000_000, 1_000_000, r);
    expect(t[0].newDebt).toBe(0);
    expect(t[1].newDebt).toBe(1_000_000);
    expect(t[1].free).toBe(3_000_000);
    expect(t.length).toBeGreaterThanOrEqual(6);
  });

  it("computes the future value of monthly savings", () => {
    expect(futureValueOfSavings(1_000_000, 12, 0)).toBe(12_000_000);
    expect(futureValueOfSavings(1_000_000, 12, 6)).toBeCloseTo(12_335_562, -1);
  });

  it("counts months to reach a target", () => {
    expect(monthsToSave(10_000_000, 1_500_000)).toBe(7);
    expect(monthsToSave(10, 0)).toBe(Infinity);
  });

  it("prices a daily-rate loan", () => {
    expect(dailyRateCost(1_000_000, 0.1, 30)).toBe(30_000);
  });

  it("explains flat rates as effective annual rates", () => {
    expect(flatToEffectiveAnnual(2, 12)!).toBeGreaterThan(40);
  });
});

describe("format", () => {
  it("formats rupiah the Indonesian way", () => {
    expect(formatIDR(1_234_500)).toBe("Rp1.234.500");
    expect(formatIDR(-5000)).toBe("−Rp5.000");
    expect(formatIDRCompact(12_500_000)).toBe("Rp12,5 jt");
  });
  it("parses common input styles", () => {
    expect(parseIDR("Rp 1.500.000")).toBe(1_500_000);
    expect(parseIDR("2,5jt")).toBe(2_500_000);
    expect(parseIDR("750rb")).toBe(750_000);
    expect(parseIDR("")).toBe(0);
  });
});
