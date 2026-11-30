"use client";

import Link from "next/link";
import { motion, useReducedMotion, animate } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { getProduct } from "@/lib/data/products";
import { ASSUMPTIONS, paylaterFor } from "@/lib/finance/scenarios";
import { formatIDR, formatIDRCompact } from "@/lib/finance/format";
import { ButtonLink, cx } from "./ui";
import { HeroShopper } from "./illustrations";

// ───────────────────────────── Hero

const heroLines = [
  { id: "iphone-17", qty: 1, label: "iPhone 17 256GB" },
  { id: "nike-air-force-1-07", qty: 1, label: "Nike Air Force 1 ’07" },
  { id: "stanley-quencher-40oz", qty: 1, label: "Stanley Quencher 40oz" },
  { id: "kopi-kenangan-mantan", qty: 30, label: "Kopi Kenangan Mantan" },
];
const START_BALANCE = 1_000_000;

export function Hero() {
  const reduce = useReducedMotion();
  const lines = useMemo(
    () =>
      heroLines.map((l) => {
        const p = getProduct(l.id)!;
        return { ...l, product: p, amount: p.price * l.qty };
      }),
    [],
  );
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const paylater = useMemo(() => paylaterFor(total), [total]);
  const [printed, setPrinted] = useState(reduce ? lines.length : 0);
  const [running, setRunning] = useState(reduce ? total : 0);

  useEffect(() => {
    if (reduce) return;
    const timers = lines.map((_, i) => setTimeout(() => setPrinted(i + 1), 700 + i * 650));
    return () => timers.forEach(clearTimeout);
  }, [lines, reduce]);

  const target = lines.slice(0, printed).reduce((a, l) => a + l.amount, 0);
  useEffect(() => {
    if (reduce) return;
    const c = animate(running, target, { duration: 0.6, ease: [0.22, 1, 0.36, 1], onUpdate: setRunning });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, reduce]);

  const balance = START_BALANCE - running;
  const meter = Math.max(0, balance / START_BALANCE);
  const done = printed >= lines.length;

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-4 pb-16 pt-10 sm:px-6 md:pt-16 lg:grid-cols-12 lg:gap-6 lg:px-10 lg:pb-24">
        <div className="lg:col-span-6 lg:pt-6">
          <h1 className="display-xl text-[clamp(2.8rem,5.8vw,5.6rem)]" aria-label="Your Cart. Your Choice. Your Consequences.">
            <span aria-hidden className="block font-extralight tracking-[-0.06em]">
              Your Cart.
            </span>
            <span aria-hidden className="block font-medium tracking-[-0.05em]">
              Your Choice.
            </span>
            <span aria-hidden className="block font-extrabold text-balance">
              Your Consequences.
            </span>
          </h1>
          <p className="mt-7 text-[1.2rem] font-semibold tracking-[-0.01em] text-ink">
            Belanja adalah pilihan. Setiap pilihan memiliki konsekuensi.
          </p>
          <p className="mt-3 max-w-[30rem] text-[1.02rem] leading-relaxed text-muted">
            Belanja di marketplace virtual dengan budget Rp1.000.000, pilih cara bayar, lalu lihat konsekuensinya. Tanpa daftar, tanpa uang sungguhan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/marketplace" variant="accent" size="lg" className="tracking-[0.02em]">
              MULAI SIMULASI
            </ButtonLink>
            <ButtonLink href="/#cara-kerja" variant="outline" size="lg" className="tracking-[0.02em]">
              LIHAT CARA KERJA
            </ButtonLink>
          </div>

          <div className="mt-12 max-w-md" aria-live="polite">
            <div className="flex items-baseline justify-between text-[12.5px]">
              <span className="text-muted">Budget simulasi</span>
              <span className={cx("num font-medium transition-colors", balance < 0 ? "text-danger" : "text-ink")}>
                {formatIDR(balance)}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <motion.div
                className={cx("h-full rounded-full", meter > 0.35 ? "bg-success" : meter > 0 ? "bg-warning" : "bg-danger")}
                animate={{ width: `${Math.max(meter * 100, balance < 0 ? 100 : 0)}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className="mt-2 text-[12.5px] text-muted">
              {done
                ? `Minus ${formatIDRCompact(-balance)}. Tenang, ini simulasi. Angka tagihannya tetap nyata.`
                : "Budget virtual Rp1 juta, lalu semua barang di struk itu dibeli."}
            </p>
          </div>
        </div>

        {/* Composition */}
        <div className="relative lg:col-span-6">
          <div className="relative mx-auto h-[620px] max-w-[580px] sm:h-[500px]">
            <div className="absolute left-0 top-0 w-[80%] overflow-hidden rounded-[var(--radius-frame)] sm:w-[64%]">
              <HeroShopper className="block h-auto w-full" />
            </div>

            {/* Receipt */}
            <motion.div
              initial={reduce ? false : { y: 30, opacity: 0, rotate: 2 }}
              animate={{ y: 0, opacity: 1, rotate: 2.5 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
              className="struk-wrap absolute right-0 top-[34%] w-[58%] max-w-[300px] sm:top-[6%] sm:w-[52%]"
            >
              <div className="struk px-5 pb-7 pt-6 text-[11px] leading-[1.55] sm:text-[11.5px]">
                <p className="text-center font-semibold tracking-[0.08em]">CHECKOUT REALITY</p>
                <p className="text-center text-muted">Struk simulasi · bukan transaksi</p>
                <hr className="struk-rule my-3" />
                <ul className="space-y-1.5">
                  {lines.map((l, i) => (
                    <motion.li
                      key={l.id}
                      initial={reduce ? false : { opacity: 0, y: -4 }}
                      animate={i < printed ? { opacity: 1, y: 0 } : { opacity: 0, y: -4 }}
                      transition={{ duration: 0.3 }}
                      className="flex justify-between gap-3"
                    >
                      <span className="truncate">
                        {l.qty > 1 ? `${l.qty}× ` : ""}
                        {l.label}
                      </span>
                      <span>{formatIDR(l.amount).replace("Rp", "")}</span>
                    </motion.li>
                  ))}
                </ul>
                <hr className="struk-rule my-3" />
                <div className="flex justify-between text-[12.5px] font-semibold">
                  <span>TOTAL</span>
                  <span>{formatIDR(running)}</span>
                </div>
                <motion.div
                  initial={false}
                  animate={{ opacity: done ? 1 : 0 }}
                  transition={{ duration: 0.4, delay: done ? 0.3 : 0 }}
                  className="mt-3 space-y-1 text-muted"
                >
                  <div className="flex justify-between">
                    <span>Paylater, bayar hari ini</span>
                    <span className="text-ink">Rp0</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tagihan {ASSUMPTIONS.paylaterDueDays} hari lagi</span>
                    <span className="text-danger">{formatIDR(paylater.totalRepayment)}</span>
                  </div>
                  <p className="pt-2 text-center text-[10.5px]">*asumsi simulasi: biaya {ASSUMPTIONS.paylaterFeePct}%, bukan tarif penyedia mana pun</p>
                </motion.div>
                <div className="barcode mx-auto mt-4 h-8 w-4/5 opacity-80" aria-hidden />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ───────────────────────────── The shopping trap

const traps = [
  {
    id: "anchor",
    name: "Harga coret",
    why: "Harga coret bikin harga jual terasa murah. Bandingkan dengan toko lain, bukan dengan coretannya.",
  },
  {
    id: "timer",
    name: "Hitung mundur",
    why: "Timer bikin kamu memutuskan sebelum sempat berpikir. Tunggu sebentar: timer di sini akan mulai lagi dari awal.",
  },
  {
    id: "stock",
    name: "Stok tinggal sedikit",
    why: "Stok “tinggal sedikit” memicu takut ketinggalan. Barang yang sama biasanya ada lagi minggu depan.",
  },
  {
    id: "social",
    name: "Bukti sosial",
    why: "“Ribuan orang sudah beli” tidak menjawab satu pertanyaan penting: kamu butuh atau tidak?",
  },
  {
    id: "monthly",
    name: "Cicilan per bulan",
    why: "Angka kecil per bulan menyembunyikan total biaya. Kalikan dengan tenornya, lalu tambah biaya admin.",
  },
  {
    id: "shipping",
    name: "Gratis ongkir minimum",
    why: "Kamu menambah belanja Rp27.000 demi menghemat ongkir Rp15.000. Matematika marketplace memang unik.",
  },
] as const;
type TrapId = (typeof traps)[number]["id"];

function useFakeCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const t = setInterval(() => setLeft((v) => (v <= 1 ? seconds : v - 1)), 1000);
    return () => clearInterval(t);
  }, [seconds]);
  const m = String(Math.floor(left / 60)).padStart(2, "0");
  const s = String(left % 60).padStart(2, "0");
  return `00:${m}:${s}`;
}

export function ShoppingTrap() {
  const [active, setActive] = useState<TrapId>("anchor");
  const countdown = useFakeCountdown(45);
  const ring = (id: TrapId) =>
    cx(
      "rounded-[6px] transition-[box-shadow,background-color] duration-300",
      active === id ? "bg-orange-soft shadow-[0_0_0_2px_var(--color-orange)]" : "shadow-[0_0_0_0px_transparent]",
    );
  const current = traps.find((t) => t.id === active)!;

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Mock listing — a fictional product, on purpose */}
      <div className="lg:col-span-5">
        <div className="rounded-[var(--radius-frame)] border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between text-[12px]">
            <span className="rounded-[4px] bg-danger px-2 py-1 font-semibold text-white">FLASH SALE</span>
            <span className={cx("num px-1.5 py-0.5", ring("timer"))}>Berakhir {countdown}</span>
          </div>
          <div className="mt-4 grid aspect-[5/3] place-items-center rounded-[var(--radius-panel)] bg-plate">
            <span className="font-display text-3xl font-extrabold tracking-[-0.04em] text-ink/70">Kaos Polos</span>
          </div>
          <p className="mt-4 text-[15px] font-semibold">Kaos Polos Premium Oversized (produk fiktif)</p>
          <div className={cx("mt-2 inline-flex items-baseline gap-2 px-1.5 py-0.5", ring("anchor"))}>
            <span className="num text-xl font-semibold text-danger">Rp149.000</span>
            <span className="num text-[13px] text-muted line-through">Rp499.000</span>
            <span className="num text-[12px] font-semibold text-danger">−70%</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-[12.5px]">
            <span className={cx("px-1.5 py-0.5 text-danger", ring("stock"))}>Sisa 3 lagi!</span>
            <span className={cx("px-1.5 py-0.5 text-muted", ring("social"))}>10rb+ terjual · 214 orang melihat ini</span>
          </div>
          <p className={cx("mt-3 px-1.5 py-0.5 text-[13px]", ring("monthly"))}>
            Cicilan mulai <span className="num font-semibold">Rp12.416</span>/bulan*
          </p>
          <p className={cx("mt-2 px-1.5 py-0.5 text-[12.5px] text-success", ring("shipping"))}>
            Tambah Rp27.000 lagi untuk gratis ongkir
          </p>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Trik belanja">
          {traps.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => setActive(t.id)}
              className={cx(
                "h-10 rounded-full border px-4 text-[13.5px] font-semibold transition-colors",
                active === t.id ? "border-ink bg-ink text-white" : "border-line-strong bg-surface text-ink hover:border-ink",
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8"
          role="tabpanel"
        >
          <p className="display-sm">{current.name}</p>
          <p className="mt-3 max-w-xl text-[1.05rem] leading-relaxed text-ink/80">{current.why}</p>
        </motion.div>
        <p className="mt-10 max-w-xl text-[13px] leading-relaxed text-muted">
          Produk di kartu ini fiktif. Trik-triknya tidak. Ketemu tiga trik sekaligus? Tutup dulu aplikasinya.
        </p>
      </div>
    </div>
  );
}

// ───────────────────────────── Awareness list

export function AwarenessList({ topics }: { topics: { id: string; title: string; teaser: string }[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {topics.map((t) => (
        <li key={t.id}>
          <Link
            href={`/edukasi#${t.id}`}
            className="group grid gap-1 py-5 transition-colors sm:grid-cols-[1fr_1.2fr] sm:items-baseline sm:gap-8"
          >
            <span className="font-display text-[1.35rem] font-bold tracking-[-0.025em] transition-colors group-hover:text-orange-deep">
              {t.title}
            </span>
            <span className="text-[14.5px] text-muted">{t.teaser}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
