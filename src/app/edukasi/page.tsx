import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HighlightWidget, ResettingTimer, TopicNav } from "@/components/education";
import { RealityNote } from "@/components/reality-note";
import { PancasilaSection } from "@/components/pancasila";
import { ButtonLink, Container } from "@/components/ui";
import { TopicArt } from "@/components/illustrations";
import { topics } from "@/lib/data/topics";
import { COFFEE_REFERENCE } from "@/lib/data/products";
import { ASSUMPTIONS, installmentFor, paylaterFor, paylaterLateExample } from "@/lib/finance/scenarios";
import { formatIDR } from "@/lib/finance/format";

export const metadata: Metadata = {
  title: "Financial Reality",
  description: "Belanja impulsif, diskon dan FOMO, gengsi, cicilan, paylater, dan kebiasaan kecil, dalam format refleksi singkat.",
};

function Example({ title, rows, note }: { title: string; rows: [string, string, boolean?][]; note?: string }) {
  return (
    <div className="mt-8 rounded-[var(--radius-panel)] border border-line bg-surface p-5">
      <p className="text-[13px] font-semibold">{title}</p>
      <dl className="mt-3 space-y-2 text-[13.5px]">
        {rows.map(([k, v, danger]) => (
          <div key={k} className="flex items-baseline justify-between gap-4">
            <dt className="text-muted">{k}</dt>
            <dd className={danger ? "num text-danger" : "num"}>{v}</dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-3 text-[12px] text-muted">{note}</p> : null}
    </div>
  );
}

const zero = installmentFor(3_000_000, 3, false);
const withI = installmentFor(3_000_000, 3, true);
const pl = paylaterFor(1_000_000);
const late = paylaterLateExample(1_000_000);

const extras: Record<string, ReactNode> = {
  fomo: <ResettingTimer />,
  "media-sosial": <HighlightWidget />,
  cicilan: (
    <Example
      title="Contoh: Rp3.000.000, cicilan 3 bulan"
      rows={[
        ["Tanpa bunga, per bulan", formatIDR(zero.monthly)],
        ["Tanpa bunga, total", formatIDR(zero.totalRepayment)],
        ["Bunga simulasi, per bulan", formatIDR(withI.monthly)],
        ["Bunga simulasi, total", formatIDR(withI.totalRepayment), true],
      ]}
      note={`Asumsi hipotetis: bunga flat ${ASSUMPTIONS.installmentFlatPctPerMonth}% per bulan dan biaya admin ${ASSUMPTIONS.installmentAdminPct}%. Bukan tarif penyedia mana pun.`}
    />
  ),
  paylater: (
    <Example
      title="Contoh: belanja Rp1.000.000, bayar nanti"
      rows={[
        ["Dibayar hari ini", formatIDR(0)],
        [`Tagihan ${ASSUMPTIONS.paylaterDueDays} hari lagi`, formatIDR(pl.totalRepayment), true],
        [`Kalau telat ${late.days} hari`, `+${formatIDR(late.fee)}`, true],
      ]}
      note={`Asumsi hipotetis: biaya ${ASSUMPTIONS.paylaterFeePct}% dan denda ${String(ASSUMPTIONS.paylaterLateFeePctPerDay).replace(".", ",")}% per hari. Bukan tarif penyedia mana pun.`}
    />
  ),
  kebiasaan: (
    <Example
      title={`Contoh: satu ${COFFEE_REFERENCE.productName} sehari`}
      rows={[
        ["Satu gelas", formatIDR(COFFEE_REFERENCE.price)],
        ["Sebulan (30 hari)", formatIDR(COFFEE_REFERENCE.price * 30)],
        ["Setahun", formatIDR(COFFEE_REFERENCE.price * 365), true],
      ]}
      note="Harga referensi dari katalog. Tidak perlu berhenti, cukup sadar angkanya."
    />
  ),
};

export default function EducationPage() {
  return (
    <>
      <Container className="pt-12 md:pt-16">
        <h1 className="display-lg max-w-4xl">Financial Reality: yang tidak diajarkan halaman checkout.</h1>
        <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-muted">
          Enam topik singkat. Masing-masing berupa situasi, pertanyaan untuk dirimu sendiri, penjelasan, dan pelajaran. Bukan kuliah,
          bukan nasihat keuangan pribadi.
        </p>
        <div className="mt-8">
          <TopicNav topics={topics} />
        </div>
      </Container>

      <div className="mt-12">
        {topics.map((t, i) => (
          <section
            key={t.id}
            id={t.id}
            className={i % 2 === 1 ? "scroll-mt-20 border-y border-line bg-surface py-16 md:py-20" : "scroll-mt-20 py-16 md:py-20"}
          >
            <Container className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <TopicArt id={t.id} className="mb-6 max-w-[168px]" />
                <h2 className="display-md">{t.title}</h2>
                <p className="mt-4 text-[1.02rem] leading-relaxed text-ink/85">{t.lead}</p>
                {extras[t.id] ? <div className="mt-2 lg:max-w-md">{extras[t.id]}</div> : null}
              </div>
              <div className="lg:col-span-7">
                <RealityNote scope="edukasi" insights={[t.insight]} />
              </div>
            </Container>
          </section>
        ))}
      </div>

      <PancasilaSection className="border-t border-line py-16 md:py-24" />

      <Container className="border-t border-line py-16">
        <p className="display-md max-w-3xl">Sudah tahu teorinya. Sekarang coba praktiknya, tanpa risiko.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/marketplace" size="lg" variant="accent">
            Belanja di simulasi
          </ButtonLink>
          <ButtonLink href="/laporan" size="lg" variant="outline">
            Lihat hasil simulasimu
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
