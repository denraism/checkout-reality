import type { CategoryId, PriceType, Availability, Product } from "@/lib/types";
import { products } from "./products";

export const categories: { id: CategoryId; label: string; short: string; line: string }[] = [
  { id: "gadget", label: "Smartphone & Gadget", short: "Gadget", line: "Upgrade tiap tahun, alasan tiap hari." },
  { id: "komputer", label: "Komputer & Produktivitas", short: "Komputer", line: "Katanya buat kerja. Kita lihat nanti." },
  { id: "sneakers", label: "Sneakers", short: "Sneakers", line: "Kaki cuma dua, rak sepatu minta ditambah." },
  { id: "fashion", label: "Fashion & Streetwear", short: "Fashion", line: "Outfit check sebelum saldo check." },
  { id: "skincare", label: "Skincare & Beauty", short: "Skincare", line: "Glowing itu pilihan. Sunscreen itu kewajiban." },
  { id: "parfum", label: "Parfum & Perawatan", short: "Parfum", line: "Wangi tahan lama. Cicilannya juga." },
  { id: "lifestyle", label: "Lifestyle & Aksesori", short: "Lifestyle", line: "Aksesori kecil, total besar." },
  { id: "gaming", label: "Gaming & Hiburan", short: "Gaming", line: "Hiburan paling serius di dompetmu." },
  { id: "kamera", label: "Kamera & Konten", short: "Kamera", line: "Konten dulu, cuan katanya belakangan." },
  { id: "kopi", label: "Kopi & Nongkrong", short: "Kopi", line: "Kecil sekali bayar, besar sekali dihitung." },
  { id: "kuliah", label: "Perlengkapan Kuliah", short: "Kuliah", line: "Kebutuhan beneran. Biasanya." },
  { id: "transportasi", label: "Transportasi", short: "Transportasi", line: "Mobilitas itu kebutuhan. Tipe Turbo itu pilihan." },
];

export const categoryById = new Map(categories.map((c) => [c.id, c]));

/** A real product with a verified photo that represents each category in tiles. */
export const categoryCover: Record<CategoryId, string> = {
  gadget: "redmi-note-15-pro",
  komputer: "mx-master-3s",
  sneakers: "nike-air-force-1-07",
  fashion: "fjallraven-expedition-x-latt",
  skincare: "skintific-5x-ceramide-gel",
  parfum: "jo-malone-wood-sage",
  lifestyle: "kanken-card-wallet",
  gaming: "dualsense-controller",
  kamera: "fujifilm-x100vi",
  kopi: "hario-v60-02",
  kuliah: "ikea-markus",
  transportasi: "honda-scoopy",
};

export const priceTypeLabel: Record<PriceType, string> = {
  official_store: "Harga di toko resmi",
  official_reported: "Harga resmi (dilaporkan media)",
  authorized_retail: "Harga reseller resmi",
  retailer: "Harga peritel",
  marketplace_range: "Rentang harga marketplace",
  dealer_otr: "Harga OTR dealer (Jakarta)",
  menu_reference: "Harga menu gerai",
  third_party_report: "Harga dari artikel pihak ketiga",
};

export const availabilityLabel: Record<Availability, { label: string; tone: "ok" | "neutral" | "warn" | "bad" }> = {
  in_stock: { label: "Tersedia di sumber", tone: "ok" },
  unknown: { label: "Cek ketersediaan di sumber", tone: "neutral" },
  limited: { label: "Sebagian varian habis", tone: "warn" },
  out_of_stock: { label: "Stok habis di sumber", tone: "bad" },
  preorder: { label: "Belum dijual resmi", tone: "warn" },
};

export function productsIn(ids: string[]): Product[] {
  const map = new Map(products.map((p) => [p.productId, p]));
  return ids.map((id) => map.get(id)).filter((p): p is Product => Boolean(p));
}

export const featuredIds = [
  "iphone-17",
  "nike-air-force-1-07",
  "macbook-air-m5",
  "fjallraven-kanken",
  "yamaha-fazzio",
];
