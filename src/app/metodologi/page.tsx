import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import { products } from "@/lib/data/products";
import { availabilityLabel, categories, priceTypeLabel } from "@/lib/data/catalog";
import { formatDate, formatIDR } from "@/lib/finance/format";
import type { PriceType } from "@/lib/types";

export const metadata: Metadata = {
  title: "Metodologi harga",
  description: "Dari mana setiap harga di Checkout Reality berasal, kapan dicek, dan apa batasannya.",
};

export default function MethodologyPage() {
  const byType = products.reduce<Record<string, number>>((acc, p) => {
    acc[p.priceType] = (acc[p.priceType] ?? 0) + 1;
    return acc;
  }, {});
  const withImage = products.filter((p) => p.image).length;
  const commons = products.filter((p) => p.image?.includes("wikimedia.org")).length;

  return (
    <Container className="pt-12 md:pt-16">
      <h1 className="display-lg max-w-3xl">Metodologi harga</h1>
      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="max-w-2xl space-y-4 text-[15px] leading-relaxed text-ink/85 lg:col-span-7">
          <p>
            Semua {products.length} harga di katalog ini kami kumpulkan dan cek pada <strong>29 November 2026</strong>. Urutan
            prioritas sumber: toko resmi merek di Indonesia, reseller resmi, media Indonesia yang melaporkan daftar harga resmi,
            lalu peritel dan marketplace Indonesia.
          </p>
          <p>
            Ini <strong>snapshot statis, bukan harga langsung</strong>. Harga bisa sudah berubah sejak tanggal cek. Kalau penjual
            berbeda-beda, kami simpan rentangnya dan simulasi memakai harga terendah. Harga promo dicatat terpisah dan tidak
            pernah dipakai sebagai harga acuan. Barang yang stoknya habis di sumber tidak bisa dimasukkan ke keranjang.
          </p>
          <p>
            Beberapa harga lebih tua dari tanggal cek, misalnya harga peluncuran. Untuk barang seperti itu kolom “Data sumber”
            menunjukkan tanggal yang disebut sumbernya.
          </p>
          <p id="rumus">
            <strong>Rumus simulasi pembayaran.</strong> Cicilan memakai bunga flat: total bunga = harga produk × (bunga bulanan ÷ 100)
            × tenor, total pembayaran = harga produk + total bunga, dan cicilan per bulan = total pembayaran ÷ tenor. Tenor 3, 6,
            atau 12 bulan; bunga diatur sendiri dengan slider 0% sampai 5% per bulan (kelipatan 0,5%, awal 1%). Paylater: biaya =
            harga produk × (persentase biaya ÷ 100) dan total tagihan = harga produk + biaya, dengan slider 0% sampai 10% per
            transaksi (kelipatan 0,5%, awal 2%), jatuh tempo 30 hari kemudian. Hitungan memakai angka utuh dan baru dibulatkan
            ke rupiah di akhir; selisih pembulatan cicilan masuk ke pembayaran terakhir. Semua persentase adalah asumsi untuk
            simulasi edukasi, bukan bunga atau tarif resmi penyedia Paylater maupun lembaga keuangan.
          </p>
          <p>
            Foto produk: {withImage} dari {products.length} produk memakai foto dari situs resmi merek atau peritel yang
            halamannya kami cek, atau foto berlisensi bebas dari Wikimedia Commons ({commons} produk, nama fotografer dan lisensinya
            tercantum di halaman produk). Sisanya memakai label tipografis, karena kami tidak mau menampilkan foto yang belum pasti
            sesuai dengan varian.
          </p>
        </div>
        <aside className="lg:col-span-5">
          <dl className="divide-y divide-line border-y border-line text-[14px]">
            {(Object.keys(priceTypeLabel) as PriceType[]).map((t) =>
              byType[t] ? (
                <div key={t} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{priceTypeLabel[t]}</dt>
                  <dd className="num">{byType[t]}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </aside>
      </div>

      {categories.map((c) => {
        const list = products.filter((p) => p.category === c.id);
        return (
          <section key={c.id} className="mt-16">
            <h2 className="display-sm">{c.label}</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[860px] text-[13px]">
                <thead>
                  <tr className="border-b border-line text-left text-[11.5px] text-muted">
                    <th className="py-2 pr-4 font-medium">Produk</th>
                    <th className="py-2 pr-4 text-right font-medium">Harga acuan</th>
                    <th className="py-2 pr-4 font-medium">Jenis harga</th>
                    <th className="py-2 pr-4 font-medium">Sumber</th>
                    <th className="py-2 pr-4 font-medium">Data sumber</th>
                    <th className="py-2 font-medium">Stok</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.productId} className="border-b border-line/70 align-top">
                      <td className="py-2.5 pr-4">
                        <Link href={`/produk/${p.productId}`} className="font-semibold hover:underline">
                          {p.brand} {p.productName}
                        </Link>
                        <span className="block text-muted">{p.variant}</span>
                      </td>
                      <td className="num py-2.5 pr-4 text-right">
                        {formatIDR(p.price)}
                        {p.priceMax ? <span className="block text-muted">s/d {formatIDR(p.priceMax)}</span> : null}
                        {p.promoPrice ? <span className="block text-muted">promo {formatIDR(p.promoPrice)}</span> : null}
                      </td>
                      <td className="py-2.5 pr-4 text-muted">{priceTypeLabel[p.priceType]}</td>
                      <td className="py-2.5 pr-4">
                        <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline">
                          {p.sourceName}
                        </a>
                      </td>
                      <td className="num py-2.5 pr-4 text-muted">{p.sourceDate ? formatDate(p.sourceDate) : "tidak dicantumkan"}</td>
                      <td className="py-2.5 text-muted">{availabilityLabel[p.availability].label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </Container>
  );
}
