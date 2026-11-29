"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Check, ChevronLeft, Info, TriangleAlert } from "lucide-react";
import { useCart, useHydrated, useSim, type FinanceProfile } from "@/lib/store";
import { statementLines, toBasket } from "@/lib/copy";
import { computeAll, methodMeta, methods, type SimSettings } from "@/lib/finance/scenarios";
import type { Method, ScenarioResult } from "@/lib/finance/calc";
import { formatIDR, formatIDRCompact, formatPct, monthLabel } from "@/lib/finance/format";
import { Button, ButtonLink, Container, CountUp, Segmented, Slider, cx } from "./ui";
import { MoneyInput } from "./money-input";
import { Struk, StrukRow } from "./struk";
import { EmptyBag } from "./illustrations";

const presets: { id: string; label: string; profile: Omit<FinanceProfile, "preset"> }[] = [
  { id: "mahasiswa", label: "Mahasiswa", profile: { income: 3_000_000, obligations: 1_500_000, budget: 500_000 } },
  { id: "fresh-grad", label: "Fresh graduate", profile: { income: 6_000_000, obligations: 3_000_000, budget: 1_000_000 } },
  { id: "pekerja", label: "Pekerja muda", profile: { income: 10_000_000, obligations: 5_500_000, budget: 2_000_000 } },
];

const stepNames = ["Profil keuangan", "Cara bayar", "Tagihan"];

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

/** Mounted only after saved state is loaded, so the form can start from the saved profile. */
function CheckoutFlow() {
  const lines = useCart((s) => s.lines);
  const clearCart = useCart((s) => s.clear);
  const { settings, method, setProfile, setSettings, setMethod, commit } = useSim();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<FinanceProfile>(
    () => useSim.getState().profile ?? { income: 0, obligations: 0, budget: 0, preset: "custom" },
  );
  const [touched, setTouched] = useState(false);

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

  const incomeError = draft.income <= 0 ? "Isi penghasilan bulanan dulu. Boleh angka perkiraan." : "";
  const canNext = !incomeError;

  const confirm = () => {
    const firstAdd = Math.min(...lines.map((l) => l.addedAt ?? Date.now()));
    commit({
      at: Date.now(),
      lines,
      total: basket.total,
      method,
      settings,
      profile: draft,
      browseMs: Math.max(0, Date.now() - firstAdd),
    });
    clearCart();
    router.push("/laporan");
  };

  return (
    <Container className="pt-10 md:pt-14">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[13px] text-muted">
            Checkout simulasi · <span className="num">{basket.count}</span> barang ·{" "}
            <span className="num text-ink">{formatIDR(basket.total)}</span>
            {step > 0 ? (
              <>
                {" "}
                · batas belanja <span className="num text-orange-deep">{formatIDR(draft.budget)}</span>
              </>
            ) : null}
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
                  if (step === 0) setProfile(draft);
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
            <ProfileStep
              draft={draft}
              setDraft={setDraft}
              total={basket.total}
              incomeError={touched ? incomeError : ""}
              onNext={() => {
                setTouched(true);
                if (!canNext) return;
                setProfile(draft);
                setStep(1);
              }}
            />
          ) : step === 1 ? (
            <MethodStep
              total={basket.total}
              profile={draft}
              all={all}
              settings={settings}
              setSettings={setSettings}
              method={method}
              setMethod={setMethod}
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
            />
          ) : (
            <Statement
              basketItems={basket.items}
              total={basket.total}
              profile={draft}
              result={all[method]}
              method={method}
              onBack={() => setStep(1)}
              onConfirm={confirm}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </Container>
  );
}

// ───────────────────────────── Step 1: profile

function MoneyQuestion({
  id,
  label,
  question,
  example,
  placeholder,
  value,
  error,
  onChange,
}: {
  id: string;
  label: string;
  question: string;
  example?: string;
  placeholder: string;
  value: number;
  error?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-[15px] font-semibold">
        {label}
      </label>
      <p id={`${id}-q`} className="mt-0.5 text-[14px] text-muted">
        {question}
      </p>
      <div className="mt-2.5">
        <MoneyInput id={id} value={value} invalid={Boolean(error)} placeholder={placeholder} describedBy={`${id}-q`} onChange={onChange} />
      </div>
      {error ? (
        <p className="mt-1.5 text-[12.5px] text-danger" role="alert">
          {error}
        </p>
      ) : example ? (
        <p className="mt-1.5 text-[12.5px] text-muted">{example}</p>
      ) : null}
    </div>
  );
}

function ProfileStep({
  draft,
  setDraft,
  total,
  incomeError,
  onNext,
}: {
  draft: FinanceProfile;
  setDraft: (p: FinanceProfile) => void;
  total: number;
  incomeError: string;
  onNext: () => void;
}) {
  const free = draft.income - draft.obligations;
  const hasIncome = draft.income > 0;
  const budgetTooHigh = hasIncome && draft.budget > Math.max(0, free);
  const overLimit = total - draft.budget;
  const set = (patch: Partial<FinanceProfile>) => setDraft({ ...draft, ...patch, preset: "custom" });

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-12">
      <div className="lg:col-span-6">
        <p className="text-[15px] text-muted">Isi tiga angka ini. Boleh perkiraan. Semuanya hanya tersimpan di browsermu.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Pakai contoh">
          <span className="text-[13px] text-muted">Pakai contoh:</span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={draft.preset === p.id}
              onClick={() => setDraft({ ...p.profile, preset: p.id })}
              className={cx(
                "h-8 rounded-full border px-3 text-[12.5px] font-semibold transition-colors",
                draft.preset === p.id ? "border-ink bg-ink text-white" : "border-line-strong bg-surface hover:border-ink",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="mt-10 space-y-8">
          <MoneyQuestion
            id="income"
            label="Penghasilan Bulanan"
            question="Berapa total uang yang kamu terima setiap bulan?"
            example="Contoh: gaji, uang saku, beasiswa, atau penghasilan freelance."
            placeholder="Contoh: Rp3.000.000"
            value={draft.income}
            error={incomeError}
            onChange={(v) => set({ income: v })}
          />
          <MoneyQuestion
            id="obligations"
            label="Pengeluaran dan Kewajiban Bulanan"
            question="Berapa uang yang biasanya kamu keluarkan setiap bulan?"
            example="Contoh: kos, makan, transportasi, internet, dan cicilan."
            placeholder="Contoh: Rp1.500.000"
            value={draft.obligations}
            onChange={(v) => set({ obligations: v })}
          />
          <MoneyQuestion
            id="budget"
            label="Budget Belanja Tersedia"
            question="Berapa uang yang aman kamu gunakan untuk belanja saat ini setelah kebutuhan penting diperhitungkan?"
            placeholder="Contoh: Rp500.000"
            value={draft.budget}
            onChange={(v) => set({ budget: v })}
          />
        </div>

      </div>

      <aside className="lg:col-span-5 lg:col-start-8 lg:row-span-2" aria-live="polite">
        <div className="lg:sticky lg:top-24">
          <p className="text-[13px] font-semibold">Hasil hitungan</p>
          {!hasIncome ? (
            <p className="mt-3 text-[14px] text-muted">Isi penghasilan dulu. Hasilnya muncul di sini.</p>
          ) : (
            <dl className="mt-3 divide-y divide-line border-y border-line">
              <div className="py-4">
                <dt className="text-[13px] text-muted">Sisa uang bulanan</dt>
                <dd className={cx("num mt-1 text-[1.7rem] font-medium tracking-[-0.03em]", free < 0 ? "text-danger" : "text-ink")}>
                  {formatIDR(free)}
                </dd>
                <dd className="num text-[12.5px] text-muted">
                  {formatIDR(draft.income)} − {formatIDR(draft.obligations)}
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-[13px] text-muted">Batas simulasi belanja</dt>
                <dd className="num mt-1 text-[1.7rem] font-medium tracking-[-0.03em] text-orange-deep">{formatIDR(draft.budget)}</dd>
                <dd className="text-[12.5px] text-muted">Diambil dari budget belanja yang kamu isi.</dd>
              </div>
              <div className="py-4">
                <dt className="text-[13px] text-muted">Keranjangmu</dt>
                <dd className="num mt-1 text-[1.15rem] font-medium">{formatIDR(total)}</dd>
                <dd className={cx("text-[12.5px]", overLimit > 0 ? "text-danger" : "text-success")}>
                  {overLimit > 0 ? `${formatIDR(overLimit)} di atas batas belanja.` : "Masih di dalam batas belanja."}
                </dd>
              </div>
            </dl>
          )}
          {hasIncome && free < 0 ? (
            <Notice>Pengeluaranmu lebih besar dari penghasilan. Cek lagi angkanya.</Notice>
          ) : budgetTooHigh ? (
            <Notice>Budget belanja lebih besar dari sisa uang bulananmu ({formatIDR(Math.max(0, free))}). Cek lagi angkanya.</Notice>
          ) : null}
          <p className="mt-4 text-[12.5px] text-muted">Contoh angka di atas bukan patokan. Penghasilan berapa pun layak punya rencana.</p>
        </div>
      </aside>

      <div className="flex flex-wrap gap-3 lg:col-span-6 lg:row-start-2">
        <Button size="lg" onClick={onNext}>
          Lanjut pilih cara bayar
        </Button>
        <ButtonLink href="/keranjang" variant="ghost" size="lg">
          Kembali ke keranjang
        </ButtonLink>
      </div>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 flex gap-2.5 rounded-[var(--radius-control)] bg-warning-soft px-3.5 py-3 text-[13.5px] text-[#8a5d17]" role="status">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      {children}
    </p>
  );
}

// ───────────────────────────── Step 2: method

function MethodStep({
  total,
  profile,
  all,
  settings,
  setSettings,
  method,
  setMethod,
  onBack,
  onNext,
}: {
  total: number;
  profile: FinanceProfile;
  all: Record<Method, ScenarioResult>;
  settings: SimSettings;
  setSettings: (s: SimSettings) => void;
  method: Method;
  setMethod: (m: Method) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const free = profile.income - profile.obligations;
  const chartData = methods.map((m) => ({
    name: methodMeta[m].short,
    pokok: all[m].principal,
    tambahan: all[m].extraCost,
    method: m,
  }));
  return (
    <div>
      <div className="flex items-start gap-3 rounded-[var(--radius-panel)] bg-orange-soft px-4 py-3 text-[13.5px] text-ink/85">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-deep" />
        <p>
          Bunga dan biaya di bawah adalah asumsi yang bisa kamu ubah. Bukan tarif bank, paylater, atau pinjol mana pun.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4" role="radiogroup" aria-label="Cara bayar">
        {methods.map((m) => {
          const r = all[m];
          const selected = method === m;
          const firstDue = r.schedule.find((x) => x.month >= 1)?.payment ?? 0;
          const strain = m === "cash" ? profile.budget - total : free - firstDue;
          return (
            <div
              key={m}
              className={cx(
                "flex flex-col rounded-[var(--radius-panel)] border bg-surface p-5 transition-[border-color,box-shadow]",
                selected ? "border-ink shadow-[0_0_0_1px_var(--color-ink)]" : "border-line",
              )}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMethod(m)}
                className="flex items-start justify-between gap-3 text-left"
              >
                <span>
                  <span className="font-display block text-lg font-bold tracking-[-0.02em]">{methodMeta[m].label}</span>
                  <span className="mt-0.5 block text-[12.5px] text-muted">{methodMeta[m].line}</span>
                </span>
                <span
                  className={cx(
                    "mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                    selected ? "border-ink bg-ink text-white" : "border-line-strong",
                  )}
                  aria-hidden
                >
                  {selected ? <Check className="h-3 w-3" /> : null}
                </span>
              </button>

              <dl className="mt-5 space-y-2 text-[13px]">
                <Row label="Bayar hari ini" value={formatIDR(r.paidToday)} />
                <Row label={m === "cash" ? "Per bulan" : "Per bulan"} value={m === "cash" ? "–" : formatIDR(r.monthly)} />
                <Row label="Total dibayar" value={formatIDR(r.totalRepayment)} strong />
                <Row label="Biaya tambahan" value={formatIDR(r.extraCost)} tone={r.extraCost > 0 ? "danger" : "success"} />
                {r.effectiveAnnualPct !== null && r.extraCost > 0 ? (
                  <Row label="Biaya efektif/tahun" value={formatPct(r.effectiveAnnualPct, 1)} tone="danger" />
                ) : null}
              </dl>

              <div className="mt-5 border-t border-line pt-4">
                {m === "cash" ? (
                  <p className={cx("text-[12.5px]", strain < 0 ? "text-danger" : "text-success")}>
                    {profile.budget <= 0
                      ? "Batas belanjamu Rp0. Tunai berarti memakai uang dari pos lain."
                      : strain < 0
                        ? `${formatIDR(-strain)} di atas batas belanja.`
                        : `Sisa batas belanja ${formatIDR(strain)}.`}
                  </p>
                ) : (
                  <p className={cx("text-[12.5px]", strain < 0 ? "text-danger" : "text-muted")}>
                    {strain < 0
                      ? `Tagihan pertama lebih besar ${formatIDR(-strain)} dari sisa uang bulananmu.`
                      : `Sisa uang bulanan setelah tagihan pertama: ${formatIDR(strain)}.`}
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-4">
                {m === "installment" ? (
                  <>
                    <TenorPicker
                      value={settings.installment.months}
                      options={[3, 6, 12, 24]}
                      onChange={(v) => setSettings({ ...settings, installment: { ...settings.installment, months: v } })}
                    />
                    <Slider
                      id="inst-rate"
                      label="Bunga flat per bulan"
                      value={settings.installment.monthlyFlatPct}
                      min={0}
                      max={5}
                      step={0.25}
                      display={formatPct(settings.installment.monthlyFlatPct, 2)}
                      onChange={(v) => setSettings({ ...settings, installment: { ...settings.installment, monthlyFlatPct: v } })}
                    />
                    <Slider
                      id="inst-admin"
                      label="Biaya admin (sekali)"
                      value={settings.installment.adminFeePct}
                      min={0}
                      max={5}
                      step={0.5}
                      display={formatPct(settings.installment.adminFeePct, 1)}
                      onChange={(v) => setSettings({ ...settings, installment: { ...settings.installment, adminFeePct: v } })}
                    />
                  </>
                ) : m === "paylater" ? (
                  <>
                    <TenorPicker
                      value={settings.paylater.months}
                      options={[1, 3, 6, 12]}
                      onChange={(v) => setSettings({ ...settings, paylater: { ...settings.paylater, months: v } })}
                    />
                    <Slider
                      id="pl-fee"
                      label="Biaya per bulan (flat)"
                      value={settings.paylater.monthlyFeePct}
                      min={0}
                      max={6}
                      step={0.25}
                      display={formatPct(settings.paylater.monthlyFeePct, 2)}
                      onChange={(v) => setSettings({ ...settings, paylater: { ...settings.paylater, monthlyFeePct: v } })}
                    />
                    <Slider
                      id="pl-late"
                      label="Telat bayar tagihan pertama"
                      value={settings.paylater.lateDays}
                      min={0}
                      max={60}
                      step={1}
                      display={`${settings.paylater.lateDays} hari`}
                      onChange={(v) => setSettings({ ...settings, paylater: { ...settings.paylater, lateDays: v } })}
                    />
                    {settings.paylater.lateDays > 0 ? (
                      <p className="text-[12px] text-muted">
                        Denda asumsi {formatPct(settings.paylater.lateFeePctPerDay, 1)}/hari dari tagihan yang telat, maksimal{" "}
                        {settings.paylater.lateFeeCapPct}%.
                      </p>
                    ) : null}
                  </>
                ) : m === "loan" ? (
                  <>
                    <TenorPicker
                      value={settings.loan.months}
                      options={[6, 12, 24, 36]}
                      onChange={(v) => setSettings({ ...settings, loan: { ...settings.loan, months: v } })}
                    />
                    <Slider
                      id="loan-rate"
                      label="Bunga per tahun (anuitas)"
                      value={settings.loan.annualRatePct}
                      min={0}
                      max={60}
                      step={1}
                      display={formatPct(settings.loan.annualRatePct, 0)}
                      onChange={(v) => setSettings({ ...settings, loan: { ...settings.loan, annualRatePct: v } })}
                    />
                    <Slider
                      id="loan-prov"
                      label="Provisi di muka"
                      value={settings.loan.provisionPct}
                      min={0}
                      max={10}
                      step={0.5}
                      display={formatPct(settings.loan.provisionPct, 1)}
                      onChange={(v) => setSettings({ ...settings, loan: { ...settings.loan, provisionPct: v } })}
                    />
                  </>
                ) : (
                  <p className="text-[12.5px] text-muted">Tidak ada bunga, tidak ada biaya admin, tidak ada tagihan bulan depan.</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="display-sm">Barangnya sama. Harganya tidak.</h2>
          <p className="mt-2 text-[14px] text-muted">Abu-abu: harga barang. Oranye: biaya tambahan.</p>
          <div className="mt-6 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }} barCategoryGap={14}>
                <CartesianGrid horizontal={false} stroke="#EAE7E1" />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatIDRCompact(v)}
                  tick={{ fontSize: 11, fill: "#77736E", fontFamily: "var(--font-mono)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={72}
                  tick={{ fontSize: 12.5, fill: "#242424" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(36,36,36,0.04)" }}
                  formatter={(v, n) => [formatIDR(Number(v)), n === "pokok" ? "Pokok" : "Biaya tambahan"]}
                  contentStyle={{ borderRadius: 8, border: "1px solid #EAE7E1", fontSize: 12 }}
                />
                <Bar dataKey="pokok" stackId="a" fill="#D9D5CD" isAnimationActive={false}>
                  {chartData.map((d) => (
                    <Cell key={d.method} fill={d.method === method ? "#242424" : "#D9D5CD"} />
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
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={onNext}>
                Lihat tagihannya
              </Button>
              <Button size="lg" variant="ghost" onClick={onBack}>
                <ChevronLeft className="h-4 w-4" /> Profil
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TenorPicker({ value, options, onChange }: { value: number; options: number[]; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[13px] text-muted">Tenor</span>
      <Segmented
        label="Tenor"
        value={value}
        onChange={onChange}
        options={options.map((o) => ({ value: o, label: o === 1 ? "1 bln" : `${o}` }))}
      />
    </div>
  );
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "danger" | "success" }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={cx(
          "num text-right",
          strong && "font-semibold text-ink",
          tone === "danger" && "text-danger",
          tone === "success" && "text-success",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

// ───────────────────────────── Step 3: statement (bill generator)

function Statement({
  basketItems,
  total,
  profile,
  result,
  method,
  onBack,
  onConfirm,
}: {
  basketItems: ReturnType<typeof toBasket>["items"];
  total: number;
  profile: FinanceProfile;
  result: ScenarioResult;
  method: Method;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const now = new Date();
  const futurePayments = result.schedule.filter((r) => r.month >= 1).reduce((a, r) => a + r.payment, 0);
  const line = statementLines[(basketItems.length + result.months) % statementLines.length];
  const [showAll, setShowAll] = useState(false);
  const rows = showAll ? result.schedule : result.schedule.slice(0, 6);

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="font-display text-[1.6rem] font-bold leading-tight tracking-[-0.03em]">
          {method === "cash" ? "Lunas di depan. Tidak ada tagihan yang menunggumu." : line}
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line bg-line sm:grid-cols-4">
          {[
            ["Total belanja", formatIDR(total)],
            ["Bunga", formatIDR(result.totalInterest)],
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
                    <th className="py-2 pr-3 font-medium">Bulan</th>
                    <th className="py-2 pr-3 text-right font-medium">Pokok</th>
                    <th className="py-2 pr-3 text-right font-medium">Bunga</th>
                    <th className="py-2 pr-3 text-right font-medium">Biaya</th>
                    <th className="py-2 pr-3 text-right font-medium">Bayar</th>
                    <th className="py-2 text-right font-medium">Sisa utang</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.month} className="border-b border-line/70">
                      <td className="py-2 pr-3">{r.month === 0 ? "Hari ini" : monthLabel(now, r.month)}</td>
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
          subtitle={`${methodMeta[method].label} · ${now.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`}
          footer={
            <div className="space-y-1 text-[11.5px] text-muted">
              <p>Asumsi bunga dan biaya: pengaturan simulasi, bukan tarif penyedia nyata.</p>
              <p>Penghasilan hipotetis: {formatIDR(profile.income)}/bulan.</p>
            </div>
          }
        >
          <div className="space-y-1.5">
            <StrukRow label="Total belanja" value={formatIDR(total)} />
            <StrukRow label="Pokok" value={formatIDR(result.principal)} />
            <StrukRow label="Bunga hipotetis" value={formatIDR(result.totalInterest)} tone={result.totalInterest ? "danger" : undefined} />
            <StrukRow label="Biaya admin" value={formatIDR(result.totalFees)} tone={result.totalFees ? "danger" : undefined} />
            <StrukRow label="Dibayar hari ini" value={formatIDR(result.paidToday)} />
            <StrukRow
              label="Cicilan per bulan"
              value={method === "cash" ? "–" : `${formatIDR(result.monthly)} × ${result.months}`}
            />
          </div>
          <hr className="struk-rule my-4" />
          <StrukRow label="TOTAL BAYAR" value={formatIDR(result.totalRepayment)} strong />
          <StrukRow label="Sisa tagihan" value={formatIDR(futurePayments)} tone={futurePayments ? "danger" : "success"} sub="setelah hari ini" />
        </Struk>
        <p className="mt-4 text-center text-[12px] text-muted">
          <Link href="/edukasi#bunga" className="link-underline">
            Kenapa biaya efektifnya lebih tinggi dari angka bunganya?
          </Link>
        </p>
      </aside>
    </div>
  );
}
