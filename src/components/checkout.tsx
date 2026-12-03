"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { ArrowRight, Check, ChevronLeft, Info, Minus, Plus } from "lucide-react";
import { MAX_QTY, cartTotals, useCart, useHydrated, useSim } from "@/lib/store";
import {
  DISCLAIMER,
  INTEREST_RANGE,
  PAYLATER_DUE_DAYS,
  PAYLATER_FEE_RANGE,
  computeAll,
  installmentRounding,
  methodMeta,
  methods,
  paylaterDueDate,
  paylaterRounding,
  tenors,
  type AllScenarios,
  type PayMethod,
  type SimSettings,
} from "@/lib/finance/scenarios";
import { formatDate, formatIDR, formatPct, monthLabel } from "@/lib/finance/format";
import { Button, ButtonLink, Container, PercentSlider, ProductImage, cx } from "./ui";
import { EmptyBag } from "./illustrations";

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmtDay = (d: Date) => formatDate(isoDay(d), true);

/** Fades a block in when the payment method changes, so the switch reads as one smooth step. */
function Swap({ k, children }: { k: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={k}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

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
  const setQty = useCart((s) => s.setQty);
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
        <span className="num">{basket.count}</span> barang · harga produk <span className="num font-semibold text-ink">{formatIDR(basket.total)}</span>
      </p>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-7">
          <MethodPicker all={all} method={method} setMethod={setMethod} settings={settings} now={now} />
          <Options method={method} settings={settings} setSettings={setSettings} now={now} />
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
                    <div className="mt-1 flex items-center gap-2">
                      <div className="inline-flex h-8 items-center rounded-[var(--radius-control)] border border-line-strong">
                        <button
                          type="button"
                          className="grid h-full w-8 place-items-center"
                          onClick={() => setQty(product.productId, qty - 1)}
                          aria-label={qty === 1 ? `Hapus ${product.productName}` : `Kurangi ${product.productName}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="num w-6 text-center text-[12.5px]" aria-label={`Jumlah ${qty}`}>
                          {qty}
                        </span>
                        <button
                          type="button"
                          className="grid h-full w-8 place-items-center disabled:opacity-40"
                          onClick={() => setQty(product.productId, qty + 1)}
                          disabled={qty >= MAX_QTY}
                          aria-label={`Tambah ${product.productName}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="num truncate text-[11.5px] text-muted">× {formatIDR(product.price)}</span>
                    </div>
                  </div>
                  <p className="num shrink-0 text-[13.5px]">{formatIDR(subtotal)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-baseline justify-between border-t border-ink pt-3">
              <span className="text-[13.5px] font-semibold">Harga produk</span>
              <span className="num text-[1.05rem] font-semibold">{formatIDR(basket.total)}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between text-[13px]">
              <span className="text-muted">Metode</span>
              <span className="font-semibold">{methodMeta[method].label}</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between text-[13px]">
              <span className="text-muted">{method === "paylater" ? "Total tagihan" : "Total pembayaran"}</span>
              <span className="num font-semibold">{formatIDR(all[method].totalRepayment)}</span>
            </div>
            <Button size="lg" variant="accent" className="mt-6 w-full" onClick={confirm}>
              Simpan hasil simulasi <ArrowRight className="h-4 w-4" />
            </Button>
            <p className="mt-3 text-[12px] leading-relaxed text-muted">
              Tidak ada pembayaran sungguhan. Setelah disimpan, keranjang dikosongkan dan hasilnya tampil di halaman Hasil simulasi.
            </p>
          </div>
        </aside>
      </div>
    </Container>
  );
}

// ───────────────────────────── 1. Method picker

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
  const sub: Record<PayMethod, string> = {
    cash: "lunas hari ini",
    installment: `${formatIDR(all.installment.monthly)}/bln × ${settings.installment.months}`,
    paylater: `jatuh tempo ${fmtDay(paylaterDueDate(now))}`,
  };
  return (
    <section aria-labelledby="pilih-metode">
      <h2 id="pilih-metode" className="text-[13px] font-semibold text-muted">
        1. Pilih metode pembayaran
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Metode pembayaran">
        {methods.map((m) => {
          const selected = m === method;
          const total = formatIDR(all[m].totalRepayment);
          return (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${methodMeta[m].label}: total ${total}, ${sub[m]}`}
              onClick={() => setMethod(m)}
              className={cx(
                "flex items-start justify-between gap-3 rounded-[var(--radius-panel)] border bg-surface p-4 text-left transition-[border-color,box-shadow] duration-200 sm:flex-col sm:justify-start",
                selected ? "border-ink shadow-[0_0_0_1px_var(--color-ink)]" : "border-line hover:border-line-strong",
              )}
            >
              <span className="flex w-full items-center justify-between gap-2">
                <span className="font-display text-[1.05rem] font-bold tracking-[-0.02em]">{methodMeta[m].label}</span>
                <span
                  aria-hidden
                  className={cx(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors",
                    selected ? "border-ink bg-ink text-white" : "border-line-strong",
                  )}
                >
                  {selected ? <Check className="h-3 w-3" /> : null}
                </span>
              </span>
              <span className="shrink-0 text-right sm:mt-3 sm:text-left">
                <span className="num block text-[14px] font-semibold">{total}</span>
                <span className="block text-[12px] text-muted">{sub[m]}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ───────────────────────────── 2. Options for the chosen method

function Options({
  method,
  settings,
  setSettings,
  now,
}: {
  method: PayMethod;
  settings: SimSettings;
  setSettings: (s: SimSettings) => void;
  now: number;
}) {
  return (
    <section aria-labelledby="atur-pilihan" className="mt-8">
      <h2 id="atur-pilihan" className="text-[13px] font-semibold text-muted">
        2. Atur simulasi
      </h2>
      <div className="mt-3 rounded-[var(--radius-panel)] border border-line bg-surface p-4 sm:p-5">
        <Swap k={method}>
          {method === "cash" ? (
            <p className="text-[14px] text-ink/80">Tidak ada yang perlu diatur. Seluruh harga dibayar sekali, hari ini.</p>
          ) : method === "installment" ? (
            <div className="space-y-6">
              <div>
                <p className="text-[13px] font-semibold">Tenor</p>
                <div role="radiogroup" aria-label="Tenor" className="mt-2 grid grid-cols-3 gap-2">
                  {tenors.map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={t === settings.installment.months}
                      onClick={() => setSettings({ ...settings, installment: { ...settings.installment, months: t } })}
                      className={cx(
                        "num h-11 rounded-[var(--radius-control)] border text-[13.5px] font-semibold transition-colors",
                        t === settings.installment.months ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink",
                      )}
                    >
                      {t} bulan
                    </button>
                  ))}
                </div>
              </div>
              <PercentSlider
                id="bunga-cicilan"
                label="Bunga cicilan"
                unit="per bulan, bunga flat"
                value={settings.installment.ratePct}
                min={INTEREST_RANGE.min}
                max={INTEREST_RANGE.max}
                step={INTEREST_RANGE.step}
                onChange={(ratePct) => setSettings({ ...settings, installment: { ...settings.installment, ratePct } })}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <PercentSlider
                id="biaya-paylater"
                label="Biaya Paylater"
                unit="per transaksi"
                value={settings.paylater.feePct}
                min={PAYLATER_FEE_RANGE.min}
                max={PAYLATER_FEE_RANGE.max}
                step={PAYLATER_FEE_RANGE.step}
                onChange={(feePct) => setSettings({ ...settings, paylater: { feePct } })}
              />
              <p className="text-[12.5px] text-muted">
                Jatuh tempo simulasi: {PAYLATER_DUE_DAYS} hari setelah hari ini, yaitu <span className="text-ink">{fmtDay(paylaterDueDate(now))}</span>.
              </p>
            </div>
          )}
        </Swap>
        <p className="mt-5 border-t border-line pt-3 text-[12px] text-muted">
          Semua persentase adalah asumsi yang bisa kamu ubah untuk simulasi edukasi, bukan bunga atau tarif resmi penyedia Paylater
          maupun lembaga keuangan.
        </p>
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

/**
 * Price vs total on one bar. The scale is fixed per method (the most a slider can add), so moving a
 * slider visibly lengthens the orange part instead of re-scaling the whole bar.
 */
function CostBar({ price, extra, maxExtraShare }: { price: number; extra: number; maxExtraShare: number }) {
  const scale = price * (1 + maxExtraShare) || 1;
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-plate" aria-hidden>
        <span className="h-full bg-ink transition-[width] duration-300 ease-out" style={{ width: `${(price / scale) * 100}%` }} />
        <span className="h-full bg-orange transition-[width] duration-300 ease-out" style={{ width: `${(extra / scale) * 100}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[12.5px]">
        <span className="text-muted">
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-ink align-middle" />
          Harga awal <span className="num text-ink">{formatIDR(price)}</span>
        </span>
        <span className={extra > 0 ? "text-danger" : "text-muted"}>
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-orange align-middle" />
          {extra > 0 ? (
            <>
              +<span className="num">{formatIDR(extra)}</span> ({formatPct((extra / price) * 100, 1)} lebih mahal)
            </>
          ) : (
            "Tanpa biaya tambahan"
          )}
        </span>
      </div>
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
  const iRound = installmentRounding(r.principal, months, ratePct);
  const pRound = paylaterRounding(r.principal, feePct);
  const eq = (rounded: boolean) => (rounded ? "≈" : "=");

  return (
    <section aria-labelledby="estimasi" className="mt-8">
      <h2 id="estimasi" className="text-[13px] font-semibold text-muted">
        3. Hasil perhitungan
      </h2>
      <div className="mt-3 rounded-[var(--radius-panel)] border border-ink bg-surface p-5 sm:p-6" aria-live="polite">
        <p className="text-[13px] text-muted">{method === "paylater" ? "Total tagihan" : "Total pembayaran"}</p>
        <p className="num mt-1 text-[clamp(2.2rem,7vw,3.1rem)] font-medium leading-none tracking-[-0.035em]">{formatIDR(r.totalRepayment)}</p>
        <p className="mt-2 text-[13.5px] text-muted">
          {method === "cash" ? (
            "Lunas hari ini"
          ) : method === "installment" ? (
            <>
              <span className="num font-semibold text-ink">{formatIDR(r.monthly)}</span> per bulan selama {months} bulan
            </>
          ) : (
            <>
              Dibayar sekaligus paling lambat <span className="text-ink">{fmtDay(due)}</span>
            </>
          )}
        </p>

        <div className="mt-5">
          <CostBar
            price={r.principal}
            extra={r.extraCost}
            maxExtraShare={
              method === "installment"
                ? (INTEREST_RANGE.max * Math.max(...tenors)) / 100
                : method === "paylater"
                  ? PAYLATER_FEE_RANGE.max / 100
                  : 0
            }
          />
        </div>

        <Swap k={method}>
          <dl className="mt-5 divide-y divide-line border-t border-line">
            <Line label="Harga produk" value={formatIDR(r.principal)} />
            {method === "cash" ? (
              <>
                <Line label="Biaya tambahan" value={formatIDR(0)} tone="muted" />
                <Line label="Tagihan lanjutan" value={formatIDR(0)} tone="muted" />
              </>
            ) : method === "installment" ? (
              <>
                <Line label="Tenor pembayaran" value={`${months} bulan`} />
                <Line label="Bunga per bulan (asumsi)" value={formatPct(ratePct, 1)} />
                <Line label="Total bunga" value={formatIDR(r.totalInterest)} tone={r.totalInterest ? "danger" : "muted"} />
                <Line label="Total pembayaran" value={formatIDR(r.totalRepayment)} strong />
                <Line label="Estimasi cicilan per bulan" value={formatIDR(r.monthly)} strong />
              </>
            ) : (
              <>
                <Line label="Persentase biaya (asumsi)" value={formatPct(feePct, 1)} />
                <Line label="Total biaya tambahan" value={formatIDR(r.totalFees)} tone={r.totalFees ? "danger" : "muted"} />
                <Line label="Total tagihan" value={formatIDR(r.totalRepayment)} strong />
                <Line label="Dibayar hari ini" value={formatIDR(0)} tone="muted" />
                <Line label={`Jatuh tempo (${PAYLATER_DUE_DAYS} hari lagi)`} value={fmtDay(due)} />
              </>
            )}
          </dl>

          {method === "installment" ? (
            <p className="num mt-4 rounded-[var(--radius-control)] bg-bg px-3.5 py-3 text-[12.5px] leading-relaxed text-ink/80">
              Total bunga = {formatIDR(r.principal)} × {formatPct(ratePct, 1)} × {months} {eq(iRound.interest)} {formatIDR(r.totalInterest)}
              <br />
              Total pembayaran = {formatIDR(r.principal)} + {formatIDR(r.totalInterest)} = {formatIDR(r.totalRepayment)}
              <br />
              Cicilan per bulan = {formatIDR(r.totalRepayment)} ÷ {months} {eq(iRound.monthly)} {formatIDR(r.monthly)}
              {uneven ? (
                <>
                  <br />
                  <span className="text-muted">Dibulatkan ke rupiah. Pembayaran terakhir {formatIDR(last!.payment)} agar totalnya tepat.</span>
                </>
              ) : null}
            </p>
          ) : method === "paylater" ? (
            <p className="num mt-4 rounded-[var(--radius-control)] bg-bg px-3.5 py-3 text-[12.5px] leading-relaxed text-ink/80">
              Biaya Paylater = {formatIDR(r.principal)} × {formatPct(feePct, 1)} {eq(pRound.fee)} {formatIDR(r.totalFees)}
              <br />
              Total tagihan = {formatIDR(r.principal)} + {formatIDR(r.totalFees)} = {formatIDR(r.totalRepayment)}
              {pRound.fee ? (
                <>
                  <br />
                  <span className="text-muted">Biaya dibulatkan ke rupiah terdekat.</span>
                </>
              ) : null}
            </p>
          ) : null}

          <p className="mt-4 flex items-start gap-2 rounded-[var(--radius-control)] bg-orange-soft px-3.5 py-3 text-[13.5px] font-semibold leading-snug">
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
        </Swap>
      </div>
      <p className="mt-3 text-[12px] text-muted">
        {DISCLAIMER}{" "}
        {method !== "cash" ? (
          <Link href={method === "paylater" ? "/edukasi#paylater" : "/edukasi#cicilan"} className="link-underline">
            Pelajari {method === "paylater" ? "Paylater" : "cicilan"}
          </Link>
        ) : null}
      </p>
    </section>
  );
}
