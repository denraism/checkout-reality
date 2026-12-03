"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { MAX_QTY, cartTotals, useCart, useHydrated } from "@/lib/store";
import { formatIDR, formatNumber } from "@/lib/finance/format";
import { Button, ButtonLink, Container, ProductImage } from "./ui";
import { EmptyBag } from "./illustrations";

export function CartView() {
  const ready = useHydrated();
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!ready) {
    return (
      <Container className="py-16">
        <h1 className="display-lg">Keranjang</h1>
        <p className="mt-3 text-muted">Membuka keranjang…</p>
      </Container>
    );
  }

  const basket = cartTotals(lines);

  if (basket.count === 0) {
    return (
      <Container className="py-16 md:py-24">
        <EmptyBag className="mb-8 h-auto w-32" />
        <h1 className="display-lg max-w-3xl">Keranjangmu kosong.</h1>
        <p className="mt-4 max-w-lg text-[1.05rem] text-muted">Tambahkan barang dari marketplace untuk melihat estimasi cicilan atau tagihannya.</p>
        <ButtonLink href="/marketplace" variant="ink" size="lg" className="mt-8">
          Jelajahi marketplace
        </ButtonLink>
      </Container>
    );
  }

  return (
    <Container className="pt-10 pb-6 md:pt-14">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <section className="min-w-0 lg:col-span-7" aria-labelledby="judul-keranjang">
          <h1 id="judul-keranjang" className="display-lg">
            Keranjang
          </h1>
          <p className="mt-2 text-[14px] text-muted">
            <span className="num">{formatNumber(basket.count)}</span> barang
          </p>

          <ul className="mt-8 divide-y divide-line border-y border-line">
            <AnimatePresence initial={false}>
              {basket.items.map(({ product, qty, subtotal }) => (
                <motion.li
                  key={product.productId}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="flex gap-4 py-5 sm:gap-5">
                    <Link href={`/produk/${product.productId}`} className="shrink-0">
                      <ProductImage product={product} size="sm" className="h-24 w-20 rounded-[var(--radius-panel)] sm:h-28 sm:w-24" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-muted">{product.brand}</p>
                          <Link
                            href={`/produk/${product.productId}`}
                            className="font-display block text-[15.5px] font-bold leading-tight tracking-[-0.02em] hover:underline"
                          >
                            {product.productName}
                          </Link>
                          <p className="text-[12.5px] text-muted">{product.variant}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(product.productId)}
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-plate hover:text-danger"
                          aria-label={`Hapus ${product.productName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                        <div className="inline-flex h-10 items-center rounded-[var(--radius-control)] border border-line-strong bg-surface">
                          <button
                            type="button"
                            className="grid h-full w-10 place-items-center"
                            onClick={() => setQty(product.productId, qty - 1)}
                            aria-label={qty === 1 ? `Hapus ${product.productName}` : `Kurangi ${product.productName}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="num w-8 text-center text-[14px]" aria-label={`Jumlah ${qty}`}>
                            {qty}
                          </span>
                          <button
                            type="button"
                            className="grid h-full w-10 place-items-center disabled:opacity-40"
                            onClick={() => setQty(product.productId, qty + 1)}
                            disabled={qty >= MAX_QTY}
                            aria-label={`Tambah ${product.productName}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="num text-[15px] font-medium">{formatIDR(subtotal)}</p>
                          <p className="num text-[11.5px] text-muted">
                            {qty > 1 ? `${qty} × ${formatIDR(product.price)}` : product.priceMax ? "harga terendah" : " "}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Link href="/marketplace" className="text-[14px] font-semibold link-underline">
              Lanjut belanja
            </Link>
            {confirmClear ? (
              <span className="flex items-center gap-2 text-[13px]">
                Kosongkan semua?
                <Button size="sm" variant="outline" onClick={() => setConfirmClear(false)}>
                  Batal
                </Button>
                <Button
                  size="sm"
                  className="bg-danger hover:bg-danger/90"
                  onClick={() => {
                    clear();
                    setConfirmClear(false);
                  }}
                >
                  Ya, kosongkan
                </Button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmClear(true)} className="text-[13px] text-muted hover:text-danger">
                Kosongkan keranjang
              </button>
            )}
          </div>
        </section>

        <aside className="min-w-0 lg:col-span-5" aria-label="Ringkasan belanja">
          <div className="rounded-[var(--radius-panel)] border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em]">Ringkasan</h2>
            <dl className="mt-4 space-y-2 text-[14px]">
              {basket.items.map(({ product, qty, subtotal }) => (
                <div key={product.productId} className="flex items-baseline justify-between gap-4">
                  <dt className="min-w-0 truncate text-muted">
                    {qty > 1 ? <span className="num">{qty}× </span> : null}
                    {product.productName}
                  </dt>
                  <dd className="num shrink-0">{formatIDR(subtotal)}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t border-ink pt-4">
              <span className="font-semibold">Total</span>
              <span className="num text-[1.4rem] font-medium tracking-[-0.02em]">{formatIDR(basket.total)}</span>
            </div>
            <ButtonLink href="/checkout" variant="accent" size="lg" className="mt-6 w-full">
              Lanjut ke pembayaran <ArrowRight className="h-4 w-4" />
            </ButtonLink>
            <p className="mt-3 text-center text-[12px] text-muted">Simulasi saja. Tidak ada pembayaran sungguhan.</p>
          </div>
        </aside>
      </div>
    </Container>
  );
}
