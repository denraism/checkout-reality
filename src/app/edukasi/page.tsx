import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  BudgetWidget,
  FlatRateWidget,
  HighlightWidget,
  LatteWidget,
  PaylaterWidget,
  PinjolWidget,
  QuarantineWidget,
  ResettingTimer,
  TopicNav,
} from "@/components/education";
import { ButtonLink, Container } from "@/components/ui";
import { TopicArt } from "@/components/illustrations";
import { topics } from "@/lib/data/topics";

export const metadata: Metadata = {
  title: "Financial Reality",
  description: "Belanja impulsif, FOMO, paylater, bunga flat, pinjol ilegal, dan anggaran pelajar, dijelaskan dengan simulasi kecil.",
};

const body: Record<string, { lead: string; points: string[]; widget: ReactNode; wide?: boolean }> = {
  impulsif: {
    lead: "Belanja impulsif terjadi saat keputusan diambil oleh perasaan sesaat, bukan rencana. Marketplace dirancang supaya jarak antara “pengen” dan “dibayar” cuma dua ketukan.",
    points: [
      "Beri jeda. Aturan 72 jam memisahkan keinginan sesaat dari keinginan yang bertahan.",
      "Hapus kartu dan paylater yang tersimpan otomatis supaya checkout butuh usaha sedikit lebih.",
      "Belanja dengan daftar. Kalau tidak ada di daftar, masuk wishlist dulu.",
    ],
    widget: <QuarantineWidget />,
  },
  "media-sosial": {
    lead: "Yang kamu lihat di media sosial adalah potongan terbaik hidup orang lain. Cicilan, utang, dan tanggal tua jarang ikut di-posting.",
    points: [
      "Gaya hidup orang lain bukan patokan kemampuanmu.",
      "Unfollow atau mute akun yang selalu bikin kamu ingin belanja.",
      "Sebelum beli, tanya: aku mau barangnya, atau mau dilihat punya barangnya?",
    ],
    widget: <HighlightWidget />,
  },
  fomo: {
    lead: "FOMO (fear of missing out) adalah takut ketinggalan. Flash sale, stok “tinggal sedikit”, dan timer yang berdetak dirancang untuk memicunya.",
    points: [
      "Cek riwayat harga atau bandingkan di beberapa toko sebelum percaya angka diskon.",
      "Event belanja besar datang hampir tiap bulan. Ketinggalan satu bukan bencana.",
      "Kalau sebelum melihat iklan kamu tidak mencari barang itu, kemungkinan besar kamu tidak butuh.",
    ],
    widget: <ResettingTimer />,
  },
  paylater: {
    lead: "Paylater adalah utang jangka pendek. Hari ini terasa gratis, tapi bulan depan tagihannya datang lengkap dengan biaya, dan denda kalau telat.",
    points: [
      "Hitung total yang dibayar, bukan cicilan per bulan.",
      "Jangan menumpuk beberapa tagihan paylater di bulan yang sama.",
      "Keterlambatan bisa tercatat di riwayat kredit dan memengaruhi pengajuan pinjaman di masa depan.",
    ],
    widget: <PaylaterWidget />,
  },
  bunga: {
    lead: "Bunga flat dan bunga efektif bisa terdengar mirip, padahal biayanya jauh berbeda. Biaya admin dan provisi juga menambah ongkos meminjam.",
    points: [
      "Bunga flat dihitung dari pokok awal, bunga efektif dari sisa utang.",
      "Bandingkan pinjaman dengan biaya efektif per tahun, bukan angka per bulan.",
      "Biaya admin di awal berarti uang yang kamu terima lebih kecil dari yang kamu pinjam.",
    ],
    widget: <FlatRateWidget />,
  },
  pinjol: {
    lead: "Pinjol ilegal tidak diawasi siapa pun: bunganya bisa tidak masuk akal dan penagihannya bisa melanggar privasi. Pinjol legal pun tetap utang yang mahal.",
    points: [
      "Hanya gunakan penyelenggara yang terdaftar dan diawasi OJK.",
      "Jangan memberi akses kontak dan galeri ke aplikasi pinjaman.",
      "Jangan gali lubang tutup lubang: meminjam untuk membayar pinjaman lain mempercepat masalah.",
    ],
    widget: <PinjolWidget />,
    wide: true,
  },
  perencanaan: {
    lead: "Rencana keuangan bukan cuma untuk orang bergaji besar. Uang saku Rp1 juta pun lebih tenang kalau sudah punya pos.",
    points: [
      "Pisahkan rekening atau dompet digital untuk kebutuhan dan untuk jajan.",
      "Menabung di awal bulan, bukan dari sisa.",
      "Mulai dana darurat sekecil apa pun. Konsistensi lebih penting dari jumlah.",
    ],
    widget: <BudgetWidget />,
  },
  kebiasaan: {
    lead: "Pengeluaran kecil yang rutin sering lebih besar dampaknya daripada satu pembelian besar, karena tidak terasa.",
    points: [
      "Catat pengeluaran selama dua minggu untuk melihat polanya.",
      "Tidak perlu berhenti total. Kurangi frekuensinya saja.",
      "Pindahkan uang yang berhasil kamu hemat ke tabungan hari itu juga, supaya tidak ikut terpakai.",
    ],
    widget: <LatteWidget />,
  },
};

export default function EducationPage() {
  return (
    <>
      <Container className="pt-12 md:pt-16">
        <h1 className="display-lg max-w-4xl">Financial Reality: yang tidak diajarkan halaman checkout.</h1>
        <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-muted">
          Delapan topik pendek, masing-masing dengan simulasi kecil. Bukan kuliah, bukan nasihat keuangan pribadi.
        </p>
        <div className="mt-8">
          <TopicNav topics={topics} />
        </div>
      </Container>

      <div className="mt-12">
        {topics.map((t, i) => {
          const b = body[t.id];
          return (
            <section
              key={t.id}
              id={t.id}
              className={i % 2 === 1 ? "scroll-mt-20 border-y border-line bg-surface py-16 md:py-20" : "scroll-mt-20 py-16 md:py-20"}
            >
              <Container className={b.wide ? "" : "grid gap-10 lg:grid-cols-12"}>
                <div className={b.wide ? "max-w-3xl" : "lg:col-span-5"}>
                  <TopicArt id={t.id} className="mb-6 max-w-[168px]" />
                  <h2 className="display-md">{t.title}</h2>
                  <p className="mt-4 text-[1.02rem] leading-relaxed text-ink/85">{b.lead}</p>
                  <ul className="mt-5 space-y-2 text-[15px] leading-relaxed text-muted">
                    {b.points.map((p) => (
                      <li key={p} className="flex gap-3">
                        <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-orange" aria-hidden />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={b.wide ? "mt-10" : "lg:col-span-7"}>{b.widget}</div>
              </Container>
            </section>
          );
        })}
      </div>

      <Container className="py-16">
        <p className="display-md max-w-3xl">Sudah tahu teorinya. Sekarang coba praktiknya, tanpa risiko.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/marketplace" size="lg" variant="accent">
            Belanja di simulasi
          </ButtonLink>
          <ButtonLink href="/laporan" size="lg" variant="outline">
            Lihat laporan kenyataanmu
          </ButtonLink>
        </div>
      </Container>
    </>
  );
}
