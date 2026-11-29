/**
 * Payment-scenario maths for the simulator. Pure functions, no UI.
 *
 * All rates here are hypothetical assumptions chosen by the visitor. None of them represent the
 * terms of any real lender, paylater provider or bank.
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
  /** Effective annual cost including fees, as a percentage. null when not meaningful. */
  effectiveAnnualPct: number | null;
}

export type Method = "cash" | "installment" | "paylater" | "loan";

const clean = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isFinite(n) ? Math.min(Math.max(n, min), max) : min;

const cleanMonths = (n: number) => Math.round(clean(n, 1, 360));

/** Splits `total` into `n` integer parts whose sum is exactly `total` (last part absorbs rounding). */
export function splitEvenly(total: number, n: number): number[] {
  const count = Math.max(1, Math.round(n));
  const base = Math.floor(total / count);
  const parts = Array.from({ length: count }, () => base);
  parts[count - 1] += Math.round(total) - base * count;
  return parts;
}

/**
 * Internal rate of return per period for a loan: `net` received today, `payments` paid at the end
 * of each period. Solved by bisection; returns null when there is no positive solution.
 */
export function irrPerPeriod(net: number, payments: number[]): number | null {
  if (net <= 0 || payments.length === 0) return null;
  const sum = payments.reduce((a, b) => a + b, 0);
  if (sum <= net) return sum === net ? 0 : null;
  const pv = (r: number) => payments.reduce((acc, p, i) => acc + p / Math.pow(1 + r, i + 1), 0);
  let lo = 0;
  let hi = 1;
  while (pv(hi) > net && hi < 1e6) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (pv(mid) > net) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const annualize = (monthlyRate: number) => (Math.pow(1 + monthlyRate, 12) - 1) * 100;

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
    effectiveAnnualPct: null,
  };
}

// ───────────────────────────────── Flat-rate installment (cicilan)

export interface InstallmentInput {
  principal: number;
  months: number;
  /** Flat interest per month, % of the original principal. */
  monthlyFlatPct: number;
  /** One-off admin fee, % of principal, billed with the first payment. */
  adminFeePct: number;
}

export function installmentScenario(input: InstallmentInput): ScenarioResult {
  const principal = Math.round(clean(input.principal));
  const months = cleanMonths(input.months);
  const rate = clean(input.monthlyFlatPct, 0, 100) / 100;
  const adminFee = Math.round(principal * (clean(input.adminFeePct, 0, 100) / 100));
  const totalInterest = Math.round(principal * rate * months);

  const principalParts = splitEvenly(principal, months);
  const interestParts = splitEvenly(totalInterest, months);
  let balance = principal;
  const schedule: ScheduleRow[] = principalParts.map((pp, idx) => {
    balance -= pp;
    const fee = idx === 0 ? adminFee : 0;
    return {
      month: idx + 1,
      principal: pp,
      interest: interestParts[idx],
      fee,
      payment: pp + interestParts[idx] + fee,
      balance: Math.max(0, balance),
    };
  });

  const totalRepayment = principal + totalInterest + adminFee;
  const irr = irrPerPeriod(
    principal,
    schedule.map((r) => r.payment),
  );
  return {
    method: "installment",
    principal,
    months,
    paidToday: 0,
    monthly: principal > 0 ? principalParts[0] + interestParts[0] : 0,
    totalInterest,
    totalFees: adminFee,
    totalRepayment,
    extraCost: totalRepayment - principal,
    schedule: principal > 0 ? schedule : [],
    effectiveAnnualPct: irr === null || principal === 0 ? null : annualize(irr),
  };
}

// ───────────────────────────────── Paylater

export interface PaylaterInput {
  principal: number;
  /** 1 = pay everything next month. */
  months: number;
  /** Flat fee per month, % of principal. */
  monthlyFeePct: number;
  /** One-off admin/processing fee, % of principal, billed with the first payment. */
  adminFeePct: number;
  /** Days late on ONE payment (the first), to show what a slip costs. 0 = always on time. */
  lateDays: number;
  /** Late fee per day, % of the late payment. */
  lateFeePctPerDay: number;
  /** Late fees are capped at this % of the late payment. */
  lateFeeCapPct: number;
}

export function paylaterScenario(input: PaylaterInput): ScenarioResult & { lateFee: number } {
  const base = installmentScenario({
    principal: input.principal,
    months: input.months,
    monthlyFlatPct: input.monthlyFeePct,
    adminFeePct: input.adminFeePct,
  });
  const lateDays = Math.round(clean(input.lateDays, 0, 3650));
  const first = base.schedule[0];
  let lateFee = 0;
  if (first && lateDays > 0) {
    const raw = first.payment * (clean(input.lateFeePctPerDay, 0, 100) / 100) * lateDays;
    const cap = first.payment * (clean(input.lateFeeCapPct, 0, 1000) / 100);
    lateFee = Math.round(Math.min(raw, cap));
  }
  const schedule = base.schedule.map((r, i) =>
    i === 0 && lateFee > 0 ? { ...r, fee: r.fee + lateFee, payment: r.payment + lateFee } : r,
  );
  const totalFees = base.totalFees + lateFee;
  const totalRepayment = base.totalRepayment + lateFee;
  const irr = irrPerPeriod(
    base.principal,
    schedule.map((r) => r.payment),
  );
  return {
    ...base,
    method: "paylater",
    schedule,
    totalFees,
    totalRepayment,
    extraCost: totalRepayment - base.principal,
    lateFee,
    effectiveAnnualPct: irr === null || base.principal === 0 ? null : annualize(irr),
  };
}

// ───────────────────────────────── Interest-bearing loan (anuitas)

export interface LoanInput {
  principal: number;
  months: number;
  /** Nominal annual interest rate, %. Interest is charged monthly on the remaining balance. */
  annualRatePct: number;
  /** Upfront provision/admin fee, % of principal, paid on day one. */
  provisionPct: number;
}

/** Standard annuity payment. Handles a 0% rate. */
export function annuityPayment(principal: number, monthlyRate: number, months: number): number {
  if (principal <= 0) return 0;
  if (monthlyRate <= 0) return principal / months;
  return (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
}

export function loanScenario(input: LoanInput): ScenarioResult {
  const principal = Math.round(clean(input.principal));
  const months = cleanMonths(input.months);
  const i = clean(input.annualRatePct, 0, 500) / 100 / 12;
  const provision = Math.round(principal * (clean(input.provisionPct, 0, 100) / 100));
  const exact = annuityPayment(principal, i, months);
  const payment = Math.round(exact);

  let balance = principal;
  let totalInterest = 0;
  const schedule: ScheduleRow[] = [];
  for (let m = 1; m <= months && principal > 0; m++) {
    const interest = Math.round(balance * i);
    let principalPart = payment - interest;
    if (m === months) principalPart = balance; // close the loan exactly
    balance = Math.max(0, balance - principalPart);
    totalInterest += interest;
    schedule.push({
      month: m,
      principal: principalPart,
      interest,
      fee: 0,
      payment: principalPart + interest,
      balance,
    });
  }

  const totalRepayment = principal + totalInterest + provision;
  // The borrower receives principal but pays the provision today, so the net cash received is lower.
  const irr = irrPerPeriod(
    principal - provision,
    schedule.map((r) => r.payment),
  );
  return {
    method: "loan",
    principal,
    months,
    paidToday: provision,
    monthly: principal > 0 ? payment : 0,
    totalInterest,
    totalFees: provision,
    totalRepayment,
    extraCost: totalRepayment - principal,
    schedule,
    effectiveAnnualPct: irr === null || principal === 0 ? null : annualize(irr),
  };
}

// ───────────────────────────────── Budget impact

export interface TimelinePoint {
  month: number;
  existing: number;
  newDebt: number;
  free: number;
}

/**
 * Month-by-month view of income vs obligations. Month 0 is the purchase month.
 * `free` can go negative: that is the point of the exercise.
 */
export function budgetTimeline(
  income: number,
  existingMonthly: number,
  result: ScenarioResult,
  horizon?: number,
): TimelinePoint[] {
  const inc = clean(income);
  const existing = clean(existingMonthly);
  const lastMonth = result.schedule.reduce((m, r) => Math.max(m, r.month), 0);
  const length = Math.max(horizon ?? 0, lastMonth + 1, 6);
  return Array.from({ length }, (_, month) => {
    const due = result.schedule.filter((r) => r.month === month).reduce((a, r) => a + r.payment, 0);
    return { month, existing, newDebt: due, free: inc - existing - due };
  });
}

// ───────────────────────────────── What if you saved it instead

/** Future value of saving `monthly` for `months`, deposited at month end, at a nominal annual rate. */
export function futureValueOfSavings(monthly: number, months: number, annualRatePct: number): number {
  const m = clean(monthly);
  const n = Math.round(clean(months, 0, 1200));
  const i = clean(annualRatePct, 0, 100) / 100 / 12;
  if (n === 0) return 0;
  if (i === 0) return m * n;
  return m * ((Math.pow(1 + i, n) - 1) / i);
}

export function futureValueLumpSum(amount: number, months: number, annualRatePct: number): number {
  const a = clean(amount);
  const n = Math.round(clean(months, 0, 1200));
  const i = clean(annualRatePct, 0, 100) / 100 / 12;
  return a * Math.pow(1 + i, n);
}

/** Months needed to save `target` by setting aside `monthly` (no interest). Infinity if monthly ≤ 0. */
export function monthsToSave(target: number, monthly: number): number {
  if (target <= 0) return 0;
  if (monthly <= 0) return Infinity;
  return Math.ceil(target / monthly);
}

/** Simple daily-rate cost, used to explain pinjol pricing (interest = principal × rate × days). */
export function dailyRateCost(principal: number, dailyPct: number, days: number): number {
  return Math.round(clean(principal) * (clean(dailyPct, 0, 100) / 100) * Math.round(clean(days, 0, 3650)));
}

/** Converts a flat monthly rate into its effective annual equivalent for a given tenor. */
export function flatToEffectiveAnnual(monthlyFlatPct: number, months: number): number | null {
  const r = installmentScenario({ principal: 1_000_000, months, monthlyFlatPct, adminFeePct: 0 });
  return r.effectiveAnnualPct;
}
