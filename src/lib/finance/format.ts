const nf = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

/** Rp1.234.000 — negative values get a real minus sign. */
export function formatIDR(value: number): string {
  if (!Number.isFinite(value)) return "Rp–";
  const rounded = Math.round(value);
  const abs = nf.format(Math.abs(rounded));
  return rounded < 0 ? `−Rp${abs}` : `Rp${abs}`;
}

/** Rp1,2 jt · Rp12,5 jt · Rp1,3 M — for charts and tight spaces. */
export function formatIDRCompact(value: number): string {
  if (!Number.isFinite(value)) return "Rp–";
  const sign = value < 0 ? "−" : "";
  const v = Math.abs(value);
  if (v >= 1e12) return `${sign}Rp${nf1.format(v / 1e12)} T`;
  if (v >= 1e9) return `${sign}Rp${nf1.format(v / 1e9)} M`;
  if (v >= 1e6) return `${sign}Rp${nf1.format(v / 1e6)} jt`;
  if (v >= 1e3) return `${sign}Rp${nf1.format(v / 1e3)} rb`;
  return `${sign}Rp${nf.format(v)}`;
}

export function formatNumber(value: number, digits = 0): string {
  if (!Number.isFinite(value)) return "–";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(value);
}

export function formatPct(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "–";
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: digits }).format(value)}%`;
}

/** Reads "Rp 1.500.000", "1500000", "1,5jt" style input into an integer rupiah amount. */
export function parseIDR(input: string): number {
  const s = input.trim().toLowerCase();
  if (!s) return 0;
  const jt = s.match(/^([\d.,]+)\s*(jt|juta)$/);
  if (jt) return Math.round(parseFloat(jt[1].replace(/\./g, "").replace(",", ".")) * 1_000_000) || 0;
  const rb = s.match(/^([\d.,]+)\s*(rb|ribu|k)$/);
  if (rb) return Math.round(parseFloat(rb[1].replace(/\./g, "").replace(",", ".")) * 1_000) || 0;
  const digits = s.replace(/[^\d]/g, "");
  return digits ? Math.min(Number(digits), 1e13) : 0;
}

const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const monthsLong = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** "29 Nov 2026" from an ISO date (date-only strings are read as local dates). */
export function formatDate(iso: string, long = false): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m) return iso;
  const name = long ? monthsLong[m - 1] : months[m - 1];
  return d ? `${d} ${name} ${y}` : `${name} ${y}`;
}

/** Month label n months after a start date, e.g. "Jan 2027". */
export function monthLabel(start: Date, offset: number): string {
  const d = new Date(start.getFullYear(), start.getMonth() + offset, 1);
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}
