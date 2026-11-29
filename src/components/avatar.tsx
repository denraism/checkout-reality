import { cx } from "@/lib/cx";

/** Eight illustrated, fictional avatars. No photo upload, on purpose. */
export const avatarNames = [
  "Kacamata hitam di dalam mal",
  "Topi 9FORTY",
  "Earbuds tidak pernah lepas",
  "Rambut habis di-styling",
  "Hoodie di cuaca 33°C",
  "Senyum tanggal muda",
  "Tatapan tanggal tua",
  "Headset gamer",
];

const tints = ["#FFE3D3", "#E7EEE8", "#E6E9F2", "#F4E4EA", "#EFE8DC", "#FFF0E8", "#E9E6E1", "#E4EEF0"];
const skins = ["#E9B98F", "#C98E63", "#F2CBA6", "#A8714C", "#DDA57A", "#F0C39C", "#B57F59", "#E2AE84"];

export function Avatar({ index, className, title }: { index: number; className?: string; title?: string }) {
  const i = ((index % 8) + 8) % 8;
  const skin = skins[i];
  return (
    <svg viewBox="0 0 64 64" className={cx("shrink-0 rounded-full", className)} role="img" aria-label={title ?? avatarNames[i]}>
      <rect width="64" height="64" rx="32" fill={tints[i]} />
      {/* shoulders */}
      <path d="M10 64c2-11 11-17 22-17s20 6 22 17z" fill={i === 4 ? "#242424" : i === 7 ? "#4C9873" : "#F47745"} />
      {/* neck + head */}
      <rect x="27" y="38" width="10" height="10" rx="4" fill={skin} />
      <ellipse cx="32" cy="28" rx="13" ry="14.5" fill={skin} />
      {/* hair / headwear */}
      {i === 1 ? (
        <>
          <path d="M18 24c0-9 6-14 14-14s14 5 14 14z" fill="#242424" />
          <rect x="30" y="21" width="22" height="4" rx="2" fill="#242424" />
          <text x="32" y="20" textAnchor="middle" fontSize="6" fontWeight="800" fill="#fff" fontFamily="sans-serif">NY</text>
        </>
      ) : i === 3 ? (
        <path d="M17 28c-3-12 5-19 15-19s18 7 15 19c-2-5-3-9-6-10-3 3-15 3-18 0-3 1-4 5-6 10z" fill="#5A3A28" />
      ) : i === 4 ? (
        <path d="M15 30c0-12 7-20 17-20s17 8 17 20c-3-8-9-11-17-11s-14 3-17 11z" fill="#242424" />
      ) : (
        <path d="M19 22c1-8 6-12 13-12s12 4 13 12c-4-3-9-4-13-4s-9 1-13 4z" fill={i === 6 ? "#77736E" : "#2F2420"} />
      )}
      {/* eyes */}
      {i === 0 ? (
        <g>
          <rect x="20" y="25" width="10" height="6" rx="3" fill="#242424" />
          <rect x="34" y="25" width="10" height="6" rx="3" fill="#242424" />
          <rect x="29" y="27" width="6" height="1.6" fill="#242424" />
        </g>
      ) : i === 6 ? (
        <g stroke="#242424" strokeWidth="1.8" strokeLinecap="round">
          <path d="M23 28h5M36 28h5" />
        </g>
      ) : (
        <g fill="#242424">
          <circle cx="26" cy="28" r="1.8" />
          <circle cx="38" cy="28" r="1.8" />
        </g>
      )}
      {/* mouth */}
      {i === 6 ? (
        <path d="M27 37c3-2 7-2 10 0" stroke="#242424" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M27 35c3 3 7 3 10 0" stroke="#242424" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      )}
      {/* accessories */}
      {i === 2 ? (
        <g fill="#fff" stroke="#D9D5CD" strokeWidth=".8">
          <rect x="16.5" y="29" width="3.2" height="7" rx="1.6" />
          <rect x="44.3" y="29" width="3.2" height="7" rx="1.6" />
        </g>
      ) : null}
      {i === 7 ? (
        <g fill="none" stroke="#242424" strokeWidth="2.4">
          <path d="M17 30c0-11 7-17 15-17s15 6 15 17" />
          <rect x="14" y="27" width="5" height="9" rx="2" fill="#242424" />
          <rect x="45" y="27" width="5" height="9" rx="2" fill="#242424" />
        </g>
      ) : null}
      {i === 5 ? <circle cx="44" cy="15" r="3" fill="#D99B38" /> : null}
    </svg>
  );
}
