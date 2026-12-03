"use client";

import { motion, useReducedMotion, animate } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { getProduct } from "@/lib/data/products";
import { PAYLATER_DUE_DAYS, cashFor, installmentFor, paylaterFor } from "@/lib/finance/scenarios";
import { formatIDR } from "@/lib/finance/format";
import { ButtonLink } from "./ui";
import { HeroShopper } from "./illustrations";

// ───────────────────────────── Hero

const heroLines = [
  { id: "iphone-17", qty: 1, label: "iPhone 17 256GB" },
  { id: "nike-air-force-1-07", qty: 1, label: "Nike Air Force 1 ’07" },
  { id: "stanley-quencher-40oz", qty: 1, label: "Stanley Quencher 40oz" },
  { id: "kopi-kenangan-mantan", qty: 30, label: "Kopi Kenangan Mantan" },
];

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
  const estimates = useMemo(
    () => ({ cash: cashFor(total), installment: installmentFor(total, 12, 0), paylater: paylaterFor(total, 3) }),
    [total],
  );
  const paylater = estimates.paylater;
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
            Pilih barang, masukkan ke keranjang, lalu langsung lihat estimasi bayar langsung, cicilan, atau tagihan paylater. Tanpa daftar, tanpa uang sungguhan.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/marketplace" variant="accent" size="lg" className="tracking-[0.02em]">
              MULAI SIMULASI
            </ButtonLink>
            <ButtonLink href="/#cara-kerja" variant="outline" size="lg" className="tracking-[0.02em]">
              LIHAT CARA KERJA
            </ButtonLink>
          </div>

          <div className="mt-12 max-w-md">
            <p className="text-[12.5px] text-muted">Estimasi untuk isi struk di samping</p>
            <dl className="mt-2 divide-y divide-line border-y border-line text-[13.5px]">
              {[
                ["Bayar langsung", formatIDR(estimates.cash.totalRepayment)],
                ["Cicilan 12 bulan, bunga 0%", `${formatIDR(estimates.installment.monthly)}/bln`],
                [`Paylater, biaya 3%, ${PAYLATER_DUE_DAYS} hari`, formatIDR(estimates.paylater.totalRepayment)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="num font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[12px] text-muted">Bunga dan biaya adalah asumsi simulasi, bukan tarif penyedia mana pun.</p>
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
                    <span>Tagihan {PAYLATER_DUE_DAYS} hari lagi</span>
                    <span className="text-danger">{formatIDR(paylater.totalRepayment)}</span>
                  </div>
                  <p className="pt-2 text-center text-[10.5px]">*asumsi simulasi: biaya 3%, bukan tarif penyedia mana pun</p>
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
