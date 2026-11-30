/**
 * Contextual "Cek realita" notes. Each note follows the same short format:
 * Situasi → Pertanyaan → Penjelasan → Pelajaran.
 *
 * Every question has two answers. The first answer is the one that points to a considered,
 * needed purchase; the second points to an impulse or a want. Nothing here judges the visitor's
 * real finances: the only money involved is the virtual budget.
 */
import type { Product } from "@/lib/types";
import type { Basket } from "@/lib/copy";
import { productKind } from "@/lib/data/catalog";
import { formatIDR } from "@/lib/finance/format";
import { COFFEE_REFERENCE } from "@/lib/data/products";

export interface Question {
  q: string;
  /** [considered answer, impulse answer] */
  options: [string, string];
}

export interface Insight {
  id: string;
  situasi: string;
  pertanyaan: Question[];
  penjelasan: string;
  pelajaran: string;
}

const name = (p: Product) => `${p.brand} ${p.productName}`;

function discountInsight(p: Product): Insight {
  return {
    id: "diskon",
    situasi: `${name(p)} sedang diskon di sumber harganya.`,
    pertanyaan: [
      { q: "Apakah kamu memang membutuhkan barang ini?", options: ["Butuh", "Belum tentu"] },
      { q: "Kamu tertarik karena produknya atau karena diskonnya?", options: ["Produknya", "Diskonnya"] },
      { q: "Tetap akan dibeli kalau tidak ada promo?", options: ["Tetap beli", "Mungkin tidak"] },
    ],
    penjelasan: "Diskon membuat harga terasa murah, padahal uang tetap keluar. Yang kamu hemat hanya selisihnya, bukan totalnya.",
    pelajaran: "Beli karena butuh, bukan karena potongan harga.",
  };
}

function overBudgetInsight(p: Product, remaining: number): Insight {
  return {
    id: "melebihi-budget",
    situasi: `Harga ${formatIDR(p.price)} lebih besar dari sisa budget simulasimu (${formatIDR(Math.max(0, remaining))}).`,
    pertanyaan: [
      { q: "Apakah barang ini lebih penting dari isi keranjangmu sekarang?", options: ["Lebih penting", "Tidak juga"] },
      { q: "Bisakah kamu menunggu dan menabung dulu?", options: ["Bisa menunggu", "Mau sekarang"] },
      { q: "Apakah kamu tergoda membayar dengan cicilan atau paylater?", options: ["Tidak", "Tergoda"] },
    ],
    penjelasan: "Saat harga melewati budget, cicilan dan paylater terasa seperti jalan keluar. Padahal bebannya hanya pindah ke bulan berikutnya.",
    pelajaran: "Kalau belum terjangkau sekarang, menabung dulu hampir selalu lebih murah.",
  };
}

function categoryInsight(p: Product): Insight | null {
  const kind = productKind(p.productId);
  switch (p.category) {
    case "sneakers":
      if (p.price < 1_000_000) return null;
      return {
        id: "sneakers",
        situasi: `Kamu melihat sneakers seharga ${formatIDR(p.price)}.`,
        pertanyaan: [
          { q: "Apakah sepatu lamamu sudah tidak bisa dipakai?", options: ["Sudah tidak bisa", "Masih bisa"] },
          { q: "Kamu membeli karena kebutuhan atau karena tren?", options: ["Kebutuhan", "Tren"] },
          { q: "Apakah harganya sepadan dengan manfaatnya?", options: ["Sepadan", "Belum yakin"] },
        ],
        penjelasan: "Tren dan rilisan terbatas bisa memengaruhi keputusan. Barang yang menarik belum tentu menjadi kebutuhan.",
        pelajaran: "Pertimbangkan manfaat dan prioritas sebelum membeli.",
      };
    case "gadget":
      if (kind === "phone")
        return {
          id: "smartphone",
          situasi: `Kamu melihat ${name(p)} seharga ${formatIDR(p.price)}.`,
          pertanyaan: [
            { q: "Apakah HP-mu sekarang sudah tidak memenuhi kebutuhan?", options: ["Sudah tidak", "Masih cukup"] },
            { q: "Apakah fitur tambahannya benar-benar kamu perlukan?", options: ["Perlu", "Cuma menarik"] },
            { q: "Apakah model terbaru memberi manfaat yang sepadan?", options: ["Sepadan", "Belum tentu"] },
          ],
          penjelasan: "HP baru sering dibeli karena modelnya baru, bukan karena HP lama rusak. Selisih fiturnya kadang hanya terasa di minggu pertama.",
          pelajaran: "Ganti perangkat saat kebutuhan berubah, bukan saat model baru rilis.",
        };
      return {
        id: "gadget",
        situasi: `${name(p)} masuk daftar inginmu.`,
        pertanyaan: [
          { q: "Apakah ini menggantikan perangkat yang rusak?", options: ["Ya, menggantikan", "Menambah koleksi"] },
          { q: "Akan kamu pakai setiap hari?", options: ["Setiap hari", "Sesekali"] },
          { q: "Ada alternatif yang lebih murah dengan fungsi sama?", options: ["Tidak ada", "Ada"] },
        ],
        penjelasan: "Aksesori gadget terasa kecil satu per satu, tapi cepat menumpuk.",
        pelajaran: "Hitung seberapa sering kamu akan memakainya sebelum membeli.",
      };
    case "komputer":
      return {
        id: "komputer",
        situasi: `Kamu melihat ${name(p)} seharga ${formatIDR(p.price)}.`,
        pertanyaan: [
          { q: "Apakah ini untuk tugas yang benar-benar kamu kerjakan?", options: ["Ya, untuk tugas", "Lebih untuk gaya"] },
          { q: "Apakah spesifikasinya sesuai kebutuhan, tidak berlebihan?", options: ["Sesuai", "Berlebihan"] },
          { q: "Perangkatmu sekarang sudah tidak sanggup?", options: ["Tidak sanggup", "Masih sanggup"] },
        ],
        penjelasan: "Laptop dan aksesori kerja mudah dibenarkan sebagai investasi, padahal sering dipakai untuk hal yang sama seperti sebelumnya.",
        pelajaran: "Investasi itu kalau dipakai untuk menghasilkan atau belajar, bukan hanya karena terasa produktif.",
      };
    case "fashion":
      return {
        id: "fashion",
        situasi: `${name(p)} seharga ${formatIDR(p.price)} terlihat cocok dengan outfit impianmu.`,
        pertanyaan: [
          { q: "Berapa kali kamu akan memakainya dalam sebulan?", options: ["Sering", "Sesekali"] },
          { q: "Sudah punya pakaian serupa di lemari?", options: ["Belum punya", "Sudah punya"] },
          { q: "Cocok dengan cuaca dan kegiatanmu sehari-hari?", options: ["Cocok", "Kurang cocok"] },
        ],
        penjelasan: "Hitung harga per pemakaian: barang mahal yang sering dipakai bisa lebih hemat dari barang murah yang jarang dipakai.",
        pelajaran: "Belanja pakaian berdasarkan pemakaian, bukan foto di timeline.",
      };
    case "skincare":
      return {
        id: "skincare",
        situasi: `${name(p)} sedang ramai dibicarakan.`,
        pertanyaan: [
          { q: "Produk serupa di rakmu sudah habis?", options: ["Sudah habis", "Masih ada"] },
          { q: "Kamu memilihnya karena cocok untuk kulitmu atau karena viral?", options: ["Cocok", "Karena viral"] },
          { q: "Akan kamu pakai rutin sampai habis?", options: ["Rutin", "Belum tentu"] },
        ],
        penjelasan: "Skincare yang tidak terpakai sampai kedaluwarsa adalah pengeluaran tanpa manfaat.",
        pelajaran: "Habiskan yang ada dulu, lalu beli yang benar-benar cocok.",
      };
    case "parfum":
      return {
        id: "parfum",
        situasi: `${name(p)} seharga ${formatIDR(p.price)}.`,
        pertanyaan: [
          { q: "Parfummu yang sekarang sudah habis?", options: ["Sudah habis", "Masih ada"] },
          { q: "Kamu membeli untuk dirimu atau untuk kesan ke orang lain?", options: ["Untuk diriku", "Untuk kesan"] },
          { q: "Sudah mencoba versi sampel yang lebih murah?", options: ["Sudah", "Belum"] },
        ],
        penjelasan: "Barang perawatan premium sering dibeli untuk citra. Citra memang penting, tapi ada batasnya.",
        pelajaran: "Coba ukuran kecil dulu sebelum membeli botol besar.",
      };
    case "lifestyle":
      return {
        id: "lifestyle",
        situasi: `${name(p)} terlihat seperti barang yang “semua orang punya”.`,
        pertanyaan: [
          { q: "Apakah ini menggantikan barang yang rusak?", options: ["Menggantikan", "Menambah koleksi"] },
          { q: "Akan tetap kamu pakai setahun lagi?", options: ["Tetap dipakai", "Belum tentu"] },
          { q: "Ingin karena fungsinya atau karena sedang tren?", options: ["Fungsinya", "Trennya"] },
        ],
        penjelasan: "Barang gaya hidup cepat berganti tren. Yang hari ini wajib punya, tahun depan bisa terlupakan.",
        pelajaran: "Pilih barang yang tetap berguna setelah trennya lewat.",
      };
    case "gaming":
      return {
        id: "gaming",
        situasi: `${name(p)} bisa melengkapi setup-mu.`,
        pertanyaan: [
          { q: "Berapa jam per minggu kamu akan memakainya?", options: ["Banyak", "Sedikit"] },
          { q: "Perangkatmu sekarang menghambat permainanmu?", options: ["Menghambat", "Tidak juga"] },
          { q: "Masih ada prioritas lain yang belum terpenuhi?", options: ["Tidak ada", "Ada"] },
        ],
        penjelasan: "Hiburan itu penting. Masalahnya muncul saat setup terus di-upgrade sementara kebutuhan lain menunggu.",
        pelajaran: "Nikmati hiburan dalam batas budget hiburanmu.",
      };
    case "kamera":
      return {
        id: "kamera",
        situasi: `${name(p)} seharga ${formatIDR(p.price)} untuk membuat konten.`,
        pertanyaan: [
          { q: "Konten apa yang akan kamu buat minggu depan?", options: ["Sudah ada rencana", "Belum tahu"] },
          { q: "Kamera HP-mu benar-benar tidak cukup?", options: ["Tidak cukup", "Sebenarnya cukup"] },
          { q: "Alat ini akan menghasilkan sesuatu untukmu?", options: ["Ya", "Belum tentu"] },
        ],
        penjelasan: "Alat konten sering dibeli sebelum kebiasaan membuat konten terbentuk.",
        pelajaran: "Mulai dari yang ada, upgrade saat alatnya benar-benar membatasi.",
      };
    case "kopi":
      return {
        id: "kopi",
        situasi:
          p.price < 100_000
            ? `${name(p)} seharga ${formatIDR(p.price)} sekali beli.`
            : `${name(p)} untuk ritual kopimu.`,
        pertanyaan: [
          { q: "Berapa kali seminggu kamu membelinya?", options: ["Jarang", "Hampir tiap hari"] },
          { q: "Ini kebutuhan atau momen menyenangkan?", options: ["Kebutuhan", "Momen menyenangkan"] },
          { q: "Sudah kamu hitung totalnya sebulan?", options: ["Sudah", "Belum"] },
        ],
        penjelasan: `Pengeluaran kecil yang rutin terasa ringan. ${COFFEE_REFERENCE.productName} setiap hari selama sebulan sekitar ${formatIDR(COFFEE_REFERENCE.price * 30)}.`,
        pelajaran: "Tidak perlu berhenti, cukup sadar angkanya.",
      };
    case "kuliah":
      return {
        id: "kuliah",
        situasi: `${name(p)} untuk kebutuhan kuliah.`,
        pertanyaan: [
          { q: "Apakah ini benar-benar mendukung kuliahmu?", options: ["Ya", "Lebih ke keinginan"] },
          { q: "Ada pilihan yang lebih terjangkau dengan fungsi sama?", options: ["Tidak ada", "Ada"] },
          { q: "Bisa dipinjam atau dipakai bersama teman?", options: ["Tidak bisa", "Bisa"] },
        ],
        penjelasan: "Tidak semua yang berlabel “untuk kuliah” itu kebutuhan. Versi premium sering hanya menambah gengsi.",
        pelajaran: "Penuhi kebutuhan dengan versi yang cukup, bukan versi yang paling mahal.",
      };
    case "transportasi":
      return {
        id: "transportasi",
        situasi: `${name(p)} seharga ${formatIDR(p.price)}.`,
        pertanyaan: [
          { q: "Kendaraan ini untuk mobilitas harian yang benar-benar kamu perlukan?", options: ["Ya", "Lebih ke gaya"] },
          { q: "Sudah menghitung bensin, servis, dan pajaknya?", options: ["Sudah", "Belum"] },
          { q: "Tipe yang lebih sederhana tidak cukup?", options: ["Tidak cukup", "Sebenarnya cukup"] },
        ],
        penjelasan: "Harga kendaraan hanya awal. Biaya rutinnya ikut datang setiap bulan.",
        pelajaran: "Pilih kendaraan berdasarkan kebutuhan perjalanan, lalu hitung biaya rutinnya.",
      };
    default:
      return null;
  }
}

function fomoInsight(p: Product): Insight {
  return {
    id: "fomo",
    situasi: `${name(p)} sedang ramai di timeline.`,
    pertanyaan: [
      { q: "Kamu menginginkannya sebelum melihatnya ramai?", options: ["Sudah sebelumnya", "Baru setelah ramai"] },
      { q: "Masih ingin kalau tidak ada yang memamerkannya?", options: ["Masih ingin", "Mungkin tidak"] },
      { q: "Takut ketinggalan atau memang butuh?", options: ["Memang butuh", "Takut ketinggalan"] },
    ],
    penjelasan: "FOMO membuat keputusan terasa mendesak. Barang yang sama hampir selalu masih tersedia minggu depan.",
    pelajaran: "Beri jeda sebelum membeli barang yang sedang viral.",
  };
}

/**
 * Notes for one product, most relevant first. Discount and over-budget notes come before the
 * category note because they are about the decision happening right now.
 */
export function productInsights(p: Product, remaining?: number): Insight[] {
  const out: Insight[] = [];
  if (remaining !== undefined && p.price > remaining) out.push(overBudgetInsight(p, remaining));
  if (p.promoPrice) out.push(discountInsight(p));
  const cat = categoryInsight(p);
  if (cat) out.push(cat);
  if (p.badges.includes("FOMO APPROVED") && out.length < 3) out.push(fomoInsight(p));
  return out;
}

/** Cart-wide notes (at most two) about the shape of the whole basket. */
export function cartInsights(basket: Basket, balance: number, addedAt: number[]): Insight[] {
  const out: Insight[] = [];
  if (basket.total > balance) {
    out.push({
      id: "keranjang-melebihi",
      situasi: `Keranjangmu ${formatIDR(basket.total)}, budget simulasimu ${formatIDR(balance)}.`,
      pertanyaan: [
        { q: "Bisakah satu atau dua barang ditunda?", options: ["Bisa", "Tidak mau"] },
        { q: "Semua barang di keranjang sama pentingnya?", options: ["Tidak, ada prioritas", "Semua penting"] },
      ],
      penjelasan: "Saat keranjang melewati budget, ada dua pilihan: mengurangi barang, atau menunda pembayaran dengan biaya tambahan.",
      pelajaran: "Urutkan berdasarkan prioritas. Yang paling bawah, tunda dulu.",
    });
  }
  const byKind = new Map<string, number>();
  for (const it of basket.items) {
    const k = productKind(it.product.productId) ?? it.product.category;
    byKind.set(k, (byKind.get(k) ?? 0) + it.qty);
  }
  const dup = [...byKind.entries()].find(([, n]) => n >= 2);
  if (dup) {
    out.push({
      id: "barang-sejenis",
      situasi: `Ada ${dup[1]} barang sejenis di keranjangmu.`,
      pertanyaan: [
        { q: "Masing-masing punya fungsi yang berbeda?", options: ["Berbeda", "Mirip"] },
        { q: "Kalau harus memilih satu, sudah tahu yang mana?", options: ["Sudah tahu", "Belum"] },
      ],
      penjelasan: "Barang sejenis sering dibeli karena sulit memilih, bukan karena semuanya dibutuhkan.",
      pelajaran: "Pilih satu yang paling sesuai, sisanya simpan di wishlist.",
    });
  }
  const recent = addedAt.filter((t) => Date.now() - t < 3 * 60_000).length;
  if (out.length < 2 && recent >= 3) {
    out.push({
      id: "belanja-cepat",
      situasi: `${recent} barang masuk keranjang dalam tiga menit terakhir.`,
      pertanyaan: [
        { q: "Semua barang ini sudah kamu rencanakan sebelumnya?", options: ["Sudah direncanakan", "Spontan"] },
        { q: "Akan tetap kamu pilih kalau menunggu sehari?", options: ["Tetap", "Belum tentu"] },
      ],
      penjelasan: "Keputusan yang cepat sering dipicu suasana, bukan kebutuhan.",
      pelajaran: "Beri jeda sebelum checkout.",
    });
  }
  return out.slice(0, 2);
}

export type Answers = (0 | 1 | null)[];

/** Short verdict once every question has an answer. 0 = considered answer, 1 = impulse answer. */
export function verdictFor(answers: Answers): { tone: "ok" | "mixed" | "want"; text: string } | null {
  if (!answers.length || answers.some((a) => a === null)) return null;
  const considered = answers.filter((a) => a === 0).length;
  if (considered === answers.length)
    return { tone: "ok", text: "Alasanmu kuat. Kalau budget-nya cukup, ini keputusan yang sudah dipikirkan." };
  if (considered === 0)
    return { tone: "want", text: "Sepertinya ini lebih ke keinginan sesaat. Tidak apa-apa, asal kamu sadar." };
  return { tone: "mixed", text: "Ada keraguan. Coba simpan di wishlist dan lihat lagi beberapa hari lagi." };
}
