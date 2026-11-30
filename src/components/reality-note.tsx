"use client";

import { useState, type ReactNode } from "react";
import { useSim } from "@/lib/store";
import { verdictFor, type Answers, type Insight } from "@/lib/insights";
import { cx } from "./ui";

const tabLabel: Record<string, string> = {
  diskon: "Diskon",
  "melebihi-budget": "Budget",
  sneakers: "Sneakers",
  smartphone: "Smartphone",
  gadget: "Gadget",
  komputer: "Laptop & alat kerja",
  fashion: "Fashion",
  skincare: "Skincare",
  parfum: "Parfum",
  lifestyle: "Lifestyle",
  gaming: "Gaming",
  kamera: "Konten",
  kopi: "Kebiasaan kecil",
  kuliah: "Kuliah",
  transportasi: "Kendaraan",
  fomo: "FOMO",
  "keranjang-melebihi": "Budget",
  "barang-sejenis": "Barang sejenis",
  "belanja-cepat": "Belanja cepat",
};

/**
 * One "Cek realita" note in the fixed format: Situasi → Pertanyaan → Penjelasan → Pelajaran.
 * Answers are saved so the Financial Reality Check can use them later.
 */
export function RealityNote({
  insights,
  scope,
  facts,
  className,
  compact,
  id,
}: {
  insights: Insight[];
  /** productId, or "cart" for basket-wide notes */
  scope: string;
  facts?: ReactNode;
  className?: string;
  compact?: boolean;
  id?: string;
}) {
  const [active, setActive] = useState(0);
  const reflections = useSim((s) => s.reflections);
  const setReflection = useSim((s) => s.setReflection);
  if (!insights.length) return null;
  const ins = insights[Math.min(active, insights.length - 1)];
  const key = `${scope}::${ins.id}`;
  const answers: Answers = reflections[key] ?? ins.pertanyaan.map(() => null);
  const verdict = verdictFor(answers);

  return (
    <section id={id} aria-label="Cek realita" className={cx("border-t border-ink pt-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-[15px] font-bold tracking-[-0.01em]">Cek realita</p>
        {insights.length > 1 ? (
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Pilih catatan">
            {insights.map((x, i) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={cx(
                  "h-7 rounded-full px-2.5 text-[12px] font-semibold transition-colors",
                  i === active ? "bg-ink text-white" : "text-muted hover:bg-plate hover:text-ink",
                )}
              >
                {tabLabel[x.id] ?? `Catatan ${i + 1}`}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {facts ? <div className="mt-3">{facts}</div> : null}

      <dl className={cx("mt-4", compact ? "space-y-3" : "space-y-4")}>
        <div>
          <dt className="text-[12px] text-muted">Situasi</dt>
          <dd className="mt-0.5 text-[14.5px]">{ins.situasi}</dd>
        </div>
        <div>
          <dt className="text-[12px] text-muted">Pertanyaan</dt>
          <dd className="mt-1.5">
            <ul className="space-y-2.5">
              {ins.pertanyaan.map((q, i) => (
                <li key={q.q} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <span className="text-[14px] font-medium">{q.q}</span>
                  <span className="inline-flex shrink-0 rounded-[var(--radius-control)] border border-line-strong bg-surface p-0.5" role="radiogroup" aria-label={q.q}>
                    {q.options.map((opt, o) => (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={answers[i] === o}
                        onClick={() => {
                          const next = [...answers];
                          next[i] = answers[i] === o ? null : (o as 0 | 1);
                          setReflection(key, next);
                        }}
                        className={cx(
                          "h-8 whitespace-nowrap rounded-[4px] px-2.5 text-[12.5px] transition-colors",
                          answers[i] === o ? "bg-ink text-white" : "text-muted hover:text-ink",
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-muted">Penjelasan</dt>
          <dd className="mt-0.5 text-[14px] leading-relaxed text-ink/80">{ins.penjelasan}</dd>
        </div>
        <div>
          <dt className="text-[12px] text-muted">Pelajaran</dt>
          <dd className="mt-0.5 text-[14.5px] font-semibold">{ins.pelajaran}</dd>
        </div>
      </dl>
      {verdict ? (
        <p
          role="status"
          className={cx(
            "mt-4 rounded-[var(--radius-control)] px-3.5 py-2.5 text-[13.5px]",
            verdict.tone === "ok" && "bg-success-soft text-success",
            verdict.tone === "mixed" && "bg-warning-soft text-[#8a5d17]",
            verdict.tone === "want" && "bg-orange-soft text-orange-deep",
          )}
        >
          {verdict.text}
        </p>
      ) : null}
    </section>
  );
}
