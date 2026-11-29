"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount, useHydrated, useSim } from "@/lib/store";
import { decidePersonality, personalities, toBasket } from "@/lib/copy";
import { computeAll } from "@/lib/finance/scenarios";
import { formatIDR, formatPct } from "@/lib/finance/format";
import { Avatar } from "./avatar";
import { Container, Segmented, cx } from "./ui";

interface Entry {
  handle: string;
  title: string;
  spend: number;
  ratio: number; // spend ÷ monthly income
  avatar: number;
  you?: boolean;
}

/** Entirely fictional players. Any resemblance to a real person's checkout history is a coincidence. */
const fictional: Entry[] = [
  { handle: "sultan.tanggal.muda", title: "THE FLEX ADDICT", spend: 86_450_000, ratio: 14.4, avatar: 0 },
  { handle: "ceo.of.keranjang", title: "CEO OF CHECKOUT", spend: 61_230_000, ratio: 7.7, avatar: 1 },
  { handle: "ratu.flashsale", title: "THE FOMO VICTIM", spend: 24_880_000, ratio: 8.3, avatar: 3 },
  { handle: "anak.kos.elegan", title: "PAYLATER ENTHUSIAST", spend: 18_799_000, ratio: 9.4, avatar: 4 },
  { handle: "menteri.checkout", title: "CEO OF CHECKOUT", spend: 41_020_000, ratio: 4.1, avatar: 7 },
  { handle: "investor.gengsi", title: "THE FLEX ADDICT", spend: 33_670_000, ratio: 3.4, avatar: 2 },
  { handle: "korban.algoritma", title: "THE FOMO VICTIM", spend: 6_431_000, ratio: 2.1, avatar: 6 },
  { handle: "hemat.tapi.stylish", title: "FINANCIALLY CONSCIOUS", spend: 1_211_900, ratio: 0.2, avatar: 5 },
  { handle: "sunscreen.dulu", title: "FINANCIALLY CONSCIOUS", spend: 113_500, ratio: 0.04, avatar: 3 },
  { handle: "nabung.buat.dp", title: "FINANCIALLY CONSCIOUS", spend: 653_600, ratio: 0.09, avatar: 1 },
];

export function Leaderboard() {
  const ready = useHydrated();
  const last = useSim((s) => s.last);
  const session = useAccount((s) => s.session);
  const card = useAccount((s) => (s.session ? s.cards[s.session] : undefined));
  const [tab, setTab] = useState<"boros" | "waras">("boros");

  let entries = [...fictional];
  if (ready && last) {
    const basket = toBasket(last.lines);
    const result = computeAll(basket.total, last.settings)[last.method];
    const pid = decidePersonality({
      basket,
      method: last.method,
      result,
      budget: last.profile.budget,
      income: last.profile.income,
      browseMs: last.browseMs,
    });
    entries.push({
      handle: card?.nickname || session || "kamu",
      title: personalities[pid].name,
      spend: basket.total,
      ratio: last.profile.income > 0 ? basket.total / last.profile.income : 0,
      avatar: card?.avatar ?? 5,
      you: true,
    });
  }
  entries = entries.sort((a, b) => (tab === "boros" ? b.spend - a.spend : a.ratio - b.ratio));

  return (
    <Container className="pt-12 md:pt-16">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="display-lg">Flex Leaderboard</h1>
          <p className="mt-4 max-w-xl text-[1.05rem] text-muted">
            Papan peringkat belanja virtual. Semua nama di sini fiktif, kecuali kamu. Peringkat atas di tab “Paling boros” bukan
            prestasi, dan tidak ada hadiahnya.
          </p>
        </div>
        <Segmented
          className="self-start md:self-auto"
          label="Urutan"
          value={tab}
          onChange={setTab}
          options={[
            { value: "boros", label: "Paling boros" },
            { value: "waras", label: "Paling waras" },
          ]}
        />
      </div>

      <ol className="mt-10 divide-y divide-line border-y border-line">
        {entries.map((e, i) => (
          <li
            key={`${e.handle}-${e.you ? "you" : i}`}
            className={cx("grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-4 sm:grid-cols-[3rem_1fr_12rem_8rem] sm:gap-5", e.you && "bg-orange-soft")}
          >
            <span className="num pl-2 text-[15px] text-muted">{i + 1}</span>
            <div className="flex min-w-0 items-center gap-3">
              <Avatar index={e.avatar} className="h-9 w-9" />
              <div className="min-w-0">
                <p className="truncate text-[14.5px] font-semibold">
                  @{e.handle} {e.you ? <span className="ml-1 rounded bg-orange px-1.5 py-0.5 text-[11px] text-white">kamu</span> : null}
                </p>
                <p className="num truncate text-[11.5px] text-muted">{e.title}</p>
              </div>
            </div>
            <span className="num text-right text-[14px]">{formatIDR(e.spend)}</span>
            <span className={cx("num hidden text-right text-[13px] sm:block", e.ratio > 1 ? "text-danger" : "text-success")}>
              {e.ratio >= 1 ? `${e.ratio.toFixed(1).replace(".", ",")}× gaji` : `${formatPct(e.ratio * 100, 0)} gaji`}
            </span>
          </li>
        ))}
      </ol>
      {ready && !last ? (
        <p className="mt-6 text-[14px] text-muted">
          Kamu belum ada di papan ini.{" "}
          <Link href="/marketplace" className="link-underline text-ink">
            Selesaikan satu simulasi checkout
          </Link>{" "}
          untuk ikut diperingkat.
        </p>
      ) : null}
      <p className="mt-6 text-[12.5px] text-muted">
        Kolom terakhir: total belanja dibagi penghasilan bulanan hipotetis. Tab “Paling waras” mengurutkan dari rasio terkecil.
      </p>
    </Container>
  );
}
