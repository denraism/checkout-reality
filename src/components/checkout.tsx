"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronLeft, Info } from "lucide-react";
import { cartTotals, useCart, useHydrated, useSim } from "@/lib/store";
import {
  computeAll,
  interestRates,
  methodMeta,
  methods,
  paylaterDueDate,
  paylaterFees,
  tenors,
  PAYLATER_DUE_DAYS,
  type AllScenarios,
  type PayMethod,
  type SimSettings,
} from "@/lib/finance/scenarios";
import { formatDate, formatIDR, monthLabel } from "@/lib/finance/format";
import { Button, ButtonLink, Container, ProductImage, cx } from "./ui";
import { EmptyBag } from "./illustrations";

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtDay = (d: Date) => formatDate(isoDay(d), true);

export function Checkout() {
  const ready = useHydrated();
  if (!ready) {
    return (
      <Container className="py-16">
        <h1 className="display-lg">Simulasi pembayaran</h1>
        <p className="mt-3 text-muted">Menyiapkan simulasi…</p>
      </Container>
    );
  }
  return <PaymentSimulator />;
}

/** Mounted only after saved state is loaded, so the cart and chosen options are the saved ones. */
function PaymentSimulator() {
  const lines = useCart((s) => s.lines);
  const clearCart = useCart((s) => s.clear);
  const { settings, method, setSettings, setMethod, commit } = useSim();
  const router = useRouter();
  const [now] = useState(() => Date.now());

  const basket = useMemo(() => cartTotals(lines), [lines]);
  const all = useMemo<AllScenarios | null>(() => {
    try {
      return computeAll(basket.total, settings);
    } catch {
      return null;
    }
  }, [basket.total, settings]);

  if (basket.count === 0) {
    return (
      <Container className="py-16 md:py-24">
        <EmptyBag className="mb-8 h-auto w-32" />
        <h1 className="display-lg max-w-3xl">Keranjangmu masih kosong.</h1>
        <p className="mt-4 max-w-lg text-[1.05rem] text-muted">Pilih barang dulu, lalu kembali ke sini untuk melihat estimasi pembayarannya.</p>
        <ButtonLink href="/marketplace" className="mt-8" size="lg">
          Ke marketplace
        </ButtonLink>
      </Container>
    );
  }

  if (!all) {
    return (
      <Container className="py-16">
        <h1 className="display-lg">Simulasi pembayaran</h1>
        <p className="mt-4 max-w-lg text-muted" role="alert">
          Total belanja tidak bisa dihitung. Periksa kembali isi keranjangmu.
        </p>
        <ButtonLink href="/keranjang" className="mt-6">
          Ke keranjang
        </ButtonLink>
      </Container>
    );
  }

  const confirm = () => {
    commit({ at: Date.now(), lines, total: basket.total, method, settings });
    clearCart();
    router.push("/laporan");
  };

  return (
    <Container className="pt-10 pb-6 md:pt-14">
      <Link href="/keranjang" className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink">
        <ChevronLeft className="h-4 w-4" /> Keranjang
      </Link>
      <h1 className="display-lg mt-3">Simulasi pembayaran</h1>
      <p className="mt-2 text-[14px] text-muted">
        <span className="num">{basket.count}</span> barang · total belanja <span className="num font-semibold text-ink">{formatIDR(basket.total)}</span>
      </p>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-7">
          <MethodPicker all={all} method={method} setMethod={setMethod} settings={settings} now={now} />
          <Options method={method} settings={settings} setSettings={setSettings} />
          <Estimate all={all} method={method} settings={settings} now={now} />
        </div>

        <aside className="min-w-0 lg:col-span-5">
          <div className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em]">Ringkasan belanja</h2>
            <ul className="mt-4 divide-y divide-line">
              {basket.items.map(({ product, qty, subtotal }) => (
                <li key={product.productId} className="flex items-center gap-3 py-2.5">
                  <ProductImage product={product} size="sm" className="h-12 w-12 shrink-0 rounded-[6px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-semibold">{product.productName}</p>
                    <p className="num text-[12px] text-muted">
                      {qty} × {formatIDR(product.price)}
                    </p>
                  </div>
                  <p className="num shrink-0 text-[13.5px]">{formatIDR(subtotal)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between border-t border-ink pt-3">
              <span className="text-[13.5px] font-semibold">Total belanja</span>
              <span className="num text-[1.15rem] font-semibold">{formatIDR(basket.total)}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between text-[13px]">
              <span className="text-muted">Metode</span>
              <span className="font-semibold">{methodMeta[method].label}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between text-[13px]">
              <span className="text-muted">{method === "installment" ? "Total tagihan cicilan" : method === "paylater" ? "Jumlah tagihan" : "Total pembayaran"}</span>
              <span className="num font-semibold">{formatIDR(all[method].totalRepayment)}</span>
            </div>
            <Button size="lg" variant="accent" className="mt-6 w-full" onClick={confirm}>
              Simpan hasil simulasi <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Simulasi saja. Tidak ada pembayaran sungguhan. Setelah disimpan, keranjang dikosongkan dan hasilnya tampil di halaman Hasil simulasi.
            </p>
          </div>
        </aside>
      </div>
    </Container>
  );
}

// ───────────────────────────── 1. Method picker

function headline(m: PayMethod, all: AllScenarios, settings: SimSettings, now: number) {
  if (m === "cash") return { value: formatIDR(all.cash.totalRepayment), sub: "dibayar hari ini" };
  if (m === "installment") return { value: `${formatIDR(all.installment.monthly)}/bln`, sub: `${settings.installment.months} bulan` };
  return { value: formatIDR(all.paylater.totalRepayment), sub: `jatuh tempo ${fmtDay(paylaterDueDate(now))}` };
}

function MethodPicker({
  all,
  method,
  setMethod,
  settings,
  now,
}: {
  all: AllScenarios;
  method: PayMethod;
  setMethod: (m: PayMethod) => void;
  settings: SimSettings;
  now: number;
}) {
  return (
    <section aria-labelledby="pilih-metode">
      <h2 id="pilih-metode" className="text-[13px] font-semibold text-muted">
        1. Pilih cara bayar
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Cara bayar">
        {methods.map((m) => {
          const selected = m === method;
          const h = headline(m, all, settings, now);
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${methodMeta[m].label}: ${h.value}, ${h.sub}`}
              onClick={() => setMethod(m)}
              className={cx(
                "flex items-start justify-between gap-3 rounded-[var(--radius-panel)] border bg-surface p-4 text-left transition-[border-color,box-shadow] sm:flex-col sm:justify-start",
                selected ? "border-ink shadow-[0_0_0_1px_var(--color-ink)]" : "border-line hover:border-line-strong",
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="font-display text-[1.05rem] font-bold tracking-[-0.02em]">{methodMeta[m].label}</span>
                <span
                  aria-hidden
                  className={cx(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                    selected ? "border-ink bg-ink text-white" : "border-line-strong",
                  )}
                >
                  {selected ? <Check className="h-3 w-3" /> : null}
                </span>
              </span>
              <span className="shrink-0 text-right sm:mt-3 sm:text-left">
                <span className="num block text-[14px] font-semibold">{h.value}</span>
                <span className="block text-[12px] text-muted">{h.sub}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ───────────────────────────── 2. Options for the chosen method

function OptionGroup<T extends number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <p className="text-[13px] font-semibold">{label}</p>
      <div role="radiogroup" aria-label={label} className="mt-2 grid grid-cols-3 gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            onClick={() => onChange(o.value)}
            className={cx(
              "num h-11 rounded-[var(--radius-control)] border text-[13.5px] font-semibold transition-colors",
              o.value === value ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Options({ method, settings, setSettings }: { method: PayMethod; settings: SimSettings; setSettings: (s: SimSettings) => void }) {
  return (
    <section aria-labelledby="atur-pilihan" className="mt-8">
      <h2 id="atur-pilihan" className="text-[13px] font-semibold text-muted">
        2. Atur pilihan
      </h2>
      <div className="mt-3 rounded-[var(--radius-panel)] border border-line bg-surface p-4 sm:p-5">
        {method === "cash" ? (
          <p className="text-[14px] text-ink/80">Tidak ada yang perlu diatur. Seluruh total dibayar sekali, hari ini.</p>
        ) : method === "installment" ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <OptionGroup
              label="Tenor"
              value={settings.installment.months}
              options={tenors.map((t) => ({ value: t, label: `${t} bulan` }))}
              onChange={(months) => setSettings({ ...settings, installment: { ...settings.installment, months } })}
            />
            <OptionGroup
              label="Bunga simulasi per bulan"
              value={settings.installment.ratePct}
              options={interestRates.map((r) => ({ value: r, label: `${r}%` }))}
              onChange={(ratePct) => setSettings({ ...settings, installment: { ...settings.installment, ratePct } })}
            />
          </div>
        ) : (
          <OptionGroup
            label="Asumsi biaya tambahan"
            value={settings.paylater.feePct}
            options={paylaterFees.map((f) => ({ value: f, label: f === 0 ? "Tanpa biaya" : `${f}%` }))}
            onChange={(feePct) => setSettings({ ...settings, paylater: { feePct } })}
          />
        )}
      </div>
    </section>
  );
}

// ───────────────────────────── 3. Estimate

function Line({ label, value, tone, strong }: { label: string; value: string; tone?: "danger" | "muted"; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-[13.5px] text-muted">{label}</dt>
      <dd className={cx("num text-right text-[14px]", strong && "font-semibold text-ink", tone === "danger" && "text-danger", tone === "muted" && "text-muted")}>
        {value}
      </dd>
    </div>
  );
}

function Estimate({ all, method, settings, now }: { all: AllScenarios; method: PayMethod; settings: SimSettings; now: number }) {
  const r = all[method];
  const { months, ratePct } = settings.installment;
  const feePct = settings.paylater.feePct;
  const due = paylaterDueDate(now);
  const last = r.schedule.at(-1);
  const uneven = method === "installment" && last && last.payment !== r.monthly;

  const big =
    method === "cash"
      ? { label: "Total pembayaran", value: formatIDR(r.totalRepayment), sub: "Lunas hari ini" }
      : method === "installment"
        ? { label: "Cicilan per bulan", value: formatIDR(r.monthly), sub: `selama ${months} bulan` }
        : { label: "Jumlah tagihan", value: formatIDR(r.totalRepayment), sub: `jatuh tempo ${fmtDay(due)}` };

  return (
    <section aria-labelledby="estimasi" className="mt-8">
      <h2 id="estimasi" className="text-[13px] font-semibold text-muted">
        3. Estimasi
      </h2>
      <div className="mt-3 rounded-[var(--radius-panel)] border border-ink bg-surface p-5 sm:p-6" aria-live="polite">
        <p className="text-[13px] text-muted">{big.label}</p>
        <p className="num mt-1 text-[clamp(1.9rem,6vw,2.6rem)] font-medium leading-none tracking-[-0.03em]">{big.value}</p>
        <p className="mt-2 text-[13px] text-muted">{big.sub}</p>

        <dl className="mt-5 divide-y divide-line border-t border-line">
          <Line label="Harga barang" value={formatIDR(r.principal)} />
          {method === "cash" ? (
            <>
              <Line label="Biaya tambahan" value={formatIDR(0)} tone="muted" />
              <Line label="Tagihan setelah hari ini" value={formatIDR(0)} tone="muted" />
            </>
          ) : method === "installment" ? (
            <>
              <Line label={`Total bunga (${ratePct}% × ${months} bulan)`} value={formatIDR(r.totalInterest)} tone={r.totalInterest ? "danger" : "muted"} />
              <Line label="Total tagihan" value={formatIDR(r.totalRepayment)} strong />
            </>
          ) : (
            <>
              <Line label={`Biaya tambahan (${feePct}%)`} value={formatIDR(r.totalFees)} tone={r.totalFees ? "danger" : "muted"} />
              <Line label="Dibayar hari ini" value={formatIDR(0)} tone="muted" />
              <Line label={`Jatuh tempo (${PAYLATER_DUE_DAYS} hari lagi)`} value={fmtDay(due)} />
              <Line label="Total tagihan" value={formatIDR(r.totalRepayment)} strong />
            </>
          )}
        </dl>

        {method === "installment" ? (
          <p className="num mt-4 rounded-[var(--radius-control)] bg-bg px-3.5 py-3 text-[12.5px] leading-relaxed text-ink/80">
            Bunga = {formatIDR(r.principal)} × {ratePct}% × {months} = {formatIDR(r.totalInterest)}
            <br />
            Cicilan = ({formatIDR(r.principal)} + {formatIDR(r.totalInterest)}) ÷ {months} = {formatIDR(r.monthly)}
            {uneven ? (
              <>
                <br />
                <span className="text-muted">Pembayaran terakhir {formatIDR(last!.payment)} karena pembulatan rupiah.</span>
              </>
            ) : null}
          </p>
        ) : null}

        <p className="mt-4 flex items-start gap-2 text-[13.5px] font-semibold">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-deep" aria-hidden />
          <span>{methodMeta[method].line}</span>
        </p>

        {method === "installment" && r.schedule.length ? (
          <details className="group mt-4 border-t border-line pt-3">
            <summary className="cursor-pointer list-none text-[13px] font-semibold link-underline [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Lihat jadwal {months} bulan</span>
              <span className="hidden group-open:inline">Sembunyikan jadwal</span>
            </summary>
            <ol className="num mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-3">
              {r.schedule.map((row) => (
                <li key={row.month} className="flex justify-between gap-2">
                  <span className="text-muted">{monthLabel(new Date(now), row.month)}</span>
                  <span>{formatIDR(row.payment)}</span>
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </div>
      <p className="mt-3 text-[12px] text-muted">
        Bunga dan biaya adalah asumsi simulasi, bukan tarif bank, paylater, atau penyedia mana pun.{" "}
        {method !== "cash" ? (
          <Link href={method === "paylater" ? "/edukasi#paylater" : "/edukasi#cicilan"} className="link-underline">
            Pelajari {method === "paylater" ? "paylater" : "cicilan"}
          </Link>
        ) : null}
      </p>
    </section>
  );
}
