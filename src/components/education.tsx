"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProduct } from "@/lib/data/products";
import { ASSUMPTIONS, installmentFor } from "@/lib/finance/scenarios";
import { formatIDR } from "@/lib/finance/format";
import { Segmented, cx } from "./ui";

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("rounded-[var(--radius-panel)] border border-line bg-surface p-5 sm:p-6", className)}>{children}</div>;
}

// ───────────────────────────── Social media: posted vs not posted

export function HighlightWidget() {
  const [side, setSide] = useState<"posted" | "hidden">("posted");
  const ip = getProduct("iphone-17-pro")!;
  const plan = installmentFor(ip.price, 12, true);
  return (
    <Panel>
      <Segmented
        label="Sisi cerita"
        value={side}
        onChange={setSide}
        options={[
          { value: "posted", label: "Yang di-posting" },
          { value: "hidden", label: "Yang tidak di-posting" },
        ]}
      />
      <div className="mt-6 min-h-[150px]">
        {side === "posted" ? (
          <div>
            <p className="font-display text-xl font-bold tracking-[-0.02em]">“New phone, who dis? ✨”</p>
            <p className="mt-2 text-[14px] text-muted">412 likes · 38 komentar “spill dong”</p>
          </div>
        ) : (
          <dl className="num space-y-2 text-[13.5px]">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">
                Cicilan 12 bulan (bunga simulasi {ASSUMPTIONS.installmentFlatPctPerMonth}%/bln)
              </dt>
              <dd>{formatIDR(plan.monthly)}/bln</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Total dibayar</dt>
              <dd className="text-danger">{formatIDR(plan.totalRepayment)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Likes yang bisa dipakai bayar</dt>
              <dd>0</dd>
            </div>
          </dl>
        )}
      </div>
      <p className="mt-4 text-[13px] text-muted">
        Timeline hanya menampilkan sisi pertama. Membandingkan hidupmu dengan highlight orang lain selalu terasa kalah.
      </p>
    </Panel>
  );
}

// ───────────────────────────── FOMO: the timer that resets

export function ResettingTimer() {
  const [left, setLeft] = useState(20);
  const [resets, setResets] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setResets((r) => r + 1);
          return 20;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <span className="rounded-[4px] bg-danger px-2 py-1 text-[12px] font-semibold text-white">FLASH SALE</span>
        <span className="num text-[1.6rem] font-medium tabular-nums">00:00:{String(left).padStart(2, "0")}</span>
      </div>
      <p className="mt-4 text-[14px]">
        Timer ini sudah mulai ulang <strong className="num">{resets}</strong> kali sejak kamu membuka halaman ini.
      </p>
      <p className="mt-2 text-[13px] text-muted">
        Hitung mundur yang terus berulang adalah cara klasik membuat keputusan terasa mendesak. Diskon yang benar-benar terbatas
        biasanya tidak perlu berteriak.
      </p>
    </Panel>
  );
}

export function TopicNav({ topics }: { topics: { id: string; title: string }[] }) {
  return (
    <nav aria-label="Topik" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {topics.map((t) => (
        <Link
          key={t.id}
          href={`#${t.id}`}
          className="h-9 shrink-0 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold leading-9 hover:border-ink"
        >
          {t.title}
        </Link>
      ))}
    </nav>
  );
}
