import type { CartLine, NeedTag, Product } from "@/lib/types";
import { getProduct, COFFEE_REFERENCE } from "@/lib/data/products";
import type { Method, ScenarioResult } from "@/lib/finance/calc";
import { formatIDR, formatNumber } from "@/lib/finance/format";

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

// ───────────────────────────── Personality

export type PersonalityId = "flex" | "ceo" | "fomo" | "paylater" | "conscious";

export const personalities: Record<
  PersonalityId,
  { name: string; verdict: string; detail: string }
> = {
  flex: {
    name: "THE FLEX ADDICT",
    verdict:
      "Selamat! Kamu berhasil membangun citra sosial yang luar biasa. Sayangnya, rekeningmu tidak ikut berkembang.",
    detail: "Sebagian besar belanjamu adalah keinginan, dan banyak yang dibeli supaya terlihat.",
  },
  ceo: {
    name: "CEO OF CHECKOUT",
    verdict: "Kamu memimpin keranjang dengan visi besar, eksekusi cepat, dan tanpa rapat anggaran.",
    detail: "Banyak barang dari banyak kategori sekaligus. Ekspansinya agresif, laporan keuangannya menyusul.",
  },
  fomo: {
    name: "THE FOMO VICTIM",
    verdict: "Semua orang punya, jadi kamu juga harus punya. Algoritma media sosial bangga padamu.",
    detail: "Keranjangmu dipenuhi barang yang sedang ramai, dan keputusanmu diambil cepat.",
  },
  paylater: {
    name: "PAYLATER ENTHUSIAST",
    verdict: "Kamu percaya penuh pada dirimu di masa depan. Semoga dia juga percaya padamu.",
    detail: "Kamu memilih menunda pembayaran, dan biaya tambahannya ikut kamu bawa ke bulan-bulan berikutnya.",
  },
  conscious: {
    name: "FINANCIALLY CONSCIOUS",
    verdict: "Kamu belanja seperlunya dan tidak membayar bunga untuk gaya hidup. Kami sedikit kecewa, tapi kamu menang.",
    detail: "Belanjamu masih di dalam budget simulasi dan didominasi kebutuhan.",
  },
};

export function decidePersonality(args: {
  basket: Basket;
  method: Method;
  result: ScenarioResult;
  /** Virtual budget at checkout. */
  budget: number;
  browseMs: number;
}): PersonalityId {
  const { basket, method, result, budget, browseMs } = args;
  const s = basketStats(basket);
  const withinBudget = budget > 0 && basket.total <= budget;
  if (withinBudget && result.extraCost === 0 && s.wantsShare < 0.5) return "conscious";

  const extraRatio = basket.total > 0 ? result.extraCost / basket.total : 0;
  const fast = basket.count >= 3 && browseMs > 0 && browseMs < 4 * 60_000;
  const scores: Record<Exclude<PersonalityId, "conscious">, number> = {
    flex: s.wantsShare * 100 + s.status * 12,
    ceo: basket.count * 6 + s.categories * 9,
    fomo: s.fomo * 20 + (fast ? 30 : 0),
    paylater: (method === "paylater" ? 85 : 0) + (method !== "cash" ? extraRatio * 220 : 0),
  };
  return (Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0] as PersonalityId) ?? "flex";
}

// ───────────────────────────── Roast

export function roast(args: { basket: Basket; method: Method; result: ScenarioResult; budget: number }): string[] {
  const { basket, method, result, budget } = args;
  const s = basketStats(basket);
  const out: string[] = [];
  const top = [...basket.items].sort((a, b) => b.subtotal - a.subtotal)[0];

  if (budget > 0 && basket.total > budget) {
    out.push(
      basket.total >= budget * 2
        ? `Belanjaanmu ${formatNumber(basket.total / budget, 1)} kali budget simulasimu. Budget-nya pulang duluan.`
        : `Budget simulasimu ${formatIDR(budget)}. Belanjaanmu ${formatIDR(basket.total)}. Selisihnya bukan salah ketik.`,
    );
  }
  if (top && basket.items.length > 1) {
    const pct = Math.round((top.subtotal / basket.total) * 100);
    out.push(`${top.product.productName} sendirian menyumbang ${pct}% dari total. Satu barang, satu tanggung jawab besar.`);
  }
  if (s.count("sneakers") >= 2) out.push(`${s.count("sneakers")} pasang sneakers. Kakimu cuma dua, jadwal nongkrongmu yang banyak.`);
  if (s.count("skincare") >= 3) out.push(`${s.count("skincare")} produk skincare. Wajahmu glowing, saldo virtualmu memerah.`);
  if (s.status >= 2) out.push(`${s.status} barang berlabel gengsi. Status terkini: menunggu gajian.`);
  if (s.count("gaming") >= 2) out.push("Setup gaming lengkap. Satu-satunya yang belum level up: tabungan.");
  if (s.count("kamera") >= 1) out.push("Peralatan konten sudah siap. Sekarang tinggal cari kontennya.");
  if (s.count("transportasi") >= 1 && method !== "cash")
    out.push("Kendaraan dicicil, gaya hidup juga dicicil. Dua tangki yang harus diisi tiap bulan.");
  if (s.count("kopi") >= 1) {
    out.push(`Total keranjangmu setara ${formatNumber(cupsOf(basket.total))} gelas ${COFFEE_REFERENCE.productName}. Manis di awal, pahit di mutasi.`);
  }
  if (method === "paylater") out.push("Paylater itu bukan uang gratis. Itu uang yang belum ditagih.");
  if (method === "loan") out.push("Kamu meminjam uang untuk belanja keinginan. Bunganya tidak peduli alasanmu.");
  if (method === "installment" && result.extraCost > 0)
    out.push(`Cicilan ini menambah ${formatIDR(result.extraCost)}. Barangnya sama, harganya naik karena kesabaranmu kurang.`);
  if (s.needsShare >= 0.8) out.push("Isi keranjangmu kebanyakan kebutuhan. Kami kehabisan bahan roasting. Sebel.");
  if (out.length < 2) out.push("Keranjang penuh, masa depan masih loading.");
  return out.slice(0, 5);
}

// ───────────────────────────── Recommendations

export function recommendations(args: {
  basket: Basket;
  method: Method;
  result: ScenarioResult;
  budget: number;
}): { title: string; body: string }[] {
  const { basket, method, result, budget } = args;
  const s = basketStats(basket);
  const recs: { title: string; body: string }[] = [];

  if (method !== "cash" && budget > 0 && result.monthly > budget) {
    recs.push({
      title: "Cicilannya lebih besar dari budget",
      body: `Tagihan per bulan ${formatIDR(result.monthly)}, lebih besar dari seluruh budget simulasimu. Di dunia nyata, ini tanda barangnya belum terjangkau.`,
    });
  }
  if (budget > 0 && basket.total > budget) {
    recs.push({
      title: "Pisahkan keranjang",
      body: "Beli yang dibutuhkan dulu, sesuai budget. Sisanya simpan di wishlist dan lihat lagi 30 hari kemudian.",
    });
  }
  if (s.wantsShare >= 0.5) {
    recs.push({
      title: "Coba aturan 72 jam",
      body: "Tunggu tiga hari sebelum membeli barang keinginan. Masih mau dan uangnya ada? Beli tanpa rasa bersalah.",
    });
  }
  if (method === "paylater") {
    recs.push({
      title: "Perlakukan paylater seperti utang",
      body: "Catat jatuh temponya, jangan menumpuk tagihan di bulan yang sama, dan matikan fiturnya kalau sering tergoda.",
    });
  }
  if (method === "loan") {
    recs.push({
      title: "Jangan pinjam untuk barang konsumtif",
      body: "Kalau terpaksa meminjam, pastikan pemberi pinjaman terdaftar dan diawasi OJK. Kontak OJK 157 bisa dipakai untuk mengecek legalitas.",
    });
  }
  if (method !== "cash" && result.extraCost > 0) {
    recs.push({
      title: "Menabung dulu menghapus biayanya",
      body: `Biaya tambahan di skenario ini ${formatIDR(result.extraCost)}. Kalau menabung dulu lalu bayar tunai, biaya itu nol.`,
    });
  }
  recs.push({
    title: "Dana darurat sebelum barang impian",
    body: "Patokan umum: siapkan dana darurat 3–6 kali pengeluaran bulanan sebelum membeli barang besar.",
  });
  if (s.count("kopi") > 0) {
    recs.push({
      title: "Hitung kebiasaan kecilmu",
      body: `Satu ${COFFEE_REFERENCE.productName} sehari selama sebulan sekitar ${formatIDR(COFFEE_REFERENCE.price * 30)}. Tidak perlu berhenti, cukup sadar angkanya.`,
    });
  }
  return recs.slice(0, 4);
}

// ───────────────────────────── Statement one-liners

export const statementLines = [
  "Selamat! Kamu berhasil memindahkan masalah hari ini ke bulan depan.",
  "Barangnya datang besok. Tagihannya datang tepat waktu.",
  "Uang masa depan sudah punya pekerjaan.",
  "Congratulations. You have successfully purchased another financial responsibility.",
];
