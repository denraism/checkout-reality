"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Check, Download, Share2 } from "lucide-react";
import { useAccount, useHydrated, type IdentityCard } from "@/lib/store";
import { downloadNodeAsPng, shareNodeAsPng } from "@/lib/download";
import { Avatar, avatarNames } from "./avatar";
import { FlowSteps } from "./flow-steps";
import { Button, ButtonLink, Container, Field, cx, inputClass } from "./ui";

export const sultanTitles = [
  "Sultan Tanggal Muda",
  "CEO Paylater",
  "Menteri Flash Sale",
  "Direktur Utang Produktif",
  "Komisaris Keranjang Kuning",
  "Investor Gengsi",
  "Korban FOMO",
  "Anak Emas Marketplace",
];

function hash32(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function memberNumber(username: string, createdAt: number) {
  const h = hash32(`${username}:${createdAt}`);
  const a = String(h % 10000).padStart(4, "0");
  const b = String(Math.floor(h / 10000) % 10000).padStart(4, "0");
  return `CR-${new Date(createdAt).getFullYear()}-${a}-${b}`;
}

/** Decorative QR-style grid. Deliberately not a scannable code. */
function QrArt({ seed, className }: { seed: string; className?: string }) {
  const cells = useMemo(() => {
    const n = 21;
    const r = rng(hash32(seed));
    const finder = (x: number, y: number) => {
      const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
      for (const [ox, oy] of [
        [0, 0],
        [n - 7, 0],
        [0, n - 7],
      ]) {
        if (inBox(ox, oy)) {
          const dx = x - ox;
          const dy = y - oy;
          const ring = dx === 0 || dy === 0 || dx === 6 || dy === 6;
          const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4;
          return ring || core ? 1 : 0;
        }
        if (x >= ox - 1 && x <= ox + 7 && y >= oy - 1 && y <= oy + 7) return 0;
      }
      return -1;
    };
    const out: [number, number][] = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const f = finder(x, y);
        if (f === 1 || (f === -1 && r() > 0.52)) out.push([x, y]);
      }
    return out;
  }, [seed]);
  return (
    <svg viewBox="0 0 21 21" className={className} shapeRendering="crispEdges" aria-label="QR dekoratif, tidak bisa dipindai" role="img">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#242424" />
      ))}
    </svg>
  );
}

export function SultanCard({ username, card }: { username: string; card: IdentityCard }) {
  return (
    <div className="relative aspect-[1.586] w-full overflow-hidden rounded-[18px] border border-line-strong bg-surface text-ink shadow-[var(--shadow-paper)]">
      <div className="flex items-center justify-between bg-orange px-[5%] py-[3.2%] text-white">
        <span className="font-display text-[clamp(11px,2.6vw,15px)] font-extrabold tracking-[-0.01em]">VERIFIKASI CALON SULTAN</span>
        <span className="num text-[clamp(8px,1.8vw,10.5px)] opacity-85">CHECKOUT REALITY</span>
      </div>
      <div className="grid grid-cols-[25%_1fr] gap-[5%] px-[5%] pt-[5%]">
        <Avatar index={card.avatar} className="aspect-square h-auto w-full rounded-[12px]" />
        <div className="min-w-0">
          <p className="num text-[clamp(8px,1.7vw,10px)] text-muted">NAMA TAMPILAN</p>
          <p className="font-display truncate text-[clamp(15px,3.6vw,22px)] font-extrabold leading-tight tracking-[-0.03em]">
            {card.displayName || username}
          </p>
          <p className="truncate text-[clamp(10px,2.2vw,13px)] text-muted">“{card.nickname || "tanpa julukan"}” · @{username}</p>
          <p className="num mt-[6%] text-[clamp(8px,1.7vw,10px)] text-muted">JABATAN FINANSIAL</p>
          <p className="truncate text-[clamp(11px,2.5vw,15px)] font-semibold text-orange-deep">{card.title}</p>
        </div>
      </div>
      <div className="absolute inset-x-[5%] bottom-[6%] flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="num text-[clamp(8px,1.7vw,10px)] text-muted">NO. ANGGOTA</p>
          <p className="num text-[clamp(11px,2.4vw,14px)] font-medium tracking-[0.04em]">{card.memberNo}</p>
          <p className="mt-1 text-[clamp(7px,1.5vw,9px)] text-muted">Kartu anggota fiktif. Bukan KTP, bukan identitas resmi.</p>
        </div>
        <QrArt seed={`${username}${card.memberNo}`} className="h-auto w-[16%] shrink-0" />
      </div>
    </div>
  );
}

export function IdentityStudio() {
  const ready = useHydrated();
  const session = useAccount((s) => s.session);
  const accounts = useAccount((s) => s.accounts);
  const account = accounts.find((a) => a.username === session);

  if (!ready) {
    return (
      <Container className="py-16">
        <p className="display-lg">Kartu Calon Sultan</p>
      </Container>
    );
  }
  if (!session || !account) {
    return (
      <Container className="py-16 md:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="display-lg max-w-3xl">Kartu ini butuh pemilik.</h1>
            <p className="mt-4 max-w-lg text-[1.05rem] text-muted">Daftar atau login dulu untuk membuat identitas digitalmu.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/daftar" size="lg" variant="accent">
                Register
              </ButtonLink>
              <ButtonLink href="/masuk" size="lg" variant="outline">
                Login
              </ButtonLink>
            </div>
          </div>
          <div className="rotate-[-1.5deg] lg:col-span-6 lg:col-start-7">
            <SultanCard
              username="contoh.sultan"
              card={{ displayName: "Contoh Sultan", nickname: "Raja Diskon", avatar: 1, title: sultanTitles[2], memberNo: "CR-2026-0000-0000" }}
            />
          </div>
        </div>
      </Container>
    );
  }
  return <CardEditor key={session} session={session} createdAt={account.createdAt} />;
}

function CardEditor({ session, createdAt }: { session: string; createdAt: number }) {
  const saveCard = useAccount((s) => s.saveCard);
  const router = useRouter();
  const params = useSearchParams();
  const isNew = params.get("baru") === "1";
  const [card, setCard] = useState<IdentityCard>(
    () =>
      useAccount.getState().cards[session] ?? {
        displayName: session,
        nickname: "",
        avatar: hash32(session) % 8,
        title: sultanTitles[hash32(session) % sultanTitles.length],
        memberNo: memberNumber(session, createdAt),
      },
  );
  const [status, setStatus] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  return (
    <Container className="grid gap-12 py-12 md:py-16 lg:grid-cols-12">
      <div className="lg:col-span-5">
        {isNew ? <FlowSteps current={1} /> : null}
        <h1 className={cx("display-lg", isNew && "mt-8")}>{isNew ? "Buat identitas digitalmu." : "Kartu Calon Sultan"}</h1>
        <p className="mt-3 max-w-md text-[1.02rem] text-muted">
          {isNew ? "Pilih nama, avatar, dan jabatan. Bisa diubah kapan saja." : "Ubah identitas digitalmu kapan saja."}
        </p>

        <form
          className="mt-10 space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            saveCard(session, card);
            if (isNew) {
              router.push("/marketplace");
              return;
            }
            setSavedFlash(true);
            setTimeout(() => setSavedFlash(false), 1600);
          }}
        >
          <Field label="Nama tampilan" htmlFor="c-display">
            <input
              id="c-display"
              maxLength={28}
              value={card.displayName}
              onChange={(e) => setCard({ ...card, displayName: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Julukan" htmlFor="c-nick" hint="Contoh: Raja Diskon atau Ratu Checkout.">
            <input
              id="c-nick"
              maxLength={24}
              value={card.nickname}
              onChange={(e) => setCard({ ...card, nickname: e.target.value })}
              className={inputClass}
            />
          </Field>
          <fieldset>
            <legend className="mb-2 text-[13px] font-semibold">Avatar</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-4" role="radiogroup" aria-label="Avatar">
              {avatarNames.map((name, i) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={card.avatar === i}
                  aria-label={name}
                  title={name}
                  onClick={() => setCard({ ...card, avatar: i })}
                  className={cx(
                    "rounded-full p-0.5 transition-shadow",
                    card.avatar === i ? "shadow-[0_0_0_2px_var(--color-ink)]" : "hover:shadow-[0_0_0_1px_var(--color-line-strong)]",
                  )}
                >
                  <Avatar index={i} className="h-full w-full" />
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-muted">{avatarNames[card.avatar]}. Tidak ada upload foto, sengaja.</p>
          </fieldset>
          <Field label="Jabatan finansial" htmlFor="c-title">
            <select id="c-title" value={card.title} onChange={(e) => setCard({ ...card, title: e.target.value })} className={inputClass}>
              {sultanTitles.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" size="lg" variant={isNew ? "accent" : "ink"}>
              {isNew ? (
                "Simpan & masuk marketplace"
              ) : savedFlash ? (
                <>
                  <Check className="h-4 w-4" /> Tersimpan
                </>
              ) : (
                "Simpan kartu"
              )}
            </Button>
            {!isNew ? (
              <ButtonLink href="/marketplace" size="lg" variant="ghost">
                Lanjut belanja
              </ButtonLink>
            ) : null}
          </div>
        </form>
      </div>

      <div className="lg:col-span-6 lg:col-start-7">
        <div className="lg:sticky lg:top-24">
          <div ref={ref} className="bg-bg p-3 sm:p-5">
            <SultanCard username={session} card={card} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="accent"
              onClick={async () => {
                if (!ref.current) return;
                saveCard(session, card);
                try {
                  const r = await shareNodeAsPng(ref.current, "kartu-calon-sultan.png", `Aku resmi ${card.title} di Checkout Reality.`);
                  setStatus(r === "shared" ? "Dibagikan." : "Tersimpan sebagai kartu-calon-sultan.png");
                } catch {
                  setStatus("Batal atau gagal. Coba unduh.");
                }
              }}
            >
              <Share2 className="h-4 w-4" /> Bagikan kartu
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                if (!ref.current) return;
                saveCard(session, card);
                try {
                  await downloadNodeAsPng(ref.current, "kartu-calon-sultan.png");
                  setStatus("Tersimpan sebagai kartu-calon-sultan.png");
                } catch {
                  setStatus("Gagal membuat gambar. Coba screenshot manual.");
                }
              }}
            >
              <Download className="h-4 w-4" /> Unduh PNG
            </Button>
            <span className="text-[12.5px] text-muted" aria-live="polite">
              {status}
            </span>
          </div>
          <p className="mt-6 text-[13px] text-muted">
            Kartu ini fiktif dan hanya untuk hiburan. Kami tidak meminta dan tidak menyimpan data identitas resmi apa pun.{" "}
            <Link href="/laporan" className="link-underline text-ink">
              Lihat laporan kenyataanmu
            </Link>
          </p>
        </div>
      </div>
    </Container>
  );
}
