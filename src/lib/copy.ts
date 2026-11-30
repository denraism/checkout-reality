import type { CartLine, CategoryId, NeedTag, Product } from "@/lib/types";
import { getProduct, COFFEE_REFERENCE } from "@/lib/data/products";
import type { ScenarioResult } from "@/lib/finance/calc";
import type { PayMethod } from "@/lib/finance/scenarios";
import { categories } from "@/lib/data/catalog";
import { formatIDR } from "@/lib/finance/format";

export interface Basket {
  items: { product: Product; qty: number; subtotal: number; tag?: NeedTag }[];
  total: number;
  count: number;
}

export function toBasket(lines: CartLine[]): Basket {
  let total = 0;
  let count = 0;
  const items = lines
    .map((l) => {
      const product = getProduct(l.productId);
      if (!product) return null;
      const subtotal = product.price * l.qty;
      total += subtotal;
      count += l.qty;
      return { product, qty: l.qty, subtotal, tag: l.tag };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  return { items, total, count };
}

export function basketStats(b: Basket) {
  const byCat = new Map<string, number>();
  let wants = 0;
  let needs = 0;
  let depends = 0;
  let fomo = 0;
  let status = 0;
  for (const { product, qty, subtotal, tag } of b.items) {
    byCat.set(product.category, (byCat.get(product.category) ?? 0) + qty);
    // The visitor's own label wins; otherwise fall back to the catalog's classification.
    if (tag === "pengen" || (!tag && product.need === "keinginan")) wants += subtotal;
    else if (tag === "butuh" || (!tag && product.need === "kebutuhan")) needs += subtotal;
    else depends += subtotal;
    if (product.badges.includes("FOMO APPROVED")) fomo += qty;
    if (product.badges.includes("STATUS SYMBOL") || product.badges.includes("GENGSI LEVEL 99")) status += qty;
  }
  const total = b.total || 1;
  return {
    byCat,
    wants,
    needs,
    depends,
    wantsShare: wants / total,
    needsShare: needs / total,
    fomo,
    status,
    categories: byCat.size,
    count: (c: string) => byCat.get(c) ?? 0,
  };
}

/** Only what the visitor marked themselves, for the needs-vs-wants chart. */
export function taggedSplit(b: Basket) {
  let butuh = 0;
  let pengen = 0;
  let untagged = 0;
  for (const it of b.items) {
    if (it.tag === "butuh") butuh += it.subtotal;
    else if (it.tag === "pengen") pengen += it.subtotal;
    else untagged += it.subtotal;
  }
  const taggedCount = b.items.filter((i) => i.tag).length;
  return { butuh, pengen, untagged, taggedCount, allTagged: taggedCount === b.items.length };
}

/** How many cups of the reference iced coffee an amount buys. */
export const cupsOf = (amount: number) => Math.floor(amount / COFFEE_REFERENCE.price);

// ───────────────────────────── Cart mood line

export function cartMood(b: Basket): { title: string; line: string } {
  const s = basketStats(b);
  if (b.count === 0)
    return { title: "Keranjangmu kosong.", line: "Dompetmu belum pernah selega ini. Nikmati selagi bisa." };
  if (b.total >= 100_000_000)
    return {
      title: "Ini bukan keranjang, ini portofolio.",
      line: "Total belanjamu lewat Rp100 juta. Diskon 70%, saldo hilang 100%.",
    };
  if (s.count("transportasi") > 0 && b.total >= 20_000_000)
    return { title: "Ada kendaraan di keranjang.", line: "Ini bukan impulse buying lagi. Ini impulse kredit." };
  if (b.total >= 50_000_000)
    return { title: "Keranjangmu penuh.", line: "Dompetmu sedang mengajukan keberatan resmi." };
  if (s.count("sneakers") >= 3)
    return { title: `${s.count("sneakers")} pasang sneakers.`, line: "Kakimu masih dua, terakhir kami cek." };
  if (s.count("gadget") >= 2)
    return { title: "Dua gadget sekaligus.", line: "Satu untuk dipamerkan, satu untuk mengecek tagihan." };
  if (s.count("skincare") >= 4)
    return { title: "Rak skincare menuju penuh.", line: "Rutinitasnya kita lihat minggu depan. Pembeliannya sekarang." };
  if (b.total >= 20_000_000)
    return { title: "Lumayan juga, ya.", line: "Apakah semuanya kebutuhan, atau hanya ingin terlihat sukses?" };
  if (s.wantsShare >= 0.8 && b.count >= 2)
    return { title: "Katanya butuh.", line: "Ternyata cuma pengen. Tidak apa-apa, asal kamu jujur." };
  if (s.needsShare >= 0.8)
    return { title: "Isinya kebanyakan kebutuhan.", line: "Kami tidak punya bahan roasting. Jujur, agak kecewa." };
  if (s.count("kopi") > 0)
    return { title: "Ada kopi di keranjang.", line: "Kebiasaan kecil, angka besar kalau dikali sebulan." };
  return { title: "Keranjang mulai terisi.", line: "Keranjang penuh, masa depan masih loading." };
}

/** One-liners shown when something is added to the cart. Rotates by product id. */
const addLines = [
  "Masuk keranjang. Masuk tagihan menyusul.",
  "Barangnya limited edition, uangmu juga limited.",
  "Self-reward setiap hari, self-control kapan?",
  "Your wishlist is rich. Your wallet is not.",
  "Selamat datang di dunia di mana gengsi bisa dicicil.",
  "Ditambahkan. Masa depanmu sudah diberi tahu.",
];
export function addedLine(id: string, nth: number) {
  let h = nth;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return addLines[h % addLines.length];
}

// ───────────────────────────── Report: evaluation and lessons

export interface ReportInput {
  basket: Basket;
  method: PayMethod;
  result: ScenarioResult;
  /** Virtual budget before checkout. */
  budget: number;
  /** Installment months, for wording. */
  months: number;
  /** "Due" label for the last bill (month name or paylater date). */
  lastDue?: string;
}

/** Spend per category, biggest first. */
export function categorySpend(b: Basket): { id: CategoryId; label: string; amount: number; share: number }[] {
  const by = new Map<CategoryId, number>();
  for (const it of b.items) by.set(it.product.category, (by.get(it.product.category) ?? 0) + it.subtotal);
  return [...by.entries()]
    .map(([id, amount]) => ({ id, label: categoryLabel(id), amount, share: b.total ? amount / b.total : 0 }))
    .sort((x, y) => y.amount - x.amount);
}

const categoryLabel = (id: CategoryId) => categories.find((c) => c.id === id)?.label ?? id;

const joinId = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} dan ${xs[xs.length - 1]}`);

/** "Hasil Simulasi Belanja Kamu": plain, factual sentences. No labels, no judgement of real finances. */
export function evaluation({ basket, method, result, budget, months, lastDue }: ReportInput): string[] {
  const out: string[] = [];
  const pct = budget > 0 ? Math.round((basket.total / budget) * 100) : 0;
  if (budget > 0 && basket.total <= budget) out.push(`Kamu menggunakan ${pct}% dari budget simulasi.`);
  else if (budget > 0) out.push(`Total belanjamu ${pct}% dari budget simulasi, melewati budget sebesar ${formatIDR(basket.total - budget)}.`);

  const cats = categorySpend(basket);
  if (cats.length === 1) out.push(`Seluruh pengeluaran berasal dari kategori ${cats[0].label}.`);
  else if (cats.length > 1) {
    const top = cats.filter((c, i) => i < 2 && c.share >= 0.2).map((c) => c.label);
    out.push(`Sebagian besar pengeluaran berasal dari kategori ${joinId(top.length ? top : [cats[0].label])}.`);
  }

  if (method === "cash") out.push("Kamu membayar langsung, jadi tidak ada tagihan di bulan berikutnya.");
  else if (method === "installment")
    out.push(
      `Kamu memilih cicilan ${months} bulan: ${formatIDR(result.monthly)} per bulan${lastDue ? ` sampai ${lastDue}` : ""}${
        result.extraCost > 0 ? `, dengan tambahan ${formatIDR(result.extraCost)} dari bunga dan biaya simulasi` : ""
      }.`,
    );
  else out.push(`Kamu memilih bayar nanti. Tagihan ${formatIDR(result.totalRepayment)} menunggu${lastDue ? ` pada ${lastDue}` : " bulan depan"}.`);

  const s = basketStats(basket);
  if (s.wantsShare >= 0.5) out.push("Sebagian besar isi keranjang termasuk keinginan. Pertimbangkan kembali apakah semua barang benar-benar dibutuhkan.");
  else if (budget > 0 && basket.total > budget) out.push("Pertimbangkan kembali barang mana yang paling dibutuhkan, lalu tunda sisanya.");
  else out.push("Isi keranjangmu didominasi kebutuhan dan masih dalam budget simulasi.");
  return out;
}

/** Up to three lessons, picked from what actually happened in this simulation. */
export function lessons({ basket, method, result, budget }: ReportInput): { title: string; body: string }[] {
  const s = basketStats(basket);
  const out: { title: string; body: string }[] = [];
  const over = budget > 0 && basket.total > budget;

  if (method === "installment" && result.extraCost > 0)
    out.push({
      title: "Bunga membuat barang yang sama jadi lebih mahal",
      body: `Di skenario ini kamu membayar ${formatIDR(result.extraCost)} lebih banyak dibanding bayar langsung, hanya karena pembayarannya dibagi.`,
    });
  if (method === "installment" && result.extraCost === 0)
    out.push({
      title: "Cicilan 0% tetap mengikat bulan berikutnya",
      body: `Tidak ada bunga, tapi ${formatIDR(result.monthly)} sudah punya tujuan setiap bulan. Ruang untuk kebutuhan lain jadi lebih sempit.`,
    });
  if (method === "paylater")
    out.push({
      title: "Bayar nanti tetap harus dibayar",
      body: "Paylater menunda kewajiban, bukan menghapusnya. Kalau telat, biaya bisa bertambah setiap hari.",
    });
  if (method === "cash" && !over)
    out.push({
      title: "Bayar langsung menjaga bulan depan tetap bebas",
      body: "Tidak ada tagihan yang menunggu. Yang berkurang hanya budget hari ini, dan angkanya jelas.",
    });
  if (over)
    out.push({
      title: "Urutkan prioritas, lalu tunda sisanya",
      body: "Kalau keranjang melewati budget, beli yang paling dibutuhkan dulu. Sisanya simpan di wishlist dan lihat lagi beberapa hari kemudian.",
    });
  if (s.wantsShare >= 0.5)
    out.push({
      title: "Beri jeda untuk barang keinginan",
      body: "Tunggu 72 jam sebelum membeli barang yang hanya kamu inginkan. Kalau masih mau dan budget-nya ada, belilah dengan tenang.",
    });
  if (s.count("kopi") > 0)
    out.push({
      title: "Kebiasaan kecil juga punya total",
      body: `Satu ${COFFEE_REFERENCE.productName} sehari selama sebulan sekitar ${formatIDR(COFFEE_REFERENCE.price * 30)}. Tidak harus berhenti, cukup sadar angkanya.`,
    });
  out.push({
    title: "Pisahkan butuh dan pengen sebelum checkout",
    body: "Pertanyaan sederhana sebelum membayar sering lebih berguna daripada kalkulator mana pun.",
  });
  return out.slice(0, 3);
}

// ───────────────────────────── Statement one-liners

export const statementLines = [
  "Selamat! Kamu berhasil memindahkan masalah hari ini ke bulan depan.",
  "Barangnya datang besok. Tagihannya datang tepat waktu.",
  "Uang masa depan sudah punya pekerjaan.",
  "Congratulations. You have successfully purchased another financial responsibility.",
];
