"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { Download, RotateCcw } from "lucide-react";
import { cartTotals, resetSimulation, useCart, useHydrated, useSim, type CheckoutSnapshot } from "@/lib/store";
import type { CartItem } from "@/lib/cart";
import { evaluation, lessons, type ReportInput } from "@/lib/copy";
import { DISCLAIMER, computeAll, methodLabel as labelFor, methods, paylaterDueDate, type AllScenarios } from "@/lib/finance/scenarios";
import type { ScenarioResult } from "@/lib/finance/calc";
import { formatDate, formatIDR, formatNumber, monthLabel } from "@/lib/finance/format";
import { downloadNodeAsPng } from "@/lib/download";
import { Button, ButtonLink, Container, CountUp, Eyebrow, cx } from "./ui";
import { Struk, StrukRow } from "./struk";
import { RealityCalendar } from "./illustrations";

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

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
        <Eyebrow>Hasil simulasi</Eyebrow>
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="display-lg mt-3 max-w-3xl">Belum ada hasil simulasi.</h1>
            <p className="mt-4 max-w-lg text-[1.05rem] text-muted">
              Pilih barang, masukkan ke keranjang, pilih cara bayar, lalu simpan hasilnya. Ringkasannya muncul di sini.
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
  const basket = useMemo(() => cartTotals(snap.lines), [snap.lines]);
  const all = useMemo<AllScenarios | null>(() => {
    try {
      return computeAll(basket.total, snap.settings);
    } catch {
      return null;
    }
  }, [basket.total, snap.settings]);
  if (!all) {
    return (
      <Container className="py-16">
        <h1 className="display-lg">Hasil simulasi</h1>
        <p className="mt-4 text-muted" role="alert">
          Hasil simulasi terakhir tidak bisa dihitung ulang. Coba simulasikan lagi dari marketplace.
        </p>
        <ButtonLink href="/marketplace" className="mt-6">
          Ke marketplace
        </ButtonLink>
      </Container>
    );
  }
  const result = all[snap.method];
  const at = new Date(snap.at);
  const lastDue =
    snap.method === "installment"
      ? monthLabel(at, snap.settings.installment.months)
      : snap.method === "paylater"
        ? formatDate(isoDay(paylaterDueDate(at)), true)
        : undefined;
  const input: ReportInput = { ...basket, method: snap.method, settings: snap.settings, result, lastDue };
  const sentences = evaluation(input);
  const lessonList = lessons(input);
  const label = labelFor(snap.method, snap.settings);
  const top = [...basket.items].sort((a, b) => b.product.price - a.product.price)[0];

  return (
    <>
      <section className="border-b border-line">
        <Container className="grid items-end gap-10 pb-14 pt-10 md:pb-20 md:pt-16 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="text-[13px] text-muted">
              Hasil simulasi · {formatDate(isoDay(at))} · {label}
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
              {DISCLAIMER} Bunga dan biaya adalah asumsi yang kamu pilih, bukan tarif penyedia mana pun.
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

      <section aria-label="Ringkasan">
        <Container className="grid grid-cols-2 gap-px border-b border-line bg-line md:grid-cols-4">
          <Metric label="Total belanja" value={<CountUp value={basket.total} />} />
          <Metric
            label="Jumlah barang"
            value={formatNumber(basket.count)}
            note={top ? `termahal: ${top.product.brand} ${top.product.productName}` : undefined}
          />
          <Metric label="Cara bayar" value={<span className="font-sans text-[1rem] font-semibold tracking-normal sm:text-[1.1rem]">{label}</span>} />
          <Metric
            label="Total pembayaran"
            value={<CountUp value={result.totalRepayment} />}
            note={result.extraCost > 0 ? `+${formatIDR(result.extraCost)} bunga/biaya simulasi` : "tanpa biaya tambahan"}
            tone={result.extraCost > 0 ? "danger" : "success"}
          />
        </Container>
      </section>

      <section className="py-16 md:py-24">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>Perbandingan cara bayar</Eyebrow>
            <h2 className="display-md mt-3">Barangnya sama. Totalnya berbeda.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              Keranjang yang sama, dihitung dengan tiga cara bayar memakai pilihan tenor, bunga, dan biaya yang sama.
            </p>
            {snap.method !== "cash" ? <Bills result={result} at={at} paylater={snap.method === "paylater"} /> : null}
          </div>
          <div className="lg:col-span-7">
            <MethodComparison all={all} snap={snap} />
          </div>
        </Container>
      </section>

      <section className="border-t border-line py-16 md:py-24">
        <Container>
          <Eyebrow>Pelajaran</Eyebrow>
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

      <section className="border-t border-line bg-surface py-16 md:py-24">
        <Container>
          <ReceiptGenerator items={basket.items} total={basket.total} result={result} snap={snap} methodLabel={label} />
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

function MethodComparison({ all, snap }: { all: AllScenarios; snap: CheckoutSnapshot }) {
  const rows = methods.map((m) => ({ key: m, label: labelFor(m, snap.settings), result: all[m] }));
  const max = Math.max(...rows.map((r) => r.result.totalRepayment), 1);
  const cash = all.cash.totalRepayment;
  const diff = all[snap.method].totalRepayment - cash;
  return (
    <div>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map((r) => {
          const extra = r.result.totalRepayment - cash;
          const isMine = r.key === snap.method;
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
            dibanding bayar tunai.
          </>
        ) : (
          "Cara bayar pilihanmu tidak menambah biaya dibanding bayar tunai."
        )}
      </p>
      <p className="mt-2 text-[12.5px] text-muted">Abu-abu: harga barang. Oranye: bunga atau biaya simulasi.</p>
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
            <span className="text-muted">{paylater ? formatDate(isoDay(paylaterDueDate(at))) : monthLabel(at, r.month)}</span>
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

// ───────────────────────────── Receipt

function ReceiptGenerator({
  items,
  total,
  result,
  snap,
  methodLabel,
}: {
  items: CartItem[];
  total: number;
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
              {items.map(({ product, qty, subtotal }) => (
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
                </div>
              ))}
            </div>
            <hr className="struk-rule my-4" />
            <div className="space-y-1">
              <StrukRow label="Subtotal" value={formatIDR(total)} />
              <StrukRow label="Bunga/biaya simulasi" value={formatIDR(result.extraCost)} tone={result.extraCost ? "danger" : undefined} />
              <StrukRow label="TOTAL" value={formatIDR(result.totalRepayment)} strong />
              <StrukRow label="Metode" value={methodLabel} tone="muted" />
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

function Outro() {
  const router = useRouter();
  const restore = useCart((s) => s.restore);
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
              if (last) restore(last.lines);
              router.push("/checkout");
            }}
          >
            Ulangi dengan cara bayar lain
          </Button>
          <ButtonLink href="/edukasi" size="lg" variant="outline">
            Pelajari cicilan & paylater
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
