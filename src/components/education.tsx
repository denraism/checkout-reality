"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { products, COFFEE_REFERENCE, getProduct } from "@/lib/data/products";
import { dailyRateCost, flatToEffectiveAnnual, paylaterScenario } from "@/lib/finance/calc";
import { formatDate, formatIDR, formatNumber, formatPct } from "@/lib/finance/format";
import { Button, Segmented, Slider, cx, inputClass } from "./ui";
import { MoneyInput } from "./money-input";

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("rounded-[var(--radius-panel)] border border-line bg-surface p-5 sm:p-6", className)}>{children}</div>;
}

// 1 ───────────────────────────── Impulse: 72-hour quarantine

const questions = [
  "Aku belum punya barang yang fungsinya sama.",
  "Aku tetap mau beli walaupun tidak sedang diskon.",
  "Aku bisa bayar tunai tanpa mengganggu uang makan, kos, atau kuliah.",
];

export function QuarantineWidget() {
  const [id, setId] = useState("iphone-17-pro");
  const [answers, setAnswers] = useState<(boolean | null)[]>([null, null, null]);
  const [until, setUntil] = useState<string | null>(null);
  const product = getProduct(id)!;
  const yes = answers.filter((a) => a === true).length;
  const done = answers.every((a) => a !== null);
  return (
    <Panel>
      <label htmlFor="q-item" className="text-[13px] font-semibold">
        Barang yang sedang menggoda
      </label>
      <select
        id="q-item"
        value={id}
        onChange={(e) => {
          setId(e.target.value);
          setAnswers([null, null, null]);
          setUntil(null);
        }}
        className={cx(inputClass, "mt-2")}
      >
        {products
          .filter((p) => p.need !== "kebutuhan")
          .map((p) => (
            <option key={p.productId} value={p.productId}>
              {p.brand} {p.productName} ({formatIDR(p.price)})
            </option>
          ))}
      </select>
      <ul className="mt-5 space-y-3">
        {questions.map((q, i) => (
          <li key={q} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[14px]">{q}</span>
            <Segmented
              label={q}
              value={answers[i] === null ? "–" : answers[i] ? "ya" : "tidak"}
              onChange={(v) => setAnswers(answers.map((a, j) => (j === i ? v === "ya" : a)))}
              options={[
                { value: "ya", label: "Ya" },
                { value: "tidak", label: "Tidak" },
              ]}
            />
          </li>
        ))}
      </ul>
      <div className="mt-6 border-t border-line pt-5">
        {!done ? (
          <p className="text-[14px] text-muted">Jawab ketiganya dengan jujur. Tidak ada yang melihat.</p>
        ) : yes === 3 ? (
          <p className="text-[14px]">
            <strong>Masuk akal.</strong> Kalau setelah tiga hari kamu masih mau {product.productName}, belilah tanpa rasa bersalah.
          </p>
        ) : (
          <p className="text-[14px]">
            <strong>{3 - yes} jawaban “tidak”.</strong> Itu tandanya ini lebih ke keinginan sesaat. Simpan di wishlist dulu.
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const d = new Date(Date.now() + 72 * 3600 * 1000);
              setUntil(d.toISOString());
            }}
          >
            Karantina 72 jam
          </Button>
          {until ? (
            <span className="text-[13px] text-muted" aria-live="polite">
              Boleh dipikirkan lagi mulai {formatDate(until, true)}, jam{" "}
              {new Date(until).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}.
            </span>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

// 2 ───────────────────────────── Social media: posted vs not posted

export function HighlightWidget() {
  const [side, setSide] = useState<"posted" | "hidden">("posted");
  const ip = getProduct("iphone-17-pro")!;
  const total = paylaterScenario({
    principal: ip.price,
    months: 12,
    monthlyFeePct: 3,
    adminFeePct: 1,
    lateDays: 0,
    lateFeePctPerDay: 0,
    lateFeeCapPct: 0,
  });
  return (
    <Panel>
      <Segmented
        label="Sisi cerita"
        value={side}
        onChange={setSide}
        options={[
          { value: "posted", label: "Yang di-posting" },
          { value: "hidden", label: "Yang tidak di-posting" },
        ]}
      />
      <div className="mt-6 min-h-[150px]">
        {side === "posted" ? (
          <div>
            <p className="font-display text-xl font-bold tracking-[-0.02em]">“New phone, who dis? ✨”</p>
            <p className="mt-2 text-[14px] text-muted">412 likes · 38 komentar “spill dong”</p>
          </div>
        ) : (
          <dl className="num space-y-2 text-[13.5px]">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Paylater 12 bulan (asumsi 3%/bln flat)</dt>
              <dd>{formatIDR(total.monthly)}/bln</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Total dibayar</dt>
              <dd className="text-danger">{formatIDR(total.totalRepayment)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Likes yang bisa dipakai bayar</dt>
              <dd>0</dd>
            </div>
          </dl>
        )}
      </div>
      <p className="mt-4 text-[13px] text-muted">
        Timeline hanya menampilkan sisi pertama. Membandingkan hidupmu dengan highlight orang lain selalu terasa kalah.
      </p>
    </Panel>
  );
}

// 3 ───────────────────────────── FOMO: the timer that resets

export function ResettingTimer() {
  const [left, setLeft] = useState(20);
  const [resets, setResets] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setResets((r) => r + 1);
          return 20;
        }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <span className="rounded-[4px] bg-danger px-2 py-1 text-[12px] font-semibold text-white">FLASH SALE</span>
        <span className="num text-[1.6rem] font-medium tabular-nums">00:00:{String(left).padStart(2, "0")}</span>
      </div>
      <p className="mt-4 text-[14px]">
        Timer ini sudah mulai ulang <strong className="num">{resets}</strong> kali sejak kamu membuka halaman ini.
      </p>
      <p className="mt-2 text-[13px] text-muted">
        Hitung mundur yang terus berulang adalah cara klasik membuat keputusan terasa mendesak. Diskon yang benar-benar terbatas
        biasanya tidak perlu berteriak.
      </p>
    </Panel>
  );
}

// 4 ───────────────────────────── Paylater calculator

export function PaylaterWidget() {
  const [price, setPrice] = useState(3_000_000);
  const [months, setMonths] = useState(6);
  const [fee, setFee] = useState(3);
  const [late, setLate] = useState(0);
  const r = paylaterScenario({
    principal: price,
    months,
    monthlyFeePct: fee,
    adminFeePct: 1,
    lateDays: late,
    lateFeePctPerDay: 0.3,
    lateFeeCapPct: 100,
  });
  return (
    <Panel>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="pl-price" className="text-[13px] font-semibold">
            Harga barang
          </label>
          <div className="mt-2">
            <MoneyInput id="pl-price" value={price} onChange={setPrice} />
          </div>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-muted">Tenor</span>
            <Segmented
              label="Tenor"
              value={months}
              onChange={setMonths}
              options={[1, 3, 6, 12].map((m) => ({ value: m, label: m === 1 ? "1 bln" : String(m) }))}
            />
          </div>
          <Slider id="pl-w-fee" label="Biaya flat per bulan (asumsi)" value={fee} min={0} max={6} step={0.25} display={formatPct(fee, 2)} onChange={setFee} />
          <Slider id="pl-w-late" label="Telat bayar sekali" value={late} min={0} max={60} step={1} display={`${late} hari`} onChange={setLate} />
        </div>
      </div>
      <dl className="num mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-control)] border border-line bg-line text-[13px] sm:grid-cols-4">
        {[
          ["Bayar hari ini", formatIDR(0)],
          ["Per bulan", formatIDR(r.monthly)],
          ["Total dibayar", formatIDR(r.totalRepayment)],
          ["Biaya tambahan", formatIDR(r.extraCost)],
        ].map(([k, v], i) => (
          <div key={k} className="bg-bg p-3">
            <dt className="text-[11.5px] text-muted">{k}</dt>
            <dd className={cx("mt-1", i === 3 && r.extraCost > 0 && "text-danger")}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[12.5px] text-muted">
        Asumsi admin 1% dan denda 0,3% per hari dari tagihan yang telat. Tarif tiap penyedia berbeda; baca syaratnya sendiri sebelum
        mengaktifkan.
      </p>
    </Panel>
  );
}

// 5 ───────────────────────────── Flat vs effective

export function FlatRateWidget() {
  const [flat, setFlat] = useState(2);
  const [months, setMonths] = useState(12);
  const eff = flatToEffectiveAnnual(flat, months) ?? 0;
  const sounds = flat * 12;
  return (
    <Panel>
      <div className="grid gap-5 sm:grid-cols-2">
        <Slider id="fr-flat" label="Bunga flat per bulan" value={flat} min={0} max={5} step={0.25} display={formatPct(flat, 2)} onChange={setFlat} />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] text-muted">Tenor</span>
          <Segmented label="Tenor" value={months} onChange={setMonths} options={[6, 12, 24].map((m) => ({ value: m, label: `${m} bln` }))} />
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[12.5px] text-muted">Kedengarannya</p>
          <p className="num text-[2rem] font-medium tracking-[-0.03em]">{formatPct(sounds, 1)}/tahun</p>
        </div>
        <div>
          <p className="text-[12.5px] text-muted">Biaya efektif sebenarnya</p>
          <p className="num text-[2rem] font-medium tracking-[-0.03em] text-danger">{formatPct(eff, 1)}/tahun</p>
        </div>
      </div>
      <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
        Bunga flat dihitung dari pokok awal setiap bulan, padahal utangmu terus berkurang. Jadi di bulan-bulan akhir kamu membayar
        bunga untuk uang yang sudah kamu kembalikan. Itu sebabnya biaya efektifnya hampir dua kali lipat. Biaya admin di awal
        membuatnya lebih tinggi lagi.
      </p>
    </Panel>
  );
}

// 6 ───────────────────────────── Illegal lending

const pinjolSigns = [
  "Tidak terdaftar dan diawasi OJK.",
  "Meminta akses ke seluruh kontak, galeri, atau lokasi di HP-mu.",
  "Bunga, denda, dan biaya tidak dijelaskan dengan jelas sebelum tanda tangan.",
  "Menawarkan pinjaman lewat SMS atau WhatsApp pribadi yang tidak kamu minta.",
  "Menagih dengan ancaman, mempermalukan, atau menghubungi orang lain di kontakmu.",
];

export function PinjolWidget() {
  const [principal, setPrincipal] = useState(2_000_000);
  const [days, setDays] = useState(30);
  const legal = dailyRateCost(principal, 0.1, days);
  const illustrative = dailyRateCost(principal, 1, days);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel>
        <p className="text-[13px] font-semibold">Ciri-ciri pinjol ilegal yang perlu dihindari</p>
        <ul className="mt-4 space-y-3">
          {pinjolSigns.map((s) => (
            <li key={s} className="flex gap-3 text-[14px]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              {s}
            </li>
          ))}
        </ul>
        <p className="mt-5 text-[13.5px] leading-relaxed text-muted">
          Sebelum meminjam, cek apakah penyelenggaranya terdaftar di OJK lewat situs resmi OJK atau Kontak OJK di nomor 157.
        </p>
      </Panel>
      <Panel>
        <p className="text-[13px] font-semibold">Berapa biaya meminjam per hari?</p>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="pj-p" className="text-[13px] text-muted">
              Jumlah pinjaman
            </label>
            <div className="mt-1.5">
              <MoneyInput id="pj-p" value={principal} onChange={setPrincipal} />
            </div>
          </div>
          <Slider id="pj-d" label="Lama meminjam" value={days} min={7} max={180} step={1} display={`${days} hari`} onChange={setDays} />
        </div>
        <dl className="num mt-5 space-y-2 text-[13.5px]">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Batas atas pinjol legal konsumtif (0,1%/hari)</dt>
            <dd>{formatIDR(legal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Ilustrasi tarif 1%/hari</dt>
            <dd className="text-danger">{formatIDR(illustrative)}</dd>
          </div>
        </dl>
        <p className="mt-4 text-[12px] leading-relaxed text-muted">
          Sejak 1 Januari 2026, OJK membatasi bunga pendanaan konsumtif pinjol legal maksimal 0,1% per hari (SEOJK 19/2023,
          dilaporkan{" "}
          <a
            className="link-underline"
            href="https://finansial.bisnis.com/read/20231110/563/1713142/ojk-keluarkan-aturan-bunga-pinjol-turun-bertahap-hingga-01-per-hari"
            target="_blank"
            rel="noopener noreferrer"
          >
            Bisnis.com
          </a>
          ). Angka 1%/hari hanya ilustrasi untuk perbandingan, bukan tarif pihak tertentu. Dicek 29 Nov 2026.
        </p>
      </Panel>
    </div>
  );
}

// 7 ───────────────────────────── Student budget

export function BudgetWidget() {
  const [income, setIncome] = useState(3_000_000);
  const [needs, setNeeds] = useState(50);
  const [wants, setWants] = useState(30);
  const save = Math.max(0, 100 - needs - wants);
  const over = needs + wants > 100;
  return (
    <Panel>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-[13px] font-semibold">Contoh uang masuk per bulan</p>
          <div className="mt-2">
            <Segmented
              label="Contoh uang masuk"
              value={income}
              onChange={setIncome}
              options={[1_000_000, 3_000_000, 5_000_000].map((v) => ({ value: v, label: formatIDR(v) }))}
            />
          </div>
          <p className="mt-2 text-[12.5px] text-muted">Angka contoh. Kamu tidak perlu memasukkan uang saku atau gajimu.</p>
        </div>
        <div className="space-y-4">
          <Slider id="b-needs" label="Kebutuhan" value={needs} min={0} max={100} step={5} display={`${needs}%`} onChange={setNeeds} />
          <Slider id="b-wants" label="Keinginan" value={wants} min={0} max={100} step={5} display={`${wants}%`} onChange={setWants} />
        </div>
      </div>
      <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="bg-success" style={{ width: `${Math.min(needs, 100)}%` }} />
        <div className="bg-orange" style={{ width: `${Math.min(wants, Math.max(0, 100 - needs))}%` }} />
        <div className="bg-ink" style={{ width: `${save}%` }} />
      </div>
      <dl className="num mt-4 grid grid-cols-3 gap-3 text-[13px]">
        <div>
          <dt className="text-muted">Kebutuhan</dt>
          <dd>{formatIDR((income * needs) / 100)}</dd>
        </div>
        <div>
          <dt className="text-muted">Keinginan</dt>
          <dd>{formatIDR((income * Math.min(wants, 100 - Math.min(needs, 100))) / 100)}</dd>
        </div>
        <div>
          <dt className="text-muted">Tabungan</dt>
          <dd>{formatIDR((income * save) / 100)}</dd>
        </div>
      </dl>
      {over ? (
        <p className="mt-3 text-[13px] text-danger">Kebutuhan dan keinginan melebihi 100%. Ini persis cara orang mulai berutang.</p>
      ) : (
        <p className="mt-3 text-[13px] text-muted">
          Pembagian 50/30/20 adalah salah satu patokan populer, bukan aturan wajib. Kalau kebutuhanmu memang lebih besar, tidak apa:
          yang penting tabungan tidak nol.
        </p>
      )}
    </Panel>
  );
}

// 8 ───────────────────────────── Latte factor

export function LatteWidget() {
  const [perCup, setPerCup] = useState(COFFEE_REFERENCE.price);
  const [perWeek, setPerWeek] = useState(5);
  const monthly = (perCup * perWeek * 52) / 12;
  const yearly = perCup * perWeek * 52;
  const targets = useMemo(
    () => ["airpods-pro-3", "nike-air-force-1-07", "ps5-slim-digital", "honda-scoopy"].map((id) => getProduct(id)!),
    [],
  );
  return (
    <Panel>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="lt-cup" className="text-[13px] font-semibold">
            Harga sekali jajan
          </label>
          <div className="mt-2">
            <MoneyInput id="lt-cup" value={perCup} onChange={setPerCup} />
          </div>
          <p className="mt-2 text-[12.5px] text-muted">
            Default: {COFFEE_REFERENCE.productName} ({formatIDR(COFFEE_REFERENCE.price)}, harga menu yang kami cek).
          </p>
        </div>
        <Slider id="lt-week" label="Berapa kali seminggu" value={perWeek} min={1} max={14} step={1} display={`${perWeek}×`} onChange={setPerWeek} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[12.5px] text-muted">Per bulan</p>
          <p className="num text-[1.6rem] font-medium tracking-[-0.03em]">{formatIDR(monthly)}</p>
        </div>
        <div>
          <p className="text-[12.5px] text-muted">Per tahun</p>
          <p className="num text-[1.6rem] font-medium tracking-[-0.03em]">{formatIDR(yearly)}</p>
        </div>
      </div>
      <ul className="mt-5 space-y-2 border-t border-line pt-4 text-[13.5px]">
        {targets.map((t) => (
          <li key={t.productId} className="flex justify-between gap-4">
            <span className="text-muted">
              {t.brand} {t.productName}
            </span>
            <span className="num">{monthly > 0 ? `${formatNumber(Math.ceil(t.price / monthly))} bulan jajan` : "–"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12.5px] text-muted">Bukan larangan ngopi. Cuma supaya kamu tahu harga kebiasaanmu.</p>
    </Panel>
  );
}

export function TopicNav({ topics }: { topics: { id: string; title: string }[] }) {
  return (
    <nav aria-label="Topik" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {topics.map((t) => (
        <Link
          key={t.id}
          href={`#${t.id}`}
          className="h-9 shrink-0 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold leading-9 hover:border-ink"
        >
          {t.title}
        </Link>
      ))}
    </nav>
  );
}

