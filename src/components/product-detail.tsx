"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { availabilityLabel, categoryById, needLabel } from "@/lib/data/catalog";
import { COFFEE_REFERENCE } from "@/lib/data/products";
import { formatIDR, formatNumber } from "@/lib/finance/format";
import { MAX_QTY, useBudget, useCart } from "@/lib/store";
import { AddButton } from "./product-card";
import { RealityNote } from "./reality-note";
import { productInsights } from "@/lib/insights";
import { BadgeChip, Price, PriceReference, ProductImage, cx } from "./ui";

export function ProductDetail({ product }: { product: Product }) {
  const [qty, setQty] = useState(1);
  const add = useCart((s) => s.add);
  const router = useRouter();
  const cat = categoryById.get(product.category)!;
  const avail = availabilityLabel[product.availability];
  const total = product.price * qty;
  const cups = Math.floor(total / COFFEE_REFERENCE.price);
  const soldOut = product.availability === "out_of_stock";
  const budget = useBudget();
  const ready = budget.ready;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="min-w-0 lg:col-span-7">
        <div className="lg:sticky lg:top-24">
          <ProductImage product={product} size="lg" priority className="aspect-square w-full rounded-[var(--radius-frame)]" />
          {!product.image ? (
            <p className="mt-3 text-[12px] text-muted">
              Foto resmi yang cocok dengan varian ini belum kami verifikasi, jadi kami tampilkan label produk saja.
            </p>
          ) : (
            <p className="mt-3 text-[12px] text-muted">
              {product.imageNote ?? "Foto dari situs resmi merek atau peritel. Warna bisa berbeda dari varian di atas."}
            </p>
          )}
        </div>
      </div>

      <div className="min-w-0 lg:col-span-5">
        <nav className="text-[13px] text-muted" aria-label="Breadcrumb">
          <Link href="/marketplace" className="hover:text-ink">
            Marketplace
          </Link>{" "}
          /{" "}
          <Link href={`/marketplace?kategori=${product.category}`} className="hover:text-ink">
            {cat.short}
          </Link>
        </nav>
        <p className="mt-6 text-[14px] font-semibold">{product.brand}</p>
        <h1 className="display-md mt-1">{product.productName}</h1>
        <p className="mt-2 text-[15px] text-muted">
          {product.model !== product.productName ? `${product.model} · ` : ""}
          {product.variant}
        </p>

        <div className="mt-6 flex flex-wrap gap-1.5">
          {product.badges.map((b) => (
            <BadgeChip key={b} badge={b} />
          ))}
        </div>

        <div className="mt-8 border-t border-line pt-6">
          <Price value={product.price} max={product.priceMax} className="text-[1.9rem] font-medium leading-[1.1] tracking-[-0.03em]" />
          {product.priceMax ? (
            <p className="mt-2 text-[13px] text-muted">Harga berbeda antar-penjual. Simulasi memakai harga terendah.</p>
          ) : null}
          {product.promoPrice ? (
            <p className="mt-2 text-[13px] text-muted">
              Harga promo di sumber saat dicek: <span className="num text-ink">{formatIDR(product.promoPrice)}</span>. Simulasi
              tetap memakai harga normal, karena promo bisa berakhir kapan saja.
            </p>
          ) : null}
          {product.priceNote ? <p className="mt-2 text-[13px] text-muted">{product.priceNote}</p> : null}
          <PriceReference product={product} className="mt-4" />
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 text-[12.5px]">
          <span
            className={cx(
              "rounded-[4px] px-2 py-1 font-semibold",
              avail.tone === "ok" && "bg-success-soft text-success",
              avail.tone === "neutral" && "bg-plate text-ink/80",
              avail.tone === "warn" && "bg-warning-soft text-[#9a6a1c]",
              avail.tone === "bad" && "bg-danger-soft text-danger",
            )}
          >
            {avail.label}
          </span>
          <span className="rounded-[4px] bg-plate px-2 py-1 font-semibold text-ink/80">{needLabel[product.need]}</span>
        </div>
        {product.availabilityNote ? <p className="mt-2 text-[13px] text-muted">{product.availabilityNote}</p> : null}

        <blockquote className="font-display mt-8 text-[1.45rem] font-bold leading-[1.2] tracking-[-0.025em]">
          “{product.sarcasticDescription}”
        </blockquote>
        <p className="mt-4 text-[15px] leading-relaxed text-ink/80">{product.description}</p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="inline-flex h-12 items-center rounded-[var(--radius-control)] border border-line-strong bg-surface">
            <button
              type="button"
              className="grid h-full w-11 place-items-center disabled:opacity-40"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Kurangi jumlah"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="num w-8 text-center text-[15px]" aria-live="polite" aria-label={`Jumlah ${qty}`}>
              {qty}
            </span>
            <button
              type="button"
              className="grid h-full w-11 place-items-center disabled:opacity-40"
              onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
              disabled={qty >= MAX_QTY}
              aria-label="Tambah jumlah"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <AddButton product={product} qty={qty} size="lg" label="Tambah ke keranjang" className="flex-1 sm:flex-none" />
          {!soldOut ? (
            <button
              type="button"
              onClick={() => {
                add(product.productId, qty);
                router.push("/keranjang");
              }}
              className="h-12 px-2 text-[14px] font-semibold link-underline"
            >
              Beli sekarang, lihat tagihannya
            </button>
          ) : null}
        </div>
        {soldOut ? (
          <p className="mt-3 text-[13px] text-muted">Stok habis di sumber, jadi tidak bisa masuk keranjang. Dompetmu selamat kali ini.</p>
        ) : null}

        <RealityNote
          id="cek-realita"
          className="mt-10 scroll-mt-24"
          scope={product.productId}
          insights={productInsights(product, ready ? budget.remaining : undefined)}
          facts={
            <dl className="num flex flex-wrap gap-x-6 gap-y-1 text-[12.5px]">
              <div className="flex gap-1.5">
                <dt className="text-muted">Setara</dt>
                <dd>
                  {formatNumber(cups)} gelas {COFFEE_REFERENCE.productName}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-muted">Sisa budget setelah ini</dt>
                <dd className={cx(ready && budget.remaining - total < 0 ? "text-danger" : "")}>
                  {ready ? formatIDR(budget.remaining - total) : "–"}
                </dd>
              </div>
            </dl>
          }
        />
      </div>
    </div>
  );
}
