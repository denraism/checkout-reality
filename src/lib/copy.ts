import type { CategoryId } from "@/lib/types";
import { COFFEE_REFERENCE } from "@/lib/data/products";
import type { CartItem } from "@/lib/cart";
import type { ScenarioResult } from "@/lib/finance/calc";
import type { PayMethod, SimSettings } from "@/lib/finance/scenarios";
import { categories } from "@/lib/data/catalog";
import { formatIDR, formatPct } from "@/lib/finance/format";

/** Wording for the result page. Plain, factual sentences built only from the simulation's own numbers. */

export interface ReportInput {
  items: CartItem[];
  total: number;
  count: number;
  method: PayMethod;
  settings: SimSettings;
  result: ScenarioResult;
  /** Last installment month, or the paylater due date, already formatted. */
  lastDue?: string;
}

/** Spend per category, biggest first. */
export function categorySpend(items: CartItem[], total: number): { id: CategoryId; label: string; amount: number; share: number }[] {
  const by = new Map<CategoryId, number>();
  for (const it of items) by.set(it.product.category, (by.get(it.product.category) ?? 0) + it.subtotal);
  return [...by.entries()]
    .map(([id, amount]) => ({ id, label: categories.find((c) => c.id === id)?.label ?? id, amount, share: total ? amount / total : 0 }))
    .sort((x, y) => y.amount - x.amount);
}

const joinId = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} dan ${xs[xs.length - 1]}`);

export function evaluation({ items, total, count, method, settings, result, lastDue }: ReportInput): string[] {
  const out: string[] = [`Total belanjamu ${formatIDR(total)} untuk ${count} barang.`];

  const cats = categorySpend(items, total);
  if (cats.length === 1) out.push(`Seluruhnya dari kategori ${cats[0].label}.`);
  else if (cats.length > 1) {
    const top = cats.filter((c, i) => i < 2 && c.share >= 0.2).map((c) => c.label);
    out.push(`Sebagian besar dari kategori ${joinId(top.length ? top : [cats[0].label])}.`);
  }

  if (method === "cash") out.push("Kamu membayar tunai, jadi pembayaran selesai tanpa kewajiban tagihan lanjutan.");
  else if (method === "installment") {
    const { months, ratePct } = settings.installment;
    out.push(
      `Kamu memilih cicilan ${months} bulan dengan bunga simulasi ${formatPct(ratePct, 1)} per bulan: ${formatIDR(result.monthly)} per bulan${
        lastDue ? ` sampai ${lastDue}` : ""
      }.`,
    );
    if (result.totalInterest > 0) out.push(`Total bunganya ${formatIDR(result.totalInterest)}, jadi total tagihanmu ${formatIDR(result.totalRepayment)}.`);
  } else {
    out.push(
      `Kamu memilih Paylater dengan biaya simulasi ${formatPct(settings.paylater.feePct, 1)}. Tagihan ${formatIDR(result.totalRepayment)} harus dilunasi penuh${
        lastDue ? ` paling lambat ${lastDue}` : ""
      }.`,
    );
  }
  return out;
}

/** Up to three lessons, picked from what happened in this simulation. */
export function lessons({ items, method, result }: ReportInput): { title: string; body: string }[] {
  const out: { title: string; body: string }[] = [];
  if (method === "installment" && result.totalInterest > 0)
    out.push({
      title: "Bunga membuat barang yang sama jadi lebih mahal",
      body: `Di simulasi ini kamu membayar ${formatIDR(result.totalInterest)} lebih banyak dibanding bayar tunai, hanya karena pembayarannya dibagi.`,
    });
  if (method === "installment" && result.totalInterest === 0)
    out.push({
      title: "Cicilan 0% tetap mengikat bulan berikutnya",
      body: `Tidak ada bunga, tapi ${formatIDR(result.monthly)} sudah punya tujuan setiap bulan sampai tenor selesai.`,
    });
  if (method === "paylater")
    out.push({
      title: "Bayar nanti tetap harus dibayar",
      body: "Paylater hanya menunda pembayaran. Pastikan uangnya sudah ada sebelum jatuh tempo, karena keterlambatan bisa menambah biaya.",
    });
  if (method === "cash")
    out.push({
      title: "Bayar tunai menjaga bulan depan tetap bebas",
      body: "Tidak ada tagihan yang menunggu. Yang berkurang hanya uang hari ini, dan angkanya jelas.",
    });
  out.push({
    title: "Lihat total, bukan hanya angka per bulan",
    body: "Angka per bulan terasa ringan karena kecil. Bandingkan total tagihan dengan harga barangnya sebelum memutuskan.",
  });
  if (items.some((i) => i.product.category === "kopi"))
    out.push({
      title: "Kebiasaan kecil juga punya total",
      body: `Satu ${COFFEE_REFERENCE.productName} sehari selama sebulan sekitar ${formatIDR(COFFEE_REFERENCE.price * 30)}. Tidak harus berhenti, cukup sadar angkanya.`,
    });
  out.push({
    title: "Beri jeda sebelum checkout",
    body: "Simpan dulu di keranjang dan lihat lagi beberapa hari kemudian. Kalau masih butuh dan uangnya ada, belilah dengan tenang.",
  });
  return out.slice(0, 3);
}
