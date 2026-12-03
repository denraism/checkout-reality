import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero } from "@/components/landing";
import { PancasilaSection } from "@/components/pancasila";
import { CategoryGrid } from "@/components/category-tiles";
import { ProductCard } from "@/components/product-card";
import { ButtonLink, Container, Eyebrow } from "@/components/ui";
import { featuredIds, productsIn } from "@/lib/data/catalog";
import { products } from "@/lib/data/products";

const steps = [
  { title: "Pilih barang", body: `${products.length} produk dengan harga referensi Indonesia. Cari, filter, lalu tambah ke keranjang.` },
  { title: "Atur keranjang", body: "Tambah, kurangi, atau hapus barang. Totalnya dihitung otomatis." },
  { title: "Pilih cara bayar", body: "Tunai, cicilan 3, 6, atau 12 bulan, atau Paylater. Atur sendiri persentase bunga atau biayanya." },
  { title: "Lihat hasilnya", body: "Simpan hasil simulasi untuk membandingkan total tiap cara bayar." },
];

export default function Home() {
  const featured = productsIn(featuredIds);
  const [lead, ...rest] = featured;

  return (
    <>
      <Hero />

      {/* Categories */}
      <section className="border-t border-line py-16 md:py-20">
        <Container>
          <div className="flex items-end justify-between gap-4">
            <h2 className="display-sm">Belanja per kategori</h2>
            <Link href="/marketplace" className="hidden text-sm font-semibold link-underline sm:inline">
              Semua produk
            </Link>
          </div>
          <div className="mt-8">
            <CategoryGrid />
          </div>
        </Container>
      </section>

      {/* Featured */}
      <section className="border-t border-line bg-surface py-20 md:py-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Eyebrow>Featured products</Eyebrow>
              <h2 className="display-md mt-3">Barang impianmu sudah menunggu. Hitung dulu tagihannya.</h2>
              <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">
                Harga asli, dicek 29 November 2026, lengkap dengan sumbernya.
              </p>
              <Link href="/marketplace" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold link-underline">
                Lihat semua {products.length} produk <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:col-span-8">
              <ProductCard product={lead} large priority className="col-span-2" />
              {rest.map((p) => (
                <ProductCard key={p.productId} product={p} />
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="scroll-mt-20 border-y border-line bg-surface py-20 md:py-28">
        <Container>
          <Eyebrow>How it works</Eyebrow>
          <h2 className="display-md mt-3 max-w-3xl">Empat langkah, tanpa uang sungguhan.</h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 md:grid-cols-4 md:gap-0">
            {steps.map((s, i) => (
              <li key={s.title} className="md:border-l md:border-line md:px-6 md:first:border-l-0 md:first:pl-0">
                <span className="num text-[13px] text-orange-deep">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-1.5 text-[14.5px] text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12">
            <ButtonLink href="/marketplace" variant="ink">
              Mulai sekarang
            </ButtonLink>
            <p className="mt-3 text-[13px] text-muted">Tanpa daftar, tanpa data pribadi, tanpa pembayaran sungguhan.</p>
          </div>
        </Container>
      </section>

      <PancasilaSection className="py-20 md:py-28" />

      {/* Final CTA */}
      <section className="py-24 md:py-32">
        <Container>
          <p className="display-lg max-w-4xl">Keranjang penuh, saldo mulai berpikir.</p>
          <p className="mt-5 max-w-xl text-[1.05rem] text-muted">Coba belanja di sini dulu. Lihat konsekuensinya tanpa kehilangan satu rupiah pun.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/marketplace" variant="accent" size="lg" className="tracking-[0.02em]">
              MULAI SIMULASI
            </ButtonLink>
            <ButtonLink href="/edukasi" variant="outline" size="lg" className="tracking-[0.02em]">
              PELAJARI CICILAN & PAYLATER
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
