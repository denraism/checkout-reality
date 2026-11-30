/**
 * Inline SVG illustrations in the site palette. No network requests, nothing to fail,
 * and each one explains something on the page it sits on.
 */
import { cx } from "@/lib/cx";

const INK = "#242424";
const ORANGE = "#F47745";
const ORANGE_DEEP = "#D9592A";
const SOFT = "#FFF0E8";
const PEACH = "#FBD9C6";
const LINE = "#EAE7E1";
const SKIN = "#E2AE84";
const HAIR = "#2F2420";
const GREEN = "#4C9873";
const DANGER = "#D85B50";
const MONO = "var(--font-mono), ui-monospace, monospace";

/** Hero: someone shopping on their phone, bags in hand, nudges floating around them. */
export function HeroShopper({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 460" className={className} role="img" aria-label="Ilustrasi orang sedang belanja online lewat ponsel sambil membawa tas belanja">
      <rect width="400" height="460" fill={SOFT} />
      <path d="M40 460V250C40 150 112 82 200 82s160 68 160 168v210z" fill={PEACH} />
      <ellipse cx="200" cy="424" rx="96" ry="10" fill={INK} opacity=".08" />

      {/* legs + shoes */}
      <rect x="160" y="292" width="34" height="122" rx="10" fill="#2F2C29" />
      <rect x="198" y="292" width="34" height="122" rx="10" fill="#3A3633" />
      <path d="M150 414c0-8 6-12 14-12h28c6 0 8 4 8 9v5h-50z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M196 414c0-8 6-12 14-12h28c6 0 8 4 8 9v5h-50z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />

      {/* bags (behind the left hand) */}
      <path d="M270 318q14-26 28 0" fill="none" stroke={INK} strokeWidth="3" />
      <rect x="262" y="316" width="46" height="56" rx="4" fill="#fff" stroke={INK} strokeWidth="2" />
      <path d="M232 302q17-28 34 0" fill="none" stroke={INK} strokeWidth="3" />
      <rect x="224" y="300" width="52" height="64" rx="4" fill={INK} />
      <text x="250" y="338" textAnchor="middle" fontFamily="var(--font-display), sans-serif" fontWeight="800" fontSize="15" fill="#fff">
        CR
      </text>

      {/* torso (hoodie) */}
      <path d="M142 300c0-92 12-128 52-136 40 8 52 44 52 136z" fill={ORANGE} />
      <path d="M168 164q26 22 52 0" fill="none" stroke={ORANGE_DEEP} strokeWidth="3" strokeLinecap="round" />
      <rect x="168" y="248" width="52" height="26" rx="8" fill={ORANGE_DEEP} opacity=".55" />

      {/* left arm down to the bags */}
      <path d="M238 192c12 36 14 70 12 102" fill="none" stroke={ORANGE} strokeWidth="24" strokeLinecap="round" />
      <circle cx="250" cy="300" r="10" fill={SKIN} />

      {/* neck + head */}
      <rect x="186" y="146" width="18" height="20" rx="6" fill={SKIN} />
      <circle cx="195" cy="120" r="35" fill={SKIN} />
      <path d="M160 120c-2-32 16-48 37-48 22 0 34 15 34 36-12-8-30-11-45-5-12 4-20 10-26 17z" fill={HAIR} />
      <path d="M179 128q5 4 10 0M201 128q5 4 10 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M188 142q7 4 14 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />

      {/* right arm up holding the phone */}
      <path d="M154 194c-14 34-10 56 26 30" fill="none" stroke={ORANGE} strokeWidth="24" strokeLinecap="round" />
      <g transform="rotate(-12 186 206)">
        <rect x="172" y="178" width="30" height="54" rx="6" fill={INK} />
        <rect x="175" y="183" width="24" height="42" rx="3" fill="#fff" />
        <rect x="178" y="213" width="18" height="7" rx="2" fill={ORANGE} />
        <rect x="178" y="188" width="18" height="12" rx="2" fill={LINE} />
      </g>
      <circle cx="184" cy="226" r="10" fill={SKIN} />

      {/* nudges */}
      <g fontFamily={MONO} fontSize="11.5">
        <rect x="24" y="40" width="164" height="30" rx="15" fill="#fff" stroke={LINE} />
        <circle cx="42" cy="55" r="4" fill={DANGER} />
        <text x="54" y="59" fill={DANGER}>FLASH SALE 00:14:59</text>

        <rect x="18" y="96" width="136" height="30" rx="15" fill={INK} />
        <text x="32" y="115" fill="#fff">+ Masuk keranjang</text>

        <rect x="18" y="330" width="182" height="30" rx="15" fill="#fff" stroke={LINE} />
        <text x="32" y="349" fill={INK}>Paylater: Rp0 hari ini</text>
      </g>
    </svg>
  );
}

/**
 * Report: a receipt unrolling into a 12-month calendar. Months that carry a bill from this
 * purchase are filled in, so the picture matches the visitor's own schedule.
 */
export function RealityCalendar({ billMonths, className }: { billMonths: number; className?: string }) {
  const months = ["Bln 1", "Bln 2", "Bln 3", "Bln 4", "Bln 5", "Bln 6", "Bln 7", "Bln 8", "Bln 9", "Bln 10", "Bln 11", "Bln 12"];
  const filled = Math.max(0, Math.min(12, billMonths));
  return (
    <svg
      viewBox="0 0 360 300"
      className={className}
      role="img"
      aria-label={filled ? `Ilustrasi kalender: ${filled} dari 12 bulan ke depan sudah terisi tagihan` : "Ilustrasi kalender: tidak ada tagihan di bulan-bulan berikutnya"}
    >
      <rect width="360" height="300" rx="16" fill={SOFT} />
      {/* receipt */}
      <path d="M30 26h70v120l-8-6-9 6-9-6-9 6-9-6-9 6-9-6-8 6z" fill="#fff" stroke={LINE} />
      <g stroke={LINE} strokeWidth="3" strokeLinecap="round">
        <path d="M42 46h46M42 60h34M42 74h40M42 88h28" />
      </g>
      <path d="M42 108h46" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M65 146c0 40 30 50 66 50" fill="none" stroke={INK} strokeWidth="1.5" strokeDasharray="4 4" />
      {/* calendar */}
      <g>
        {months.map((m, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const x = 130 + col * 54;
          const y = 40 + row * 78;
          const on = i < filled;
          return (
            <g key={m}>
              <rect x={x} y={y} width="46" height="64" rx="6" fill={on ? ORANGE : "#fff"} stroke={on ? ORANGE : LINE} />
              <rect x={x} y={y} width="46" height="14" rx="6" fill={on ? ORANGE_DEEP : LINE} />
              <text x={x + 23} y={y + 42} textAnchor="middle" fontFamily={MONO} fontSize="10" fill={on ? "#fff" : "#77736E"}>
                {m}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** Small explanatory drawings for each education topic. */
export function TopicArt({ id, className }: { id: string; className?: string }) {
  const common = { viewBox: "0 0 160 110", className: cx("h-auto w-full", className), role: "img" as const };
  switch (id) {
    case "impulsif":
      return (
        <svg {...common} aria-label="Jari menekan tombol beli dengan cepat">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          <rect x="30" y="58" width="100" height="30" rx="8" fill={ORANGE} />
          <text x="80" y="78" textAnchor="middle" fontFamily={MONO} fontSize="12" fill="#fff">
            BELI SEKARANG
          </text>
          <path d="M92 52c0-18 0-30 8-30s8 12 8 22v8" fill={SKIN} stroke={INK} strokeWidth="2" />
          <path d="M60 22l-8 14h10l-8 14" fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      );
    case "media-sosial":
      return (
        <svg {...common} aria-label="Unggahan media sosial yang menutupi tagihan di belakangnya">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          <rect x="84" y="20" width="50" height="70" rx="4" fill="#fff" stroke={LINE} transform="rotate(8 109 55)" />
          <path d="M94 40h28M94 50h22M94 60h26" stroke={DANGER} strokeWidth="3" strokeLinecap="round" transform="rotate(8 109 55)" />
          <rect x="34" y="14" width="56" height="84" rx="9" fill={INK} />
          <rect x="38" y="22" width="48" height="50" rx="3" fill={PEACH} />
          <path d="M62 54c-10-7-12-12-8-16 3-3 7-1 8 2 1-3 5-5 8-2 4 4 2 9-8 16z" fill={DANGER} />
          <text x="62" y="86" textAnchor="middle" fontFamily={MONO} fontSize="9" fill="#fff">
            412 likes
          </text>
        </svg>
      );
    case "fomo":
      return (
        <svg {...common} aria-label="Stopwatch yang terbakar, simbol diskon yang terasa mendesak">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          <circle cx="80" cy="62" r="32" fill="#fff" stroke={INK} strokeWidth="2.5" />
          <rect x="74" y="22" width="12" height="8" rx="2" fill={INK} />
          <path d="M80 62V42M80 62l12 8" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M112 40c10 8 10 20 2 26 2-8-4-10-6-16-4 6-8 8-6 16-8-6-6-18 10-26z" fill={ORANGE} />
          <text x="40" y="104" fontFamily={MONO} fontSize="9" fill={DANGER}>
            00:00:59
          </text>
        </svg>
      );
    case "paylater":
      return (
        <svg {...common} aria-label="Kalender bulan depan yang penuh tagihan">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          <rect x="22" y="26" width="52" height="62" rx="6" fill="#fff" stroke={LINE} />
          <rect x="22" y="26" width="52" height="14" rx="6" fill={LINE} />
          <text x="48" y="70" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#77736E">
            hari ini
          </text>
          <rect x="88" y="26" width="52" height="62" rx="6" fill="#fff" stroke={ORANGE} />
          <rect x="88" y="26" width="52" height="14" rx="6" fill={ORANGE} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={96 + i * 3} y={48 + i * 10} width="34" height="12" rx="2" fill={i === 2 ? DANGER : PEACH} />
          ))}
          <path d="M76 58h8" stroke={INK} strokeWidth="2" strokeLinecap="round" markerEnd="none" />
          <path d="M80 54l4 4-4 4" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "bunga":
    case "cicilan":
      return (
        <svg {...common} aria-label="Batang grafik yang terus naik, simbol bunga yang menumpuk">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          {[18, 26, 36, 48, 62].map((h, i) => (
            <rect key={h} x={34 + i * 20} y={90 - h} width="14" height={h} rx="2" fill={i === 4 ? DANGER : i > 1 ? ORANGE : PEACH} />
          ))}
          <path d="M30 90h104" stroke={INK} strokeWidth="2" />
          <text x="34" y="24" fontFamily={MONO} fontSize="10" fill={INK}>
            2% sebulan?
          </text>
        </svg>
      );
    case "pinjol":
      return (
        <svg {...common} aria-label="Ponsel dengan tanda peringatan, simbol pinjol ilegal">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          <rect x="54" y="12" width="52" height="88" rx="9" fill={INK} />
          <rect x="58" y="20" width="44" height="66" rx="3" fill="#fff" />
          <path d="M80 34l18 32H62z" fill={DANGER} />
          <path d="M80 46v10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <circle cx="80" cy="61" r="1.8" fill="#fff" />
          <text x="80" y="80" textAnchor="middle" fontFamily={MONO} fontSize="7.5" fill={INK}>
            CEK OJK 157
          </text>
        </svg>
      );
    case "perencanaan":
      return (
        <svg {...common} aria-label="Tiga toples untuk kebutuhan, keinginan, dan tabungan">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          {[
            { x: 22, fill: 0.7, c: GREEN, t: "50" },
            { x: 64, fill: 0.45, c: ORANGE, t: "30" },
            { x: 106, fill: 0.3, c: INK, t: "20" },
          ].map((j) => (
            <g key={j.t}>
              <rect x={j.x} y="22" width="34" height="70" rx="8" fill="#fff" stroke={INK} strokeWidth="2" />
              <rect x={j.x + 3} y={22 + 67 * (1 - j.fill)} width="28" height={67 * j.fill} rx="5" fill={j.c} opacity=".85" />
              <text x={j.x + 17} y="104" textAnchor="middle" fontFamily={MONO} fontSize="9" fill={INK}>
                {j.t}%
              </text>
            </g>
          ))}
        </svg>
      );
    default:
      return (
        <svg {...common} aria-label="Gelas kopi di samping tumpukan koin">
          <rect width="160" height="110" rx="12" fill={SOFT} />
          <path d="M38 34h40l-5 58H43z" fill="#fff" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          <rect x="34" y="28" width="48" height="8" rx="3" fill={INK} />
          <rect x="44" y="52" width="28" height="18" rx="3" fill={PEACH} />
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx="112" cy={88 - i * 9} rx="18" ry="5" fill={i % 2 ? "#E8B04B" : "#D99B38"} stroke={INK} strokeWidth="1.2" />
          ))}
          <text x="96" y="30" fontFamily={MONO} fontSize="9" fill={INK}>
            ×30 hari
          </text>
        </svg>
      );
  }
}

/** Empty cart / empty checkout. */
export function EmptyBag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 140" className={className} role="img" aria-label="Tas belanja kosong">
      <ellipse cx="80" cy="128" rx="52" ry="6" fill={INK} opacity=".07" />
      <path d="M56 46c0-14 10-24 24-24s24 10 24 24" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M34 46h92l-7 78H41z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M50 70h60" stroke={LINE} strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" />
      <text x="80" y="100" textAnchor="middle" fontFamily={MONO} fontSize="11" fill="#77736E">
        Rp0
      </text>
    </svg>
  );
}
