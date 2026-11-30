"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Check, ChevronLeft, Info } from "lucide-react";
import { useCart, useHydrated, useSim } from "@/lib/store";
import { BudgetBanner, OpenBudgetButton } from "./budget";
import { statementLines, toBasket } from "@/lib/copy";
import {
  ASSUMPTIONS,
  comparison,
  computeAll,
  installmentFor,
  methodMeta,
  paylaterDueDate,
  paylaterLateExample,
  tenors,
  type PayMethod,
  type SimSettings,
} from "@/lib/finance/scenarios";
import type { ScenarioResult } from "@/lib/finance/calc";
import { formatDate, formatIDR, formatIDRCompact, formatPct, monthLabel } from "@/lib/finance/format";
import { Button, ButtonLink, Container, CountUp, Segmented, cx } from "./ui";
import { Struk, StrukRow } from "./struk";
import { EmptyBag } from "./illustrations";

const stepNames = ["Cara bayar", "Tagihan"];

const OVER_BUDGET = "Belanja kamu melewati budget simulasi. Coba evaluasi kembali keranjangmu.";

/** Paying directly needs enough virtual money. Installment and paylater move the cost to later months. */
function blockedReason(m: PayMethod, r: ScenarioResult, balance: number): string {
  if (m === "cash" && balance < r.principal) return OVER_BUDGET;
  return "";
}

export function Checkout() {
  const ready = useHydrated();
  if (!ready) {
    return (
      <Container className="py-16">
        <h1 className="display-lg">Checkout</h1>
        <p className="mt-3 text-muted">Menyiapkan kasir…</p>
      </Container>
    );
  }
  return <CheckoutFlow />;
}

/** Mounted only after saved state is loaded, so the virtual balance is the real saved one. */
function CheckoutFlow() {
  const lines = useCart((s) => s.lines);
  const clearCart = useCart((s) => s.clear);
  const { settings, method, setSettings, setMethod, commit, wallet } = useSim();
  const balance = wallet.balance;
  const router = useRouter();
  const [step, setStep] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const basket = useMemo(() => toBasket(lines), [lines]);
  const all = useMemo(() => computeAll(basket.total, settings), [basket.total, settings]);

  if (basket.count === 0) {
    return (
      <Container className="py-16 md:py-24">
        <EmptyBag className="mb-8 h-auto w-32" />
        <h1 className="display-lg max-w-3xl">Belum ada yang bisa di-checkout.</h1>
        <p className="mt-4 max-w-lg text-[1.05rem] text-muted">Keranjangmu kosong. Simulasinya butuh barang dulu.</p>
        <ButtonLink href="/marketplace" className="mt-8" size="lg">
          Pilih barang dulu
        </ButtonLink>
      </Container>
    );
  }

  const result = all[method];
  const blocked = blockedReason(method, result, balance);
  const canNext = !blocked;

  const confirm = () => {
    if (blocked) return;
    const firstAdd = Math.min(...lines.map((l) => l.addedAt ?? Date.now()));
    const futurePayments = result.schedule.filter((r) => r.month >= 1).reduce((a, r) => a + r.payment, 0);
    commit(
      {
        at: Date.now(),
        lines,
        total: basket.total,
        method,
        settings,
        budgetBefore: balance,
        balanceAfter: Math.max(0, balance - result.paidToday),
        browseMs: Math.max(0, Date.now() - firstAdd),
      },
      result.paidToday,
      futurePayments,
    );
    clearCart();
    // Routes keep their client state between visits, so start the next checkout at step one.
    setStep(0);
    router.push("/laporan");
  };

  return (
    <Container className="pt-10 md:pt-14">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[13px] text-muted">
            Checkout simulasi · <span className="num">{basket.count}</span> barang ·{" "}
            <span className="num text-ink">{formatIDR(basket.total)}</span> · budget virtual{" "}
            <span className="num text-orange-deep">{formatIDR(balance)}</span>
          </p>
          <h1 className="display-lg mt-2">{stepNames[step]}</h1>
        </div>
        <ol className="flex gap-2" aria-label="Langkah checkout">
          {stepNames.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                disabled={i > step && !canNext}
                onClick={() => {
                  if (i > step && !canNext) return;
                  setStep(i);
                }}
                aria-current={i === step ? "step" : undefined}
                className={cx(
                  "flex h-9 items-center gap-2 rounded-full border px-3 text-[12.5px] font-semibold transition-colors disabled:opacity-40",
                  i === step ? "border-ink bg-ink text-white" : i < step ? "border-line-strong bg-surface" : "border-line bg-transparent text-muted",
                )}
              >
                <span className="num">{i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
                <span className="hidden sm:inline">{s}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10"
        >
          {step === 0 ? (
            <MethodStep
              total={basket.total}
              balance={balance}
              all={all}
              settings={settings}
              setSettings={setSettings}
              method={method}
              setMethod={setMethod}
              blocked={blocked}
              onNext={() => canNext && setStep(1)}
            />
          ) : (
            <Statement
              basketItems={basket.items}
              total={basket.total}
              balance={balance}
              result={result}
              method={method}
              withInterest={settings.installment.withInterest}
              onBack={() => setStep(0)}
              onConfirm={confirm}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </Container>
  );
}

// ───────────────────────────── Step 1: method

function MethodStep({
  total,
  balance,
  all,
  settings,
  setSettings,
  method,
  setMethod,
  blocked,
  onNext,
}: {
  total: number;
  balance: number;
  all: Record<PayMethod, ScenarioResult>;
  settings: SimSettings;
  setSettings: (s: SimSettings) => void;
  method: PayMethod;
  setMethod: (m: PayMethod) => void;
  blocked: string;
  onNext: () => void;
}) {
  const { months, withInterest } = settings.installment;
  const setInstallment = (patch: Partial<SimSettings["installment"]>) =>
    setSettings({ ...settings, installment: { ...settings.installment, ...patch } });
  const rows = comparison(total, months);
  const selectedKey = method === "installment" ? (withInterest ? "installment-i" : "installment-0") : method;
  const chartData = rows.map((r) => ({ name: r.label, key: r.key, pokok: r.result.principal, tambahan: r.result.extraCost }));
  const zero = installmentFor(total, months, false);
  const withI = installmentFor(total, months, true);
  const [now] = useState(() => Date.now());
  const due = paylaterDueDate(now);
  const late = paylaterLateExample(total);

  return (
    <div>
      <BudgetBanner className="mb-8" />
      <div className="flex items-start gap-3 rounded-[var(--radius-panel)] bg-orange-soft px-4 py-3 text-[13.5px] text-ink/85">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-deep" />
        <p>Semua pembayaran di sini virtual. Bunga dan biaya adalah asumsi simulasi, bukan tarif bank, paylater, atau pinjol mana pun.</p>
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-3" role="radiogroup" aria-label="Metode pembayaran">
        {/* A. Bayar langsung */}
        <MethodCard m="cash" method={method} setMethod={setMethod} blocked={blocked && method === "cash" ? blocked : balance < total ? OVER_BUDGET : ""}>
          <dl className="space-y-2 text-[13px]">
            <Row label="Total harga produk" value={formatIDR(total)} strong />
            <Row label="Budget simulasi" value={formatIDR(balance)} />
            <Row label="Sisa budget setelah pembelian" value={formatIDR(balance - total)} tone={balance - total < 0 ? "danger" : "success"} />
          </dl>
        </MethodCard>

        {/* B. Cicilan simulasi */}
        <MethodCard m="installment" method={method} setMethod={setMethod}>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] text-muted">Tenor</span>
              <Segmented
                label="Tenor cicilan"
                value={months}
                onChange={(v) => {
                  setInstallment({ months: v });
                  setMethod("installment");
                }}
                options={tenors.map((t) => ({ value: t, label: `${t} bln` }))}
              />
            </div>
            <div className="grid gap-2" role="radiogroup" aria-label="Skenario cicilan">
              {[
                { on: false, label: "Tanpa bunga", r: zero },
                { on: true, label: "Bunga simulasi", r: withI },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  role="radio"
                  aria-checked={withInterest === o.on}
                  onClick={() => {
                    setInstallment({ withInterest: o.on });
                    setMethod("installment");
                  }}
                  className={cx(
                    "rounded-[var(--radius-control)] border p-2.5 text-left transition-colors",
                    withInterest === o.on ? "border-ink bg-bg" : "border-line hover:border-line-strong",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[12.5px] font-semibold">{o.label}</span>
                    <span className="num text-[13px]">
                      {formatIDR(o.r.monthly)}
                      <span className="text-muted">/bln</span>
                    </span>
                  </span>
                  <span className="num mt-0.5 block text-right text-[11.5px] text-muted">total {formatIDR(o.r.totalRepayment)}</span>
                </button>
              ))}
            </div>
            <dl className="space-y-2 text-[13px]">
              <Row label="Harga awal" value={formatIDR(total)} />
              <Row label="Bunga" value={formatIDR(all.installment.totalInterest)} tone={all.installment.totalInterest ? "danger" : undefined} />
              <Row label="Biaya tambahan" value={formatIDR(all.installment.totalFees)} tone={all.installment.totalFees ? "danger" : undefined} />
              <Row label="Total pembayaran" value={formatIDR(all.installment.totalRepayment)} strong />
              <Row label="Pembayaran per bulan" value={`${formatIDR(all.installment.monthly)} × ${months}`} />
            </dl>
            <p className="text-[12px] text-muted">
              {withInterest
                ? `Asumsi: bunga flat ${ASSUMPTIONS.installmentFlatPctPerMonth}% per bulan dari harga awal, plus biaya admin ${ASSUMPTIONS.installmentAdminPct}% sekali di bulan pertama.`
                : "Tanpa bunga dan tanpa biaya: total sama dengan harga awal, hanya dibagi per bulan."}
            </p>
          </div>
        </MethodCard>

        {/* C. Paylater simulasi */}
        <MethodCard m="paylater" method={method} setMethod={setMethod}>
          <dl className="space-y-2 text-[13px]">
            <Row label="Total tagihan" value={formatIDR(total)} />
            <Row label="Jatuh tempo simulasi" value={formatDate(due.toISOString())} />
            <Row label={`Biaya layanan simulasi (${ASSUMPTIONS.paylaterFeePct}%)`} value={formatIDR(all.paylater.totalFees + all.paylater.totalInterest)} tone="danger" />
            <Row label="Total yang harus dibayar" value={formatIDR(all.paylater.totalRepayment)} strong />
            <Row label={`Kalau telat ${late.days} hari`} value={`+${formatIDR(late.fee)}`} tone="danger" />
          </dl>
          <p className="mt-3 text-[13px] font-semibold">Bayar nanti bukan berarti gratis. Kamu hanya menunda kewajiban pembayaran.</p>
          <p className="mt-1 text-[12px] text-muted">
            Asumsi: biaya {ASSUMPTIONS.paylaterFeePct}% dan denda {formatPct(ASSUMPTIONS.paylaterLateFeePctPerDay, 1)} per hari, hipotetis.
          </p>
        </MethodCard>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="display-sm">Barangnya sama. Totalnya berbeda.</h2>
          <p className="mt-2 text-[14px] text-muted">Abu-abu: harga barang. Oranye: bunga dan biaya tambahan.</p>
          <div className="mt-6 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={12}>
                <CartesianGrid horizontal={false} stroke="#EAE7E1" />
                <XAxis
                  type="number"
                  tickCount={4}
                  minTickGap={28}
                  interval="preserveStartEnd"
                  tickFormatter={(v) => formatIDRCompact(v)}
                  tick={{ fontSize: 11, fill: "#77736E", fontFamily: "var(--font-mono)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis type="category" dataKey="name" width={128} tick={{ fontSize: 11.5, fill: "#242424" }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "rgba(36,36,36,0.04)" }}
                  formatter={(v, n) => [formatIDR(Number(v)), n === "pokok" ? "Harga barang" : "Bunga & biaya"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #EAE7E1", fontSize: 12 }}
                />
                <Bar dataKey="pokok" stackId="a" isAnimationActive={false}>
                  {chartData.map((d) => (
                    <Cell key={d.key} fill={d.key === selectedKey ? "#242424" : "#D9D5CD"} />
                  ))}
                </Bar>
                <Bar dataKey="tambahan" stackId="a" fill="#F47745" radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="rounded-[var(--radius-panel)] border border-line bg-surface p-6">
            <p className="text-[13px] text-muted">Pilihanmu</p>
            <p className="font-display mt-1 text-2xl font-bold tracking-[-0.02em]">{methodMeta[method].label}</p>
            <p className="mt-4 text-[13px] text-muted">Total yang akan kamu bayar</p>
            <CountUp value={all[method].totalRepayment} className="block text-[1.9rem] font-medium tracking-[-0.03em]" duration={0.6} />
            {all[method].extraCost > 0 ? (
              <p className="num mt-1 text-[13px] text-danger">+{formatIDR(all[method].extraCost)} dari harga barang</p>
            ) : (
              <p className="mt-1 text-[13px] text-success">Tanpa biaya tambahan</p>
            )}
            {blocked ? (
              <div className="mt-5 rounded-[var(--radius-control)] bg-danger-soft px-3.5 py-3 text-[13px] text-[#9b3a31]" role="status">
                <p className="font-semibold">{blocked}</p>
                <p className="mt-1">Kurangi barang atau atur budget. Cicilan dan paylater tetap bisa disimulasikan, tapi tagihannya ikut ke bulan berikutnya.</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <OpenBudgetButton className="h-9 px-3 text-[13px]">Atur Budget</OpenBudgetButton>
                  <ButtonLink href="/keranjang" variant="ghost" size="sm">
                    Ubah keranjang
                  </ButtonLink>
                </div>
              </div>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={onNext} disabled={Boolean(blocked)}>
                Lihat tagihannya
              </Button>
              <ButtonLink href="/keranjang" size="lg" variant="ghost">
                <ChevronLeft className="h-4 w-4" /> Keranjang
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MethodCard({
  m,
  method,
  setMethod,
  blocked,
  children,
}: {
  m: PayMethod;
  method: PayMethod;
  setMethod: (m: PayMethod) => void;
  blocked?: string;
  children: React.ReactNode;
}) {
  const selected = method === m;
  return (
    <div
      className={cx(
        "flex flex-col rounded-[var(--radius-panel)] border bg-surface p-5 transition-[border-color,box-shadow]",
        selected ? (blocked ? "border-danger shadow-[0_0_0_1px_var(--color-danger)]" : "border-ink shadow-[0_0_0_1px_var(--color-ink)]") : "border-line",
      )}
    >
      <button type="button" role="radio" aria-checked={selected} onClick={() => setMethod(m)} className="flex items-start justify-between gap-3 text-left">
        <span>
          <span className="font-display block text-lg font-bold tracking-[-0.02em]">{methodMeta[m].label}</span>
          <span className="mt-0.5 block text-[12.5px] text-muted">{methodMeta[m].line}</span>
        </span>
        <span
          className={cx("mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border", selected ? "border-ink bg-ink text-white" : "border-line-strong")}
          aria-hidden
        >
          {selected ? <Check className="h-3 w-3" /> : null}
        </span>
      </button>
      <div className="mt-5 border-t border-line pt-4">{children}</div>
      {blocked ? <p className="mt-4 text-[12.5px] font-semibold text-danger">{blocked}</p> : null}
    </div>
  );
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "danger" | "success" }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cx("num text-right", strong && "font-semibold text-ink", tone === "danger" && "text-danger", tone === "success" && "text-success")}>
        {value}
      </dd>
    </div>
  );
}

// ───────────────────────────── Step 2: statement (bill generator)

function Statement({
  basketItems,
  total,
  balance,
  result,
  method,
  withInterest,
  onBack,
  onConfirm,
}: {
  basketItems: ReturnType<typeof toBasket>["items"];
  total: number;
  balance: number;
  result: ScenarioResult;
  method: PayMethod;
  withInterest: boolean;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const now = new Date();
  const futurePayments = result.schedule.filter((r) => r.month >= 1).reduce((a, r) => a + r.payment, 0);
  const line = statementLines[(basketItems.length + result.months) % statementLines.length];
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? result.schedule : result.schedule.slice(0, 6);
  const due = paylaterDueDate(now);
  const label = (m: number) => (m === 0 ? "Hari ini" : method === "paylater" ? formatDate(due.toISOString()) : monthLabel(now, m));
  const extraLabel = method === "paylater" ? "Biaya layanan" : "Bunga";

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="font-display text-[1.6rem] font-bold leading-tight tracking-[-0.03em]">
          {method === "cash"
            ? "Lunas di depan. Tidak ada tagihan yang menunggumu."
            : method === "paylater"
              ? "Bayar nanti bukan berarti gratis. Kamu hanya menunda kewajiban pembayaran."
              : line}
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line bg-line sm:grid-cols-4">
          {[
            ["Total belanja", formatIDR(total)],
            [extraLabel, formatIDR(result.totalInterest)],
            ["Biaya admin & lain", formatIDR(result.totalFees)],
            ["Total pembayaran", formatIDR(result.totalRepayment)],
          ].map(([k, v], i) => (
            <div key={k} className="bg-surface p-4">
              <dt className="text-[12px] text-muted">{k}</dt>
              <dd className={cx("num mt-1 text-[15px] font-medium", i === 3 && result.extraCost > 0 && "text-danger")}>{v}</dd>
            </div>
          ))}
        </dl>

        {result.schedule.length ? (
          <div className="mt-10">
            <h2 className="display-sm">Jadwal pembayaran</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="num w-full min-w-[560px] text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-[11.5px] text-muted">
                    <th className="py-2 pr-3 font-medium">{method === "paylater" ? "Jatuh tempo" : "Bulan"}</th>
                    <th className="py-2 pr-3 text-right font-medium">Pokok</th>
                    <th className="py-2 pr-3 text-right font-medium">{extraLabel}</th>
                    <th className="py-2 pr-3 text-right font-medium">Biaya</th>
                    <th className="py-2 pr-3 text-right font-medium">Bayar</th>
                    <th className="py-2 text-right font-medium">Sisa utang</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.month} className="border-b border-line/70">
                      <td className="py-2 pr-3">{label(r.month)}</td>
                      <td className="py-2 pr-3 text-right">{formatIDR(r.principal)}</td>
                      <td className="py-2 pr-3 text-right">{formatIDR(r.interest)}</td>
                      <td className="py-2 pr-3 text-right">{formatIDR(r.fee)}</td>
                      <td className="py-2 pr-3 text-right font-semibold">{formatIDR(r.payment)}</td>
                      <td className="py-2 text-right text-muted">{formatIDR(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.schedule.length > 6 ? (
              <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 text-[13px] font-semibold link-underline">
                {showAll ? "Ringkas jadwal" : `Tampilkan semua ${result.schedule.length} bulan`}
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="mt-10 flex flex-wrap gap-3">
          <Button size="lg" variant="accent" onClick={onConfirm}>
            Konfirmasi checkout (simulasi)
          </Button>
          <Button size="lg" variant="ghost" onClick={onBack}>
            <ChevronLeft className="h-4 w-4" /> Ganti cara bayar
          </Button>
        </div>
        <p className="mt-3 max-w-lg text-[12.5px] text-muted">
          Tidak ada uang yang berpindah. Setelah konfirmasi, keranjang dikosongkan dan laporanmu muncul.
        </p>
      </div>

      <aside className="lg:col-span-5">
        <Struk
          title="TAGIHAN SIMULASI"
          subtitle={`${methodMeta[method].short}${method === "installment" ? (withInterest ? " (bunga simulasi)" : " (0%)") : ""} · ${now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`}
          footer={
            <div className="space-y-1 text-[11.5px] text-muted">
              <p>Asumsi bunga dan biaya: pengaturan simulasi, bukan tarif penyedia nyata.</p>
              <p>Budget virtual sebelum: {formatIDR(balance)}. Setelah checkout: {formatIDR(Math.max(0, balance - result.paidToday))}.</p>
              <p>Transaksi virtual. Tidak ada pembayaran sungguhan.</p>
            </div>
          }
        >
          <div className="space-y-1.5">
            <StrukRow label="Total belanja" value={formatIDR(total)} />
            <StrukRow label="Pokok" value={formatIDR(result.principal)} />
            <StrukRow label={`${extraLabel} hipotetis`} value={formatIDR(result.totalInterest)} tone={result.totalInterest ? "danger" : undefined} />
            <StrukRow label="Biaya admin" value={formatIDR(result.totalFees)} tone={result.totalFees ? "danger" : undefined} />
            <StrukRow label="Dibayar hari ini" value={formatIDR(result.paidToday)} />
            {method === "paylater" ? (
              <StrukRow label="Jatuh tempo" value={formatDate(due.toISOString())} />
            ) : (
              <StrukRow label="Cicilan per bulan" value={method === "cash" ? "–" : `${formatIDR(result.monthly)} × ${result.months}`} />
            )}
          </div>
          <hr className="struk-rule my-4" />
          <StrukRow label="TOTAL BAYAR" value={formatIDR(result.totalRepayment)} strong />
          <StrukRow label="Sisa tagihan" value={formatIDR(futurePayments)} tone={futurePayments ? "danger" : "success"} sub="setelah hari ini" />
        </Struk>
        {method !== "cash" ? (
          <p className="mt-4 text-center text-[12px] text-muted">
            <Link href={method === "paylater" ? "/edukasi#paylater" : "/edukasi#cicilan"} className="link-underline">
              {method === "paylater" ? "Apa yang perlu dipikirkan sebelum bayar nanti?" : "Apa yang perlu dipikirkan sebelum mencicil?"}
            </Link>
          </p>
        ) : null}
      </aside>
    </div>
  );
}
