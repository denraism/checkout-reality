import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Hero, ShoppingTrap, AwarenessList } from "@/components/landing";
import { PancasilaSection } from "@/components/pancasila";
import { CategoryGrid } from "@/components/category-tiles";
import { ProductCard } from "@/components/product-card";
import { ButtonLink, Container, Eyebrow, Price, ProductImage } from "@/components/ui";
import { featuredIds, productsIn, trendingIds } from "@/lib/data/catalog";
import { products, COFFEE_REFERENCE } from "@/lib/data/products";
import { topics } from "@/lib/data/topics";
import { formatIDR } from "@/lib/finance/format";

const steps = [
  { title: "Masuk marketplace", body: "Tanpa daftar. Budget virtual Rp1.000.000 langsung siap." },
  { title: "Pilih barang", body: `${products.length} produk asli, harga referensi Indonesia, lengkap dengan Cek realita.` },
  { title: "Checkout simulasi", body: "Bayar langsung, cicilan, atau paylater. Semua virtual." },
  { title: "Financial Reality Check", body: "Lihat hasil belanjamu: budget, tagihan, dan pelajarannya." },
];

export default function Home() {
  const featured = productsIn(featuredIds);
  const trending = productsIn(trendingIds);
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
              <h2 className="display-md mt-3">Barang impianmu sudah menunggu. Budget-mu sudah siap?</h2>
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

      {/* Trending */}
      <section className="py-20 md:py-28">
        <Container>
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div>
              <Eyebrow>Trending</Eyebrow>
              <h2 className="display-md mt-3 max-w-2xl">Sedang ramai di timeline.</h2>
            </div>
            <p className="max-w-xs text-[13px] text-muted">Pilihan redaksi, bukan data penjualan.</p>
          </div>
        </Container>
        <div className="no-scrollbar mt-10 overflow-x-auto">
          <ol className="mx-auto flex w-max gap-5 px-4 sm:px-6 lg:px-10 xl:pl-[max(2.5rem,calc((100vw-1280px)/2+2.5rem))]">
            {trending.map((p, i) => (
              <li key={p.productId} className="w-[220px] shrink-0 sm:w-[250px]">
                <Link href={`/produk/${p.productId}`} className="group block">
                  <div className="relative overflow-hidden rounded-[var(--radius-frame)]">
                    <ProductImage product={p} size="sm" className="aspect-[4/5] w-full [&_img]:group-hover:scale-[1.035]" />
                    <span className="num absolute left-3 top-3 grid h-9 min-w-9 place-items-center rounded-full bg-surface px-2 text-[13px] font-semibold">
                      {i + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-[12px] font-semibold text-muted">{p.brand}</p>
                  <p className="font-display text-[15.5px] font-bold leading-tight tracking-[-0.02em]">{p.productName}</p>
                  <Price value={p.price} max={p.priceMax} className="mt-1 block text-[13px]" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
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
            <p className="mt-3 text-[13px] text-muted">
              Mau kartu identitas digital?{" "}
              <Link href="/daftar" className="link-underline">
                Buat di sini (opsional)
              </Link>
              .
            </p>
          </div>
        </Container>
      </section>

      <PancasilaSection className="py-20 md:py-28" />

      {/* The shopping trap */}
      <section className="border-t border-line bg-surface py-20 md:py-28">
        <Container>
          <Eyebrow>The shopping trap</Eyebrow>
          <h2 className="display-md mt-3 max-w-3xl">Diskon besar, keputusan jangan ikut impulsif.</h2>
          <p className="mt-3 text-[15px] text-muted">Pilih satu trik untuk melihat cara kerjanya.</p>
          <div className="mt-10">
            <ShoppingTrap />
          </div>
        </Container>
      </section>

      {/* Awareness */}
      <section className="border-t border-line py-20 md:py-28">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Eyebrow>Financial awareness</Eyebrow>
            <h2 className="display-md mt-3">Wishlist boleh tinggi, perhitungan harus tetap jalan.</h2>
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted">
              Satu {COFFEE_REFERENCE.productName} sehari = <span className="num text-ink">{formatIDR(COFFEE_REFERENCE.price * 30)}</span>{" "}
              sebulan. Bukan larangan, cuma hitungan.
            </p>
          </div>
          <div className="lg:col-span-8">
            <AwarenessList topics={topics} />
          </div>
        </Container>
      </section>

      {/* Final CTA */}
      <section className="py-24 md:py-32">
        <Container>
          <p className="display-lg max-w-4xl">Keranjang penuh, saldo mulai berpikir.</p>
          <p className="mt-5 max-w-xl text-[1.05rem] text-muted">Coba belanja di sini dulu. Lihat konsekuensinya tanpa kehilangan satu rupiah pun.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/marketplace" variant="accent" size="lg" className="tracking-[0.02em]">
              MULAI SIMULASI
            </ButtonLink>
            <ButtonLink href="/marketplace" variant="outline" size="lg" className="tracking-[0.02em]">
              JELAJAHI MARKETPLACE
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
