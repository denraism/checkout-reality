import { describe, expect, it } from "vitest";
import { cashScenario, splitEvenly } from "./calc";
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
