"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { MAX_QTY, useBudgetDialog, useCart, useHydrated, useSim } from "@/lib/store";
import { cartMood, toBasket, cupsOf, basketStats } from "@/lib/copy";
import { COFFEE_REFERENCE } from "@/lib/data/products";
import { formatIDR, formatNumber } from "@/lib/finance/format";
import { Button, ButtonLink, Container, ProductImage, Segmented } from "./ui";
import { Struk, StrukRow } from "./struk";
import { EmptyBag } from "./illustrations";
import { RealityNote } from "./reality-note";
import { cartInsights, productInsights } from "@/lib/insights";

export function CartView() {
  const ready = useHydrated();
  const lines = useCart((s) => s.lines);
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const [confirmClear, setConfirmClear] = useState(false);
  const setTag = useCart((s) => s.setTag);
  const wallet = useSim((s) => s.wallet);
  const openBudget = useBudgetDialog((s) => s.setOpen);
  const reflections = useSim((s) => s.reflections);
  const [openNote, setOpenNote] = useState<string | null>(null);

  if (!ready) {
    return (
      <Container className="py-16">
        <h1 className="display-lg">Keranjang</h1>
        <p className="mt-3 text-muted">Membuka keranjang…</p>
      </Container>
    );
  }

  const basket = toBasket(lines);
  const over = basket.total > wallet.balance;
  const notes = cartInsights(basket, wallet.balance, lines.map((l) => l.addedAt));
  const answered = (id: string) => Object.entries(reflections).some(([k, v]) => k.startsWith(`${id}::`) && v.some((a) => a !== null));
  const mood = cartMood(basket);
  const stats = basketStats(basket);

  if (basket.count === 0) {
    return (
      <Container className="py-16 md:py-24">
        <EmptyBag className="mb-8 h-auto w-32" />
        <h1 className="display-lg max-w-3xl">{mood.title}</h1>
        <p className="mt-4 max-w-lg text-[1.05rem] text-muted">{mood.line}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/marketplace" variant="ink" size="lg">
            Jelajahi marketplace
          </ButtonLink>
          <ButtonLink href="/marketplace?koleksi=wajib-punya" variant="outline" size="lg">
            Lihat yang “wajib punya”
          </ButtonLink>
        </div>
      </Container>
    );
  }

  return (
    <Container className="pt-10 md:pt-14">
      <div className="grid gap-12 lg:grid-cols-12">
        <section className="lg:col-span-7" aria-labelledby="judul-keranjang">
          <h1 id="judul-keranjang" className="display-lg">
            Keranjang
          </h1>
          <AnimatePresence mode="wait">
            <motion.div
              key={mood.title}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4"
            >
              <p className="font-display text-xl font-bold tracking-[-0.02em]">{mood.title}</p>
              <p className="text-[15px] text-muted">{mood.line}</p>
            </motion.div>
          </AnimatePresence>

          {notes.length ? <RealityNote className="mt-8" scope="cart" insights={notes} compact /> : null}

          <ul className="mt-10 divide-y divide-line border-y border-line">
            <AnimatePresence initial={false}>
              {basket.items.map(({ product, qty, subtotal, tag }) => (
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
                          <Link href={`/produk/${product.productId}`} className="font-display block text-[15.5px] font-bold leading-tight tracking-[-0.02em] hover:underline">
                            {product.productName}
                          </Link>
                          <p className="text-[12.5px] text-muted">{product.variant}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Segmented
                              label={`Tandai ${product.productName}`}
                              value={tag ?? "none"}
                              onChange={(v) => setTag(product.productId, v === "none" || v === tag ? undefined : v)}
                              options={[
                                { value: "butuh", label: "Butuh" },
                                { value: "pengen", label: "Pengen" },
                              ]}
                            />
                            <button
                              type="button"
                              onClick={() => setOpenNote(openNote === product.productId ? null : product.productId)}
                              aria-expanded={openNote === product.productId}
                              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] px-2 text-[12.5px] font-semibold text-orange-deep hover:bg-orange-soft"
                            >
                              {answered(product.productId) ? null : <span className="h-1.5 w-1.5 rounded-full bg-orange" aria-hidden />}
                              {openNote === product.productId ? "Tutup cek realita" : "Cek realita"}
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(product.productId)}
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-plate hover:text-danger"
                          aria-label={`Hapus ${product.productName}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                        <div className="inline-flex h-9 items-center rounded-[var(--radius-control)] border border-line-strong bg-surface">
                          <button
                            type="button"
                            className="grid h-full w-9 place-items-center"
                            onClick={() => setQty(product.productId, qty - 1)}
                            aria-label={qty === 1 ? `Hapus ${product.productName}` : `Kurangi ${product.productName}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="num w-7 text-center text-[14px]">{qty}</span>
                          <button
                            type="button"
                            className="grid h-full w-9 place-items-center disabled:opacity-40"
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
                            {qty > 1 ? `${qty} × ${formatIDR(product.price)}` : product.priceMax ? "harga terendah" : " "}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  {openNote === product.productId ? (
                    <RealityNote compact className="mb-5" scope={product.productId} insights={productInsights(product, wallet.balance - basket.total + product.price * qty)} />
                  ) : null}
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

        <aside className="lg:col-span-5" aria-label="Ringkasan belanja">
          <div className="lg:sticky lg:top-24">
            <Struk
              subtitle={`Ringkasan belanja · ${formatNumber(basket.count)} barang`}
              footer={
                <div className="space-y-1 text-[11.5px] text-muted">
                  <p>Setara {formatNumber(cupsOf(basket.total))} gelas {COFFEE_REFERENCE.productName}.</p>
                  <p>
                    Keinginan {Math.round(stats.wantsShare * 100)}% · Kebutuhan {Math.round(stats.needsShare * 100)}% · Tergantung{" "}
                    {Math.max(0, 100 - Math.round(stats.wantsShare * 100) - Math.round(stats.needsShare * 100))}%
                  </p>
                </div>
              }
            >
              <div className="space-y-1.5">
                {basket.items.map(({ product, qty, subtotal }) => (
                  <StrukRow
                    key={product.productId}
                    label={
                      <span className="block truncate">
                        {qty > 1 ? `${qty}× ` : ""}
                        {product.brand} {product.productName}
                      </span>
                    }
                    value={formatIDR(subtotal).replace("Rp", "")}
                  />
                ))}
              </div>
              <hr className="struk-rule my-4" />
              <StrukRow label="SUBTOTAL" value={formatIDR(basket.total)} strong />
              <StrukRow label="Ongkir" value="Rp0" tone="muted" sub="simulasi, tidak ada yang dikirim" />
              <hr className="struk-rule my-4" />
              <StrukRow label="Budget simulasi" value={formatIDR(wallet.balance)} />
              <StrukRow
                label={over ? "Melebihi budget" : "Sisa budget"}
                value={formatIDR(Math.abs(wallet.balance - basket.total))}
                tone={over ? "danger" : "success"}
              />
            </Struk>
            {over ? (
              <div className="mt-6 rounded-[var(--radius-control)] bg-danger-soft px-4 py-3.5 text-[13.5px] text-[#9b3a31]" role="status">
                <p className="font-semibold">Belanja kamu melewati budget simulasi. Coba evaluasi kembali keranjangmu.</p>
                <p className="mt-1">Bayar langsung tidak bisa dipakai. Kurangi barang atau atur budget. Cicilan dan paylater tetap bisa disimulasikan, tapi tagihannya ikut ke bulan berikutnya.</p>
                <button type="button" onClick={() => openBudget(true)} className="mt-2 font-semibold underline underline-offset-2">
                  Atur Budget
                </button>
              </div>
            ) : null}
            <div className="mt-6 space-y-3">
              <ButtonLink href="/checkout" variant="accent" size="lg" className="w-full">
                Lanjut ke checkout simulasi
              </ButtonLink>
              <p className="text-center text-[12px] text-muted">Semua transaksi virtual. Tidak ada pembayaran sungguhan.</p>
            </div>
          </div>
        </aside>
      </div>
    </Container>
  );
}
