"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Download, RotateCcw, Share2 } from "lucide-react";
import { resetSimulation, useAccount, useCart, useHydrated, useSim, type CheckoutSnapshot } from "@/lib/store";
import { basketStats, categorySpend, evaluation, lessons, taggedSplit, toBasket, type Basket, type ReportInput } from "@/lib/copy";
import { cheaperAlternative } from "@/lib/data/catalog";
import { comparison, computeAll, methodMeta, paylaterDueDate } from "@/lib/finance/scenarios";
import type { ScenarioResult } from "@/lib/finance/calc";
import { formatDate, formatIDR, formatIDRCompact, formatNumber, formatPct, monthLabel } from "@/lib/finance/format";
import { downloadNodeAsPng, shareNodeAsPng } from "@/lib/download";
import { Button, ButtonLink, Container, CountUp, Eyebrow, Segmented, cx } from "./ui";
import { Struk, StrukRow } from "./struk";
import { Avatar } from "./avatar";
import { RealityCalendar } from "./illustrations";

export function ReportView() {
  const ready = useHydrated();
  const last = useSim((s) => s.last);
  if (!ready) {
    return (
      <Container className="py-16">
        <p className="display-lg">Hasil simulasi</p>
        <p className="mt-3 text-muted">Menyusun hasil belanja simulasimu…</p>
      </Container>
    );
  }
  if (!last) {
    return (
      <Container className="py-16 md:py-24">
        <Eyebrow>Financial Reality Check</Eyebrow>
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="display-lg mt-3 max-w-3xl">Belum ada hasil simulasi.</h1>
            <p className="mt-4 max-w-lg text-[1.05rem] text-muted">
              Pilih barang, checkout dengan salah satu cara bayar, lalu hasilnya muncul di sini. Semua memakai uang virtual.
            </p>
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
  const months = snap.settings.installment.months;
  const at = new Date(snap.at);
  const lastDue =
    snap.method === "installment"
      ? monthLabel(at, months)
      : snap.method === "paylater"
        ? formatDate(paylaterDueDate(at).toISOString())
        : undefined;
  const input: ReportInput = { basket, method: snap.method, result, budget, months, lastDue };
  const sentences = evaluation(input);
  const lessonList = lessons(input);
  const usedPct = budget > 0 ? (basket.total / budget) * 100 : 0;
  const top = [...basket.items].sort((a, b) => b.product.price - a.product.price)[0];
  const methodLabel =
    snap.method === "installment"
      ? `Cicilan ${months} bln${snap.settings.installment.withInterest ? ", bunga simulasi" : ", 0%"}`
      : methodMeta[snap.method].label;

  return (
    <>
      {/* Hasil simulasi */}
      <section className="border-b border-line">
        <Container className="grid items-end gap-10 pb-14 pt-10 md:pb-20 md:pt-16 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="text-[13px] text-muted">
              Financial Reality Check · {formatDate(at.toISOString())} · {methodLabel}
            </p>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="display-lg mt-5 max-w-3xl"
            >
              Hasil Simulasi Belanja Kamu
            </motion.h1>
            <ul className="mt-7 max-w-3xl space-y-3">
              {sentences.map((t, i) => (
                <motion.li
                  key={t}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.25 + i * 0.12 }}
                  className="font-display flex gap-3 text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] md:text-[1.35rem]"
                >
                  <span className="num mt-1.5 shrink-0 text-[12px] font-normal text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <span>{t}</span>
                </motion.li>
              ))}
            </ul>
            <p className="mt-6 text-[13px] text-muted">
              Hasil ini berasal dari simulasi dengan uang virtual. Ini bukan gambaran kondisi keuanganmu yang sebenarnya.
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

      {/* Ringkasan */}
      <section aria-label="Ringkasan">
        <Container className="grid grid-cols-2 gap-px border-b border-line bg-line md:grid-cols-4">
          <Metric label="Total belanja" value={<CountUp value={basket.total} />} />
          <Metric label="Budget awal" value={formatIDR(budget)} note="uang virtual" />
          <Metric
            label="Sisa budget"
            value={<CountUp value={snap.balanceAfter} />}
            note={snap.method === "cash" ? "setelah bayar langsung" : "belum dikurangi tagihan nanti"}
            tone={snap.balanceAfter > 0 ? "success" : "danger"}
          />
          <Metric
            label="Budget terpakai"
            value={<CountUp value={usedPct} format={(n) => formatPct(n, 0)} />}
            note={usedPct > 100 ? "melewati budget simulasi" : "dari budget simulasi"}
            tone={usedPct > 100 ? "danger" : undefined}
          />
          <Metric label="Jumlah barang" value={formatNumber(basket.count)} note={`${basket.items.length} jenis produk`} />
          <Metric
            label="Barang paling mahal"
            value={top ? formatIDR(top.product.price) : "–"}
            note={top ? `${top.product.brand} ${top.product.productName}` : undefined}
          />
          <Metric label="Metode pembayaran" value={<span className="font-sans text-[1rem] font-semibold tracking-normal sm:text-[1.1rem]">{methodLabel}</span>} />
          <Metric
            label="Total pembayaran"
            value={<CountUp value={result.totalRepayment} />}
            note={result.extraCost > 0 ? `+${formatIDR(result.extraCost)} bunga & biaya` : "tanpa biaya tambahan"}
            tone={result.extraCost > 0 ? "danger" : "success"}
          />
        </Container>
      </section>

      {/* Perbandingan metode */}
      <section className="py-16 md:py-24">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>Perbandingan cara bayar</Eyebrow>
            <h2 className="display-md mt-3">Barangnya sama. Totalnya berbeda.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Keranjang yang sama, dihitung dengan setiap cara bayar di simulasi ini. Bunga dan biaya memakai asumsi hipotetis.
            </p>
            {snap.method !== "cash" ? <Bills result={result} at={at} paylater={snap.method === "paylater"} /> : null}
          </div>
          <div className="lg:col-span-7">
            <MethodComparison total={basket.total} months={months} snap={snap} />
          </div>
        </Container>
      </section>

      {/* Needs vs wants + spending insight */}
      <section className="border-y border-line bg-surface py-16 md:py-24">
        <Container className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>Needs vs Wants</Eyebrow>
            <h2 className="display-md mt-3">Butuh, atau pengen?</h2>
            <NeedsWants basket={basket} />
            <p className="mt-6 text-[12.5px] text-muted">
              Memakai tanda Butuh/Pengen darimu. Barang yang belum ditandai memakai kategori katalog.
            </p>
          </div>
          <div className="lg:col-span-7">
            <Eyebrow>Spending Insight</Eyebrow>
            <h2 className="display-md mt-3">Ke mana budget-nya pergi.</h2>
            <SpendingInsight basket={basket} />
          </div>
        </Container>
      </section>

      {/* Evaluasi ulang */}
      <section className="py-16 md:py-24">
        <Container>
          <Rethink basket={basket} snap={snap} result={result} />
        </Container>
      </section>

      {/* Financial lesson */}
      <section className="border-t border-line py-16 md:py-24">
        <Container>
          <Eyebrow>Financial Lesson</Eyebrow>
          <h2 className="display-md mt-3 max-w-2xl">Yang bisa dibawa dari simulasi ini.</h2>
          <ol className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {lessonList.map((r, i) => (
              <li key={r.title} className="border-t border-ink pt-4">
                <span className="num text-[12px] text-muted">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display mt-2 text-lg font-bold leading-snug tracking-[-0.02em]">{r.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{r.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-[12.5px] text-muted">Simulasi ini untuk edukasi, bukan nasihat keuangan pribadi.</p>
        </Container>
      </section>

      {/* Shareables */}
      <section className="border-t border-line bg-surface py-16 md:py-24">
        <Container className="grid gap-14 lg:grid-cols-2">
          <ReceiptGenerator basket={basket} result={result} snap={snap} methodLabel={methodLabel} />
          <ResultCard total={basket.total} repayment={result.totalRepayment} usedPct={usedPct} wantsShare={basketStats(basket).wantsShare} methodLabel={methodLabel} />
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

// ───────────────────────────── Method comparison

function MethodComparison({ total, months, snap }: { total: number; months: CheckoutSnapshot["settings"]["installment"]["months"]; snap: CheckoutSnapshot }) {
  const rows = comparison(total, months);
  const chosen =
    snap.method === "installment" ? (snap.settings.installment.withInterest ? "installment-i" : "installment-0") : snap.method;
  const max = Math.max(...rows.map((r) => r.result.totalRepayment), 1);
  const cash = rows[0].result.totalRepayment;
  const mine = rows.find((r) => r.key === chosen) ?? rows[0];
  const diff = mine.result.totalRepayment - cash;
  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map((r) => {
          const extra = r.result.totalRepayment - cash;
          const isMine = r.key === chosen;
          return (
            <li key={r.key} className={cx("py-4", isMine && "bg-bg")}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
                <span className="text-[14.5px] font-semibold">
                  {r.label}
                  {isMine ? <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">Pilihanmu</span> : null}
                </span>
                <span className="num text-[14.5px]">
                  {formatIDR(r.result.totalRepayment)}
                  <span className={cx("ml-2 text-[12.5px]", extra > 0 ? "text-danger" : "text-muted")}>
                    {extra > 0 ? `+${formatIDR(extra)}` : "±Rp0"}
                  </span>
                </span>
              </div>
              <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-plate" aria-hidden>
                <span className={cx("h-full", isMine ? "bg-ink" : "bg-line-strong")} style={{ width: `${(r.result.principal / max) * 100}%` }} />
                <span className="h-full bg-orange" style={{ width: `${(r.result.extraCost / max) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-[15px]">
        {diff > 0 ? (
          <>
            Dengan cara bayar pilihanmu, kamu membayar <span className="num font-semibold text-danger">{formatIDR(diff)}</span> lebih banyak
            dibanding bayar langsung.
          </>
        ) : (
          "Cara bayar pilihanmu tidak menambah biaya dibanding bayar langsung."
        )}
      </p>
      <p className="mt-2 text-[12.5px] text-muted">Abu-abu: harga barang. Oranye: bunga dan biaya simulasi.</p>
    </div>
  );
}

function Bills({ result, at, paylater }: { result: ScenarioResult; at: Date; paylater: boolean }) {
  const future = result.schedule.filter((r) => r.month >= 1);
  if (!future.length) return null;
  const shown = future.slice(0, 6);
  const total = future.reduce((a, r) => a + r.payment, 0);
  return (
    <div className="mt-8">
      <p className="text-[13px] font-semibold">Tagihan yang menunggu</p>
      <ul className="mt-3 divide-y divide-line border-y border-line text-[14px]">
        {shown.map((r) => (
          <li key={r.month} className="flex justify-between gap-4 py-2.5">
            <span className="text-muted">{paylater ? formatDate(paylaterDueDate(at).toISOString()) : monthLabel(at, r.month)}</span>
            <span className="num">{formatIDR(r.payment)}</span>
          </li>
        ))}
        {future.length > shown.length ? (
          <li className="py-2.5 text-[13px] text-muted">dan {future.length - shown.length} tagihan lagi</li>
        ) : null}
      </ul>
      <p className="mt-3 flex justify-between text-[14px]">
        <span className="text-muted">Total tagihan nanti</span>
        <span className="num font-semibold text-danger">{formatIDR(total)}</span>
      </p>
    </div>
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

// ───────────────────────────── Spending insight

function SpendingInsight({ basket }: { basket: Basket }) {
  const cats = categorySpend(basket);
  const reflections = useSim((s) => s.reflections);
  const scopes = new Set([...basket.items.map((i) => i.product.productId), "cart"]);
  let considered = 0;
  let impulse = 0;
  for (const [key, answers] of Object.entries(reflections)) {
    if (!scopes.has(key.split("::")[0])) continue;
    for (const a of answers) {
      if (a === 0) considered++;
      else if (a === 1) impulse++;
    }
  }
  const answered = considered + impulse;
  const top = [...basket.items].sort((a, b) => b.subtotal - a.subtotal)[0];
  const topShare = top && basket.total ? top.subtotal / basket.total : 0;

  return (
    <div className="mt-6 space-y-8">
      <ul className="space-y-3">
        {cats.map((c) => (
          <li key={c.id}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]">
              <span>{c.label}</span>
              <span className="num text-muted">
                {formatIDR(c.amount)} · {formatPct(c.share * 100, 0)}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-plate" aria-hidden>
              <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.max(2, c.share * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>

      <dl className="grid gap-px overflow-hidden rounded-[var(--radius-panel)] border border-line bg-line sm:grid-cols-2">
        {top && basket.items.length > 1 ? (
          <div className="bg-bg p-4">
            <dt className="text-[12.5px] text-muted">Barang dengan porsi terbesar</dt>
            <dd className="mt-1 text-[14.5px]">
              <span className="font-semibold">{top.product.productName}</span> menyumbang {formatPct(topShare * 100, 0)} dari total belanja.
            </dd>
          </div>
        ) : null}
        <div className={cx("bg-bg p-4", !(top && basket.items.length > 1) && "sm:col-span-2")}>
          <dt className="text-[12.5px] text-muted">Dari Cek realita</dt>
          <dd className="mt-1 text-[14.5px]">
            {answered === 0 ? (
              "Kamu belum menjawab pertanyaan Cek realita. Coba jawab di halaman produk sebelum checkout berikutnya."
            ) : (
              <>
                Dari {answered} jawaban, <span className="font-semibold text-success">{considered}</span> menunjukkan keputusan yang sudah
                dipikirkan dan <span className="font-semibold text-orange-deep">{impulse}</span> mengarah ke keinginan sesaat.
              </>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}

// ───────────────────────────── Rethink the basket

type Choice = "keep" | "cancel" | "swap";

function Rethink({ basket, snap, result }: { basket: Basket; snap: CheckoutSnapshot; result: ScenarioResult }) {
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
  const saved = result.totalRepayment - after.totalRepayment;
  const budget = snap.budgetBefore;

  return (
    <div>
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <Eyebrow>Evaluasi ulang</Eyebrow>
          <h2 className="display-md mt-3 max-w-2xl">Kalau dipikir ulang, mana yang tetap?</h2>
          <p className="mt-3 max-w-xl text-[15px] text-muted">Pilih tetap, ganti yang lebih murah, atau batal. Lihat bagaimana totalnya berubah.</p>
        </div>
        <Button size="lg" variant={open ? "outline" : "accent"} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Tutup" : "Evaluasi keranjang"}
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
                  <p className="num mt-1 text-[13px] text-muted">sebelumnya {formatIDR(result.totalRepayment)}</p>
                  <p className={cx("num mt-5 text-[1.1rem] font-semibold", saved > 0 ? "text-success" : "text-muted")}>
                    {saved > 0 ? `Lebih hemat ${formatIDR(saved)}` : "Belum ada yang berubah"}
                  </p>
                  {budget > 0 ? (
                    <p className={cx("mt-1 text-[13px]", newTotal <= budget ? "text-success" : "text-muted")}>
                      {newTotal <= budget ? "Sekarang masuk budget simulasi." : `Masih ${formatIDR(newTotal - budget)} di atas budget simulasi.`}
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

// ───────────────────────────── Receipt

function ReceiptGenerator({
  basket,
  result,
  snap,
  methodLabel,
}: {
  basket: Basket;
  result: ScenarioResult;
  snap: CheckoutSnapshot;
  methodLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<string>("");
  return (
    <div>
      <Eyebrow>Struk simulasi</Eyebrow>
      <h2 className="display-sm mt-2">Struk Kenyataan</h2>
      <p className="mt-2 text-[14px] text-muted">Struk fiktif dari simulasi ini. Bukan bukti transaksi.</p>
      <div className="mt-6 max-w-[380px]">
        <div ref={ref} className="bg-bg p-4">
          <Struk
            title="STRUK KENYATAAN"
            subtitle={`No. CR-${String(snap.at).slice(-8)} · FIKTIF`}
            footer={
              <div className="space-y-1 text-center text-[11px] text-muted">
                <p>Your Cart. Your Choice. Your Consequences.</p>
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
              <StrukRow label="Metode" value={methodLabel} tone="muted" />
              <StrukRow label="Budget virtual" value={`${formatIDR(snap.budgetBefore)} → ${formatIDR(snap.balanceAfter)}`} tone="muted" />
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

// ───────────────────────────── Shareable result card (numbers only, no labels)

function ResultCard({
  total,
  repayment,
  usedPct,
  wantsShare,
  methodLabel,
}: {
  total: number;
  repayment: number;
  usedPct: number;
  wantsShare: number;
  methodLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("");
  const card = useAccount((s) => (s.session ? s.cards[s.session] : undefined));
  return (
    <div>
      <Eyebrow>Kartu hasil</Eyebrow>
      <h2 className="display-sm mt-2">Kartu untuk dibagikan</h2>
      <p className="mt-2 text-[14px] text-muted">Isinya hanya angka dari simulasi ini. Tidak ada data pribadi.</p>
      <div className="mt-6 max-w-[420px]">
        <div ref={ref} className="bg-bg p-4">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[18px] bg-ink p-7 text-white">
            <div className="flex items-center justify-between">
              <span className="font-display text-[11px] font-extrabold uppercase leading-[0.95]">
                Checkout
                <br />
                Reality
              </span>
              <span className="num text-[10.5px] text-white/50">HASIL SIMULASI</span>
            </div>
            {card?.nickname ? (
              <div className="mt-7 flex items-center gap-3">
                <Avatar index={card.avatar ?? 5} className="h-10 w-10" />
                <span className="text-[14px] font-semibold">{card.nickname}</span>
              </div>
            ) : null}
            <p className="num mt-8 text-[11px] text-white/50">BUDGET TERPAKAI</p>
            <p className="font-display text-[4rem] font-extrabold leading-none tracking-[-0.05em] text-orange">{formatPct(usedPct, 0)}</p>
            <p className="mt-4 max-w-[16rem] text-[13px] leading-snug text-white/75">Your Cart. Your Choice. Your Consequences.</p>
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
            <span className="num absolute right-7 top-[46%] origin-right rotate-90 text-[9px] text-white/30">{methodLabel.toUpperCase()}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          onClick={async () => {
            if (!ref.current) return;
            setStatus("Menyiapkan kartu…");
            try {
              const r = await shareNodeAsPng(ref.current, "hasil-simulasi.png", "Hasil simulasi belanjaku di Checkout Reality.");
              setStatus(r === "shared" ? "Dibagikan." : "Tersimpan sebagai hasil-simulasi.png");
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
              await downloadNodeAsPng(ref.current, "hasil-simulasi.png");
              setStatus("Tersimpan sebagai hasil-simulasi.png");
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
        <p className="display-lg max-w-4xl">Belanja adalah pilihan. Setiap pilihan memiliki konsekuensi.</p>
        <p className="mt-5 max-w-xl text-[1.05rem] text-muted">Coba keranjang yang sama dengan cara bayar lain, atau mulai dari awal.</p>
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
          <ButtonLink href="/edukasi" size="lg" variant="outline">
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
