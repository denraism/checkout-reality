"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, RotateCcw, Share2 } from "lucide-react";
import { resetSimulation, useAccount, useCart, useHydrated, useSim, type CheckoutSnapshot } from "@/lib/store";
import {
  basketStats,
  decidePersonality,
  personalities,
  recommendations,
  roast,
  taggedSplit,
  toBasket,
  type Basket,
} from "@/lib/copy";
import { cheaperAlternative } from "@/lib/data/catalog";
import { computeAll, methodMeta } from "@/lib/finance/scenarios";
import { futureValueLumpSum, futureValueOfSavings, monthsToSave, type ScenarioResult } from "@/lib/finance/calc";
import { formatDate, formatIDR, formatIDRCompact, formatNumber, formatPct, monthLabel } from "@/lib/finance/format";
import { downloadNodeAsPng, shareNodeAsPng } from "@/lib/download";
import { Button, ButtonLink, Container, CountUp, Eyebrow, Segmented, Slider, cx } from "./ui";
import { Struk, StrukRow } from "./struk";
import { Avatar } from "./avatar";
import { RealityCalendar } from "./illustrations";

export function ReportView() {
  const ready = useHydrated();
  const last = useSim((s) => s.last);
  if (!ready) {
    return (
      <Container className="py-16">
        <p className="display-lg">Laporan kenyataan</p>
        <p className="mt-3 text-muted">Menghitung hal-hal yang biasanya tidak mau kamu hitung…</p>
      </Container>
    );
  }
  if (!last) {
    return (
      <Container className="py-16 md:py-24">
        <Eyebrow>Financial reality check</Eyebrow>
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="display-lg mt-3 max-w-3xl">Belum ada laporan.</h1>
            <p className="mt-4 max-w-lg text-[1.05rem] text-muted">Belanja dulu, pilih cara bayar, lalu laporanmu muncul di sini.</p>
          </div>
          <RealityCalendar billMonths={3} className="h-auto w-full max-w-md lg:col-span-5" />
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/marketplace" size="lg">
            Mulai belanja
          </ButtonLink>
          <ButtonLink href="/edukasi" size="lg" variant="outline">
            Baca Financial Reality dulu
          </ButtonLink>
        </div>
      </Container>
    );
  }
  return <Report snap={last} />;
}

function Report({ snap }: { snap: CheckoutSnapshot }) {
  const basket = useMemo(() => toBasket(snap.lines), [snap.lines]);
  const all = useMemo(() => computeAll(basket.total, snap.settings), [basket.total, snap.settings]);
  const result = all[snap.method];
  const budget = snap.budgetBefore;
  const stats = basketStats(basket);
  const pid = decidePersonality({ basket, method: snap.method, result, budget, browseMs: snap.browseMs });
  const persona = personalities[pid];
  const roasts = roast({ basket, method: snap.method, result, budget });
  const recs = recommendations({ basket, method: snap.method, result, budget });
  const usedPct = budget > 0 ? (basket.total / budget) * 100 : null;
  const top = [...basket.items].sort((a, b) => b.product.price - a.product.price)[0];

  return (
    <>
      {/* Verdict */}
      <section className="border-b border-line">
        <Container className="grid items-end gap-10 pb-14 pt-10 md:pb-20 md:pt-16 lg:grid-cols-12">
          <div className="lg:col-span-8">
          <p className="text-[13px] text-muted">
            Laporan kenyataan · {formatDate(new Date(snap.at).toISOString())} · {methodMeta[snap.method].label}
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="display-xl mt-6 text-[clamp(3rem,7.5vw,7rem)] uppercase"
          >
            {persona.name}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="font-display mt-6 max-w-3xl text-[1.5rem] font-bold leading-[1.2] tracking-[-0.025em] md:text-[1.9rem]"
          >
            {persona.verdict}
          </motion.p>
          <p className="mt-4 max-w-2xl text-[15px] text-muted">
            {persona.detail} Bukan prestasi, bukan vonis.
          </p>
          <p className="mt-3 text-[13px] text-muted">
            Hasil simulasi dengan uang virtual. Ini bukan gambaran kondisi keuanganmu yang sebenarnya.
          </p>
          </div>
          <figure className="lg:col-span-4">
            <RealityCalendar billMonths={result.schedule.filter((r) => r.month >= 1 && r.month <= 12).length} className="h-auto w-full" />
            <figcaption className="mt-2 text-[12.5px] text-muted">
              {result.schedule.some((r) => r.month >= 1)
                ? "Kotak oranye: bulan yang sudah terisi tagihan dari belanja ini."
                : "Tidak ada tagihan bulan depan. Semua lunas hari ini."}
            </figcaption>
          </figure>
        </Container>
      </section>

      {/* Key numbers */}
      <section>
        <Container className="grid grid-cols-2 gap-px border-b border-line bg-line md:grid-cols-3 xl:grid-cols-6">
          <Metric label="Total belanja" value={<CountUp value={basket.total} />} />
          <Metric
            label="Budget yang terpakai"
            value={usedPct === null ? "–" : <CountUp value={usedPct} format={(n) => formatPct(n, 0)} />}
            note={`dari ${formatIDR(budget)} budget virtual`}
            tone={usedPct !== null && usedPct > 100 ? "danger" : undefined}
          />
          <Metric
            label="Sisa budget virtual"
            value={<CountUp value={snap.balanceAfter} />}
            note={snap.method === "cash" ? "setelah bayar tunai" : "belum termasuk tagihan nanti"}
            tone={snap.balanceAfter > 0 ? "success" : "danger"}
          />
          <Metric label="Jumlah barang" value={formatNumber(basket.count)} note={`${basket.items.length} jenis produk`} />
          <Metric
            label="Barang paling mahal"
            value={top ? formatIDR(top.product.price) : "–"}
            note={top ? `${top.product.brand} ${top.product.productName}` : undefined}
          />
          <Metric
            label="Total pembayaran"
            value={<CountUp value={result.totalRepayment} />}
            note={result.extraCost > 0 ? `+${formatIDR(result.extraCost)} bunga & biaya` : "tanpa biaya tambahan"}
            tone={result.extraCost > 0 ? "danger" : "success"}
          />
        </Container>
      </section>

      {/* Timeline */}
      <section className="py-16 md:py-24">
        <Container className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow>Debt timeline</Eyebrow>
            <h2 className="display-md mt-3">{snap.method === "cash" ? "Lunas hari ini." : "Bulan-bulan yang sudah punya pemilik."}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              {snap.method === "cash"
                ? "Bayar tunai berarti tidak ada tagihan yang menunggu di bulan berikutnya."
                : "Setiap batang adalah tagihan virtual dari belanja ini. Garis putus-putus adalah budget virtualmu sebagai pembanding."}
            </p>
            <TimelineSummary result={result} budget={budget} />
          </div>
          <div className="lg:col-span-8">
            <BillTimeline result={result} budget={budget} at={snap.at} />
          </div>
        </Container>
      </section>

      {/* Needs vs wants + roast */}
      <section className="border-y border-line bg-surface py-16 md:py-24">
        <Container className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>Needs vs wants</Eyebrow>
            <h2 className="display-md mt-3">Katanya butuh.</h2>
            <NeedsWants basket={basket} />
            <p className="mt-6 text-[12.5px] text-muted">Evaluasi di halaman ini memakai tanda Butuh/Pengen darimu. Barang yang belum ditandai memakai kategori katalog.</p>
          </div>
          <div className="lg:col-span-7">
            <Eyebrow>Roast my spending</Eyebrow>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {roasts.map((r, i) => (
                <motion.li
                  key={r}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                  className="font-display py-5 text-[1.2rem] font-semibold leading-snug tracking-[-0.02em] md:text-[1.35rem]"
                >
                  {r}
                </motion.li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      {/* Recommendations */}
      <section className="py-16 md:py-24">
        <Container>
          <Eyebrow>Yang bisa kamu lakukan</Eyebrow>
          <h2 className="display-md mt-3 max-w-2xl">Saran praktis, bukan ceramah.</h2>
          <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
            {recs.map((r) => (
              <div key={r.title} className="border-t border-ink pt-4">
                <h3 className="font-display text-lg font-bold tracking-[-0.02em]">{r.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{r.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-[12.5px] text-muted">Simulasi ini edukasi, bukan nasihat keuangan pribadi.</p>
        </Container>
      </section>

      {/* What if */}
      <section className="border-y border-line bg-surface py-16 md:py-24">
        <Container>
          <WhatIf total={basket.total} result={result} budget={budget} />
        </Container>
      </section>

      {/* Regret */}
      <section className="py-16 md:py-24">
        <Container>
          <Regret basket={basket} snap={snap} all={all} />
        </Container>
      </section>

      {/* Shareables */}
      <section className="border-t border-line bg-surface py-16 md:py-24">
        <Container className="grid gap-14 lg:grid-cols-2">
          <ReceiptGenerator basket={basket} result={result} snap={snap} personaName={persona.name} />
          <PersonalityCard
            personaName={persona.name}
            verdict={persona.verdict}
            total={basket.total}
            repayment={result.totalRepayment}
            wantsShare={stats.wantsShare}
            method={snap.method}
          />
        </Container>
      </section>

      <Outro />
    </>
  );
}

function Metric({
  label,
  value,
  note,
  tone,
  className,
}: {
  label: string;
  value: React.ReactNode;
  note?: string;
  tone?: "danger" | "success";
  className?: string;
}) {
  return (
    <div className={cx("bg-bg px-4 py-6 sm:px-6", className)}>
      <p className="text-[12.5px] text-muted">{label}</p>
      <p
        className={cx(
          "num mt-2 break-words text-[1.15rem] font-medium tracking-[-0.03em] sm:text-[1.4rem]",
          tone === "danger" && "text-danger",
          tone === "success" && "text-success",
        )}
      >
        {value}
      </p>
      {note ? <p className="mt-1 text-[12px] text-muted">{note}</p> : null}
    </div>
  );
}

// ───────────────────────────── Timeline

function BillTimeline({ result, budget, at }: { result: ScenarioResult; budget: number; at: number }) {
  const start = new Date(at);
  const last = result.schedule.reduce((m, r) => Math.max(m, r.month), 0);
  const length = Math.min(37, Math.max(last + 1, 6));
  const data = Array.from({ length }, (_, month) => ({
    label: month === 0 ? "Hari ini" : monthLabel(start, month),
    tagihan: result.schedule.filter((r) => r.month === month).reduce((a, r) => a + r.payment, 0),
    budget,
  }));
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EAE7E1" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#77736E" }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={18} />
          <YAxis
            tickFormatter={(v) => formatIDRCompact(v)}
            tick={{ fontSize: 11, fill: "#77736E", fontFamily: "var(--font-mono)" }}
            axisLine={false}
            tickLine={false}
            width={72}
          />
          <Tooltip
            cursor={{ fill: "rgba(36,36,36,0.04)" }}
            contentStyle={{ borderRadius: 8, border: "1px solid #EAE7E1", fontSize: 12 }}
            formatter={(v, n) => [formatIDR(Number(v)), n === "tagihan" ? "Tagihan virtual" : "Budget virtual"]}
          />
          <Bar dataKey="tagihan" fill="#F47745" radius={[3, 3, 0, 0]} />
          <Line dataKey="budget" stroke="#242424" strokeDasharray="5 4" dot={false} strokeWidth={1.5} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function TimelineSummary({ result, budget }: { result: ScenarioResult; budget: number }) {
  const future = result.schedule.filter((r) => r.month >= 1);
  const lastDue = future.reduce((m, r) => Math.max(m, r.month), 0);
  const total = future.reduce((a, r) => a + r.payment, 0);
  const overMonths = future.filter((r) => r.payment > budget).length;
  return (
    <dl className="mt-8 space-y-3 text-[14px]">
      <div className="flex justify-between gap-4 border-t border-line pt-3">
        <dt className="text-muted">Tagihan nanti</dt>
        <dd className={cx("num", total > 0 ? "text-danger" : "text-success")}>{formatIDR(total)}</dd>
      </div>
      <div className="flex justify-between gap-4 border-t border-line pt-3">
        <dt className="text-muted">Bulan terakhir ada tagihan</dt>
        <dd className="num">{lastDue === 0 ? "Tidak ada" : `${lastDue} bulan lagi`}</dd>
      </div>
      {future.length ? (
        <div className="flex justify-between gap-4 border-t border-line pt-3">
          <dt className="text-muted">Tagihan lebih besar dari budget</dt>
          <dd className={cx("num", overMonths > 0 ? "text-danger" : "text-success")}>{overMonths} bulan</dd>
        </div>
      ) : null}
    </dl>
  );
}

// ───────────────────────────── Needs vs wants (the visitor's own labels)

function NeedsWants({ basket }: { basket: Basket }) {
  const tagLastLine = useSim((s) => s.tagLastLine);
  const split = taggedSplit(basket);
  const data = [
    { name: "Pengen", value: split.pengen, color: "#F47745" },
    { name: "Butuh", value: split.butuh, color: "#4C9873" },
    { name: "Belum ditandai", value: split.untagged, color: "#D9D5CD" },
  ].filter((d) => d.value > 0);
  return (
    <div className="mt-6">
      {split.taggedCount === 0 ? (
        <p className="text-[14.5px] text-muted">Tandai tiap barang: kamu butuh, atau cuma pengen? Grafiknya muncul setelah kamu menandai.</p>
      ) : (
        <div className="flex items-center gap-6">
          <div className="h-[150px] w-[150px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" innerRadius={44} outerRadius={70} paddingAngle={2} stroke="none">
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatIDR(Number(v))} contentStyle={{ borderRadius: 8, border: "1px solid #EAE7E1", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2 text-[14px]">
            {data.map((d) => (
              <li key={d.name} className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                <span className="w-28">{d.name}</span>
                <span className="num text-muted">{formatPct((d.value / (basket.total || 1)) * 100, 0)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {basket.items.map(({ product, tag }) => (
          <li key={product.productId} className="flex items-center justify-between gap-3 py-2.5">
            <span className="min-w-0 truncate text-[13.5px]">
              {product.brand} {product.productName}
            </span>
            <Segmented
              label={`Tandai ${product.productName}`}
              value={tag ?? "none"}
              onChange={(v) => tagLastLine(product.productId, v === "none" || v === tag ? undefined : v)}
              options={[
                { value: "butuh", label: "Butuh" },
                { value: "pengen", label: "Pengen" },
              ]}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

// ───────────────────────────── What if

function WhatIf({ total, result, budget }: { total: number; result: ScenarioResult; budget: number }) {
  const [mode, setMode] = useState<"bulanan" | "sekaligus">(result.months > 0 ? "bulanan" : "sekaligus");
  const [rate, setRate] = useState(4);
  const [months, setMonths] = useState(result.months > 0 ? result.months : 12);
  const monthly = result.months > 0 ? result.monthly : Math.round(total / 12);
  const fv = mode === "bulanan" ? futureValueOfSavings(monthly, months, rate) : futureValueLumpSum(total, months, rate);
  const deposited = mode === "bulanan" ? monthly * months : total;
  const saveTo = monthsToSave(total, budget);
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Eyebrow>What if calculator</Eyebrow>
        <h2 className="display-md mt-3">Kalau uangnya ditabung, bukan dibelanjakan.</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Imbal hasil di sini asumsi sederhana, bukan janji produk investasi mana pun.
        </p>
        <div className="mt-8 space-y-6">
          <Segmented
            label="Cara menabung"
            value={mode}
            onChange={setMode}
            options={[
              { value: "bulanan", label: "Setara cicilan / bulan" },
              { value: "sekaligus", label: "Total belanja, sekaligus" },
            ]}
          />
          <Slider id="wi-rate" label="Asumsi imbal hasil per tahun" value={rate} min={0} max={8} step={0.5} display={formatPct(rate, 1)} onChange={setRate} />
          <Slider id="wi-months" label="Lama menabung" value={months} min={1} max={60} step={1} display={`${months} bulan`} onChange={setMonths} />
        </div>
      </div>
      <div className="lg:col-span-7">
        <div className="rounded-[var(--radius-panel)] border border-line bg-bg p-6 md:p-8">
          <p className="text-[13px] text-muted">
            {mode === "bulanan"
              ? `Menabung ${formatIDR(monthly)} tiap bulan selama ${months} bulan`
              : `Menyimpan ${formatIDR(total)} sekarang selama ${months} bulan`}
          </p>
          <p className="num mt-3 text-[2.4rem] font-medium tracking-[-0.04em] text-success md:text-[3rem]">{formatIDR(fv)}</p>
          <p className="num mt-1 text-[13px] text-muted">
            Uang yang kamu setor {formatIDR(deposited)}, hasil asumsi {formatIDR(fv - deposited)}.
          </p>
          <hr className="my-6 border-line" />
          <dl className="space-y-3 text-[14px]">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Biaya tambahan cara bayarmu</dt>
              <dd className="num text-danger">{formatIDR(result.extraCost)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Kalau menabung sebesar budget virtualmu tiap bulan</dt>
              <dd className="num">{Number.isFinite(saveTo) ? `${saveTo} bulan sampai bisa bayar tunai` : "Budget virtual Rp0"}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────────── Regret button

type Choice = "keep" | "cancel" | "swap";

function Regret({ basket, snap, all }: { basket: Basket; snap: CheckoutSnapshot; all: ReturnType<typeof computeAll> }) {
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const items = basket.items.map((it) => ({ ...it, alt: cheaperAlternative(it.product) }));
  const newTotal = items.reduce((sum, it) => {
    const c = choices[it.product.productId] ?? "keep";
    if (c === "cancel") return sum;
    if (c === "swap" && it.alt) return sum + it.alt.price * it.qty;
    return sum + it.subtotal;
  }, 0);
  const after = computeAll(newTotal, snap.settings)[snap.method];
  const before = all[snap.method];
  const saved = before.totalRepayment - after.totalRepayment;

  return (
    <div>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <Eyebrow>The regret button</Eyebrow>
          <h2 className="display-md mt-3 max-w-2xl">Mundur sebentar. Ini gratis, tidak seperti biaya cicilannya.</h2>
        </div>
        <Button size="lg" variant={open ? "outline" : "accent"} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Tutup" : "Saya menyesal"}
        </Button>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-10 grid gap-10 lg:grid-cols-12">
              <ul className="divide-y divide-line border-y border-line lg:col-span-8">
                {items.map(({ product, qty, subtotal, alt }) => {
                  const c = choices[product.productId] ?? "keep";
                  return (
                    <li key={product.productId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className={cx("min-w-0", c === "cancel" && "text-muted line-through")}>
                        <p className="text-[14.5px] font-semibold">
                          {qty > 1 ? `${qty}× ` : ""}
                          {product.brand} {product.productName}
                        </p>
                        <p className="num text-[12.5px] text-muted">
                          {formatIDR(subtotal)}
                          {c === "swap" && alt ? ` → ${alt.brand} ${alt.productName} ${formatIDR(alt.price * qty)}` : ""}
                        </p>
                      </div>
                      <Segmented
                        label={`Pilihan untuk ${product.productName}`}
                        value={c}
                        onChange={(v) => setChoices({ ...choices, [product.productId]: v })}
                        options={[
                          { value: "keep", label: "Tetap" },
                          ...(alt ? [{ value: "swap" as Choice, label: "Lebih murah" }] : []),
                          { value: "cancel", label: "Batal" },
                        ]}
                      />
                    </li>
                  );
                })}
              </ul>
              <div className="lg:col-span-4">
                <div className="rounded-[var(--radius-panel)] border border-line bg-surface p-6">
                  <p className="text-[13px] text-muted">Total pembayaran baru ({methodMeta[snap.method].short})</p>
                  <p className="num mt-2 text-[1.8rem] font-medium tracking-[-0.03em]">{formatIDR(after.totalRepayment)}</p>
                  <p className="num mt-1 text-[13px] text-muted">sebelumnya {formatIDR(before.totalRepayment)}</p>
                  <p className={cx("num mt-5 text-[1.1rem] font-semibold", saved > 0 ? "text-success" : "text-muted")}>
                    {saved > 0 ? `Hemat ${formatIDR(saved)}` : "Belum ada yang berubah"}
                  </p>
                  {after.monthly > 0 && snap.method !== "cash" ? (
                    <p className="num mt-1 text-[13px] text-muted">
                      Cicilan {formatIDR(after.monthly)}/bulan, sebelumnya {formatIDR(before.monthly)}
                    </p>
                  ) : null}
                  <p className="mt-5 text-[12.5px] text-muted">
                    “Lebih murah” memilih produk sejenis termurah dari katalog ini (HP dengan HP, sepatu dengan sepatu). Bukan
                    rekomendasi merek.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

// ───────────────────────────── Receipt generator

function ReceiptGenerator({
  basket,
  result,
  snap,
  personaName,
}: {
  basket: Basket;
  result: ScenarioResult;
  snap: CheckoutSnapshot;
  personaName: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<string>("");
  return (
    <div>
      <Eyebrow>Receipt generator</Eyebrow>
      <h2 className="display-sm mt-2">Struk Kenyataan</h2>
      <p className="mt-2 text-[14px] text-muted">Struk fiktif lengkap dengan komentar. Bukan bukti transaksi.</p>
      <div className="mt-6 max-w-[380px]">
        <div ref={ref} className="bg-bg p-4">
          <Struk
            title="STRUK KENYATAAN"
            subtitle={`No. CR-${String(snap.at).slice(-8)} · FIKTIF`}
            footer={
              <div className="space-y-1 text-center text-[11px] text-muted">
                <p>{personaName}</p>
                <p>Barang tidak dikirim. Penyesalan dikirim tepat waktu.</p>
                <p>Simulasi edukasi · bukan transaksi sungguhan</p>
              </div>
            }
          >
            <div className="space-y-3">
              {basket.items.map(({ product, qty, subtotal }) => (
                <div key={product.productId}>
                  <StrukRow
                    label={
                      <span className="block truncate">
                        {qty > 1 ? `${qty}× ` : ""}
                        {product.brand} {product.productName}
                      </span>
                    }
                    value={formatIDR(subtotal).replace("Rp", "")}
                  />
                  <p className="text-[10.5px] italic leading-snug text-muted">“{product.sarcasticDescription}”</p>
                </div>
              ))}
            </div>
            <hr className="struk-rule my-4" />
            <div className="space-y-1">
              <StrukRow label="Subtotal" value={formatIDR(basket.total)} />
              <StrukRow label="Bunga & biaya" value={formatIDR(result.extraCost)} tone={result.extraCost ? "danger" : undefined} />
              <StrukRow label="TOTAL" value={formatIDR(result.totalRepayment)} strong />
              <StrukRow label="Metode" value={methodMeta[snap.method].label} tone="muted" />
            </div>
          </Struk>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button
          variant="outline"
          onClick={async () => {
            if (!ref.current) return;
            setStatus("Membuat gambar…");
            try {
              await downloadNodeAsPng(ref.current, "struk-kenyataan.png");
              setStatus("Tersimpan sebagai struk-kenyataan.png");
            } catch {
              setStatus("Gagal membuat gambar. Coba screenshot manual.");
            }
          }}
        >
          <Download className="h-4 w-4" /> Unduh struk
        </Button>
        <span className="text-[12.5px] text-muted" aria-live="polite">
          {status}
        </span>
      </div>
    </div>
  );
}

// ───────────────────────────── Personality card

function PersonalityCard({
  personaName,
  verdict,
  total,
  repayment,
  wantsShare,
  method,
}: {
  personaName: string;
  verdict: string;
  total: number;
  repayment: number;
  wantsShare: number;
  method: CheckoutSnapshot["method"];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("");
  const session = useAccount((s) => s.session);
  const card = useAccount((s) => (s.session ? s.cards[s.session] : undefined));
  const name = card?.nickname || session || "Calon Sultan Anonim";
  return (
    <div>
      <Eyebrow>Financial personality card</Eyebrow>
      <h2 className="display-sm mt-2">Kartu untuk dibagikan</h2>
      <p className="mt-2 text-[14px] text-muted">Yang dibagikan cuma kepribadian belanja simulasimu.</p>
      <div className="mt-6 max-w-[420px]">
        <div ref={ref} className="bg-bg p-4">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-ink p-7 text-white">
            <div className="flex items-center justify-between">
              <span className="font-display text-[11px] font-extrabold uppercase leading-[0.95]">
                Checkout
                <br />
                Reality
              </span>
              <span className="num text-[10.5px] text-white/50">FINANCIAL PERSONALITY</span>
            </div>
            <div className="mt-8 flex items-center gap-3">
              <Avatar index={card?.avatar ?? 5} className="h-11 w-11" />
              <span className="text-[14px] font-semibold">{name}</span>
            </div>
            <p className="font-display mt-6 text-[2.2rem] font-extrabold uppercase leading-[0.92] tracking-[-0.04em] text-orange">
              {personaName}
            </p>
            <p className="mt-4 text-[13px] leading-snug text-white/75">{verdict}</p>
            <div className="num absolute inset-x-7 bottom-7 grid grid-cols-3 gap-3 border-t border-white/15 pt-4 text-[10.5px]">
              <div>
                <p className="text-white/50">BELANJA</p>
                <p className="mt-1 text-[12.5px]">{formatIDRCompact(total)}</p>
              </div>
              <div>
                <p className="text-white/50">DIBAYAR</p>
                <p className="mt-1 text-[12.5px]">{formatIDRCompact(repayment)}</p>
              </div>
              <div>
                <p className="text-white/50">KEINGINAN</p>
                <p className="mt-1 text-[12.5px]">{formatPct(wantsShare * 100, 0)}</p>
              </div>
            </div>
            <span className="num absolute right-7 top-[44%] rotate-90 text-[9px] text-white/30">{methodMeta[method].label.toUpperCase()}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          onClick={async () => {
            if (!ref.current) return;
            setStatus("Menyiapkan kartu…");
            try {
              const r = await shareNodeAsPng(ref.current, "kepribadian-belanja.png", `Kepribadian belanjaku: ${personaName}. Cek punyamu di Checkout Reality.`);
              setStatus(r === "shared" ? "Dibagikan." : "Tersimpan sebagai kepribadian-belanja.png");
            } catch {
              setStatus("Batal atau gagal. Coba unduh.");
            }
          }}
        >
          <Share2 className="h-4 w-4" /> Bagikan kartu
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            if (!ref.current) return;
            try {
              await downloadNodeAsPng(ref.current, "kepribadian-belanja.png");
              setStatus("Tersimpan sebagai kepribadian-belanja.png");
            } catch {
              setStatus("Gagal membuat gambar. Coba screenshot manual.");
            }
          }}
        >
          <Download className="h-4 w-4" /> Unduh
        </Button>
        <span className="text-[12.5px] text-muted" aria-live="polite">
          {status}
        </span>
      </div>
    </div>
  );
}

function Outro() {
  const router = useRouter();
  const replaceAll = useCart((s) => s.replaceAll);
  const last = useSim((s) => s.last);
  return (
    <section className="py-20 md:py-28">
      <Container>
        <p className="display-lg max-w-4xl">Mungkin gue perlu mikir dua kali sebelum checkout.</p>
        <p className="mt-5 max-w-xl text-[1.05rem] text-muted">Itu kesimpulan yang bagus. Mau coba skenario lain?</p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Button
            size="lg"
            onClick={() => {
              if (last) replaceAll(last.lines.map((l) => ({ ...l, addedAt: Date.now() })));
              router.push("/checkout");
            }}
          >
            Ulangi dengan cara bayar lain
          </Button>
          <ButtonLink href="/leaderboard" size="lg" variant="outline">
            Lihat Flex Leaderboard
          </ButtonLink>
          <ButtonLink href="/edukasi" size="lg" variant="ghost">
            Pelajari Financial Reality
          </ButtonLink>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              resetSimulation();
              router.push("/marketplace");
            }}
          >
            <RotateCcw className="h-4 w-4" /> Reset simulasi
          </Button>
        </div>
      </Container>
    </section>
  );
}
