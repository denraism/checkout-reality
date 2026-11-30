import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cx } from "@/lib/cx";
import { Container, Eyebrow } from "./ui";

const values = [
  {
    sila: "Sila ke-2",
    name: "Kemanusiaan yang adil dan beradab",
    theme: "Konsumsi yang bertanggung jawab",
    body: "Setiap barang punya Cek realita: butuh atau pengen, dan apa dampaknya pada budget. Tidak ada label yang mempermalukan. Yang dikritik adalah pola belanja, bukan orangnya.",
    where: "Halaman produk, keranjang, Needs vs Wants",
    href: "/marketplace",
    cta: "Coba Cek realita",
  },
  {
    sila: "Sila ke-4",
    name: "Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan",
    theme: "Keputusan yang bijak dan dipertimbangkan",
    body: "Sebelum checkout, tiga cara bayar tampil berdampingan dengan totalnya. Keputusan diambil setelah menimbang, bukan karena hitung mundur. Setelahnya, kamu bisa mengevaluasi ulang keranjang.",
    where: "Checkout, perbandingan cara bayar, Evaluasi ulang",
    href: "/checkout",
    cta: "Lihat perbandingan",
  },
  {
    sila: "Sila ke-5",
    name: "Keadilan sosial bagi seluruh rakyat Indonesia",
    theme: "Edukasi yang bisa diakses siapa saja",
    body: "Gratis, tanpa registrasi, tanpa data pribadi. Semua orang mulai dari budget virtual yang sama, jadi siapa pun bisa belajar dari konsekuensi tanpa risiko kehilangan uang.",
    where: "Budget virtual, registrasi opsional, reset simulasi",
    href: "/marketplace",
    cta: "Mulai tanpa daftar",
  },
];

/** How the simulator puts three sila of Pancasila into practice, each tied to a feature people can try. */
export function PancasilaSection({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <section id="pancasila" className={cx("scroll-mt-20", className)}>
      <Container>
        <Eyebrow>Nilai Pancasila</Eyebrow>
        <h2 className="display-md mt-3 max-w-3xl">Bukan hanya dibaca. Dialami saat berbelanja.</h2>
        {compact ? null : (
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
            Checkout Reality menerjemahkan tiga sila menjadi fitur yang bisa dicoba langsung di simulasi.
          </p>
        )}
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {values.map((v) => (
            <li key={v.sila} className="flex flex-col border-t border-ink pt-5">
              <p className="num text-[12.5px] text-orange-deep">{v.sila}</p>
              <p className="mt-1 text-[12.5px] italic leading-snug text-muted">{v.name}</p>
              <h3 className="font-display mt-4 text-[1.3rem] font-bold leading-tight tracking-[-0.02em]">{v.theme}</h3>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink/80">{v.body}</p>
              <p className="mt-4 text-[12.5px] text-muted">
                <span className="font-semibold text-ink">Di mana:</span> {v.where}
              </p>
              <Link href={v.href} className="mt-auto inline-flex items-center gap-1 self-start pt-5 text-[14px] font-semibold link-underline">
                {v.cta} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
