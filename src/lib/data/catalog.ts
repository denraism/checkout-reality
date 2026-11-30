import type { CategoryId, PriceType, Availability, NeedLevel, Product } from "@/lib/types";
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

export const needLabel: Record<NeedLevel, string> = {
  kebutuhan: "Kebutuhan",
  tergantung: "Tergantung kamu",
  keinginan: "Keinginan",
};

export const collections: { id: string; title: string; line: string; ids: string[] }[] = [
  {
    id: "wajib-punya",
    title: "BARANG YANG KATANYA WAJIB PUNYA",
    line: "Semua orang di timeline punya. Kamu juga harus? Itu pertanyaannya.",
    ids: [
      "iphone-17-pro",
      "airpods-pro-3",
      "adidas-samba-og",
      "nike-dunk-low-retro",
      "stanley-quencher-40oz",
      "nike-tech-fleece-hoodie",
      "skintific-5x-ceramide-gel",
      "fujifilm-x100vi",
      "dji-osmo-pocket-3",
      "nintendo-switch-2",
    ],
  },
  {
    id: "keranjang-impian",
    title: "KERANJANG IMPIAN, DOMPET KENYATAAN",
    line: "Barang-barang dengan harga yang lebih cocok jadi wallpaper.",
    ids: [
      "rog-strix-g16",
      "macbook-pro-m5",
      "iphone-17-pro-max",
      "fujifilm-x100vi",
      "galaxy-s26-ultra",
      "brompton-c-line-explore",
      "yamaha-nmax-turbo",
      "dyson-airwrap-id",
      "fjallraven-expedition-x-latt",
    ],
  },
  {
    id: "katanya-investasi",
    title: "BUKAN KEBUTUHAN, TAPI KATANYA INVESTASI",
    line: "Investasi yang return-nya diukur pakai likes.",
    ids: [
      "macbook-air-m5",
      "ipad-a16",
      "sony-zv-e10-ii",
      "hyperx-quadcast-s",
      "ikea-markus",
      "fjallraven-kanken",
      "seiko-5-srpd53",
      "levis-501-original",
      "dji-mic-mini",
      "logitech-g-pro-x-superlight-2",
    ],
  },
];

export function productsIn(ids: string[]): Product[] {
  const map = new Map(products.map((p) => [p.productId, p]));
  return ids.map((id) => map.get(id)).filter((p): p is Product => Boolean(p));
}

/** Like-for-like groups for the regret tool, so a phone is swapped for a phone, not for earbuds. */
const altGroups: Record<string, string[]> = {
  phone: ["iphone-17-pro-max", "iphone-17-pro", "iphone-17", "iphone-16", "galaxy-s26-ultra", "galaxy-a57", "redmi-note-15-pro", "xiaomi-15t"],
  laptop: ["macbook-air-m5", "macbook-pro-m5", "zenbook-14-oled", "rog-strix-g16", "lenovo-loq-15", "acer-nitro-v15"],
  tablet: ["ipad-a16", "galaxy-tab-s10-fe"],
  sneaker: [
    "nike-air-force-1-07",
    "nike-dunk-low-retro",
    "air-jordan-1-low",
    "adidas-samba-og",
    "adidas-gazelle",
    "adidas-campus-00s",
    "new-balance-530",
    "new-balance-9060",
    "onitsuka-mexico-66",
    "converse-chuck-70-hi",
  ],
  top: ["uniqlo-airism-oversized-tee", "levis-trucker-jacket", "nike-tech-fleece-hoodie", "adidas-firebird-track-top", "fjallraven-expedition-x-latt"],
  bag: ["fjallraven-kanken", "kanken-laptop-13", "eiger-macaca-digi-25"],
  care: ["skintific-5x-ceramide-gel", "originote-hyalucera", "cosrx-snail-96", "somethinc-niacinamide-max"],
  sunscreen: ["skintific-serum-sunscreen", "originote-ceramella-sunscreen", "wardah-uv-shield-gel", "azarine-hydrasoothe"],
  perfume: ["dior-sauvage-edt", "ysl-y-edp", "versace-eros-edp", "jo-malone-wood-sage"],
  bottle: ["stanley-quencher-40oz", "hydro-flask-32oz", "starbucks-reserve-tumbler"],
  speaker: ["jbl-flip-7", "marshall-emberton-iii"],
  watch: ["gshock-ga-2100", "seiko-5-srpd53", "apple-watch-se-3"],
  console: ["ps5-slim-digital", "nintendo-switch-2"],
  camera: ["fujifilm-x100vi", "sony-zv-e10-ii", "gopro-hero13-black", "dji-osmo-pocket-3"],
  coffee: ["kopi-kenangan-mantan", "starbucks-vanilla-latte"],
  brew: ["hario-v60-02", "timemore-c2-max"],
  ride: ["honda-scoopy", "yamaha-fazzio", "honda-vario-160", "yamaha-aerox-155", "yamaha-nmax-turbo", "brompton-c-line-explore"],
};
const groupOf = new Map(Object.entries(altGroups).flatMap(([g, ids]) => ids.map((id) => [id, g] as const)));

/** Like-for-like product kind (phone, laptop, sneaker, ...), when the catalog defines one. */
export const productKind = (id: string) => groupOf.get(id);

/** Cheapest in-stock product of the same kind that costs less. Used by the regret tool. */
export function cheaperAlternative(product: Product): Product | undefined {
  const group = groupOf.get(product.productId);
  if (!group) return undefined;
  const ids = altGroups[group];
  return products
    .filter(
      (p) =>
        ids.includes(p.productId) &&
        p.productId !== product.productId &&
        p.price < product.price &&
        p.availability !== "out_of_stock",
    )
    .sort((a, b) => a.price - b.price)[0];
}

export const trendingIds = [
  "iphone-17-pro",
  "nike-dunk-low-retro",
  "airpods-pro-3",
  "nintendo-switch-2",
  "skintific-5x-ceramide-gel",
  "fujifilm-x100vi",
  "onitsuka-mexico-66",
  "dji-osmo-pocket-3",
];

export const featuredIds = [
  "iphone-17",
  "nike-air-force-1-07",
  "macbook-air-m5",
  "fjallraven-kanken",
  "yamaha-fazzio",
];
