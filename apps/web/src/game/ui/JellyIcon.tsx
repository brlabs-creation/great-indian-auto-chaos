import type { Role } from "@auto-chaos/game-core";
import type { Look } from "@auto-chaos/shared";

const BODY: Record<Role, { d: string; fill: string; top: number }> = {
  driver: { fill: "var(--color-driver)", top: 15, d: "M32 5C38 17 52 28 52 42c0 10-8 17-20 17S12 52 12 42C12 28 26 17 32 5Z" },
  navigator: { fill: "var(--color-navigator)", top: 18, d: "M17 6c5 0 8 6 9 11h12c1-5 4-11 9-11s6 8 5 15c4 5 5 11 4 19-2 13-11 19-24 19S10 53 8 40c-1-8 0-14 4-19C11 14 12 6 17 6Z" },
  jelly_master: { fill: "var(--color-jelly)", top: 11, d: "M18 9h28c6 0 9 3 9 9v30c0 7-3 11-10 11H19c-7 0-10-4-10-11V18c0-6 3-9 9-9Z" },
  chaos_manager: { fill: "var(--color-chaos)", top: 12, d: "M32 4c5 0 7 13 11 16s17 1 18 6-11 10-12 15 5 15 1 18-13-6-18-6-14 9-18 6 2-13 1-18S2 31 3 26s14-3 18-6S27 4 32 4Z" },
};

/** Drawn with the top of the head at 0,0. */
const WORN: Record<Exclude<Look, "none" | "shades">, React.ReactNode> = {
  marigold: [-13, -6.5, 0, 6.5, 13].map((x, i) => <circle key={x} cx={x} cy={Math.abs(x) * 0.14 - 1} r="4.6" fill={i % 2 ? "#ff7a2f" : "#ffb21a"} />),
  cap: (
    <>
      <path d="M-12 2C-12-13 12-13 12 2Z" fill="#d81b6c" />
      <path d="M-13 1h31q0 4-5 4h-26Z" fill="#ffb21a" />
    </>
  ),
  bow: (
    <>
      <path d="M0 0-14-8v14ZM0 0 14-8v14Z" fill="#ff3d8b" stroke="#ff3d8b" strokeWidth="3" strokeLinejoin="round" />
      <circle r="4" fill="#ffb21a" />
    </>
  ),
  party: (
    <>
      <path d="M-9 3 0-14 9 3Z" fill="#12b5a6" />
      <circle cy="-13" r="3.6" fill="#ff3d8b" />
      <path d="M-9 3H9" stroke="#ffb21a" strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
};

/** Flat portrait of a crew jelly. Same shapes and colours as the 3D models. */
export function JellyIcon({ role, look = "none", className = "size-14" }: { role: Role; look?: Look; className?: string }) {
  const { d, fill, top } = BODY[role];
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 overflow-visible ${className}`} aria-hidden="true">
      <path d={d} fill={fill} />
      <circle cx="24" cy="34" r="6" fill="#fff" />
      <circle cx="40" cy="34" r="6" fill="#fff" />
      <circle cx="25" cy="35" r="3" fill="#241547" />
      <circle cx="39" cy="35" r="3" fill="#241547" />
      <path d="M27 45q5 5 10 0" stroke="#241547" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      {look === "shades" && <path d="M15 30h34M16 30h14v5q0 5-7 5t-7-5ZM34 30h14v5q0 5-7 5t-7-5Z" fill="#17102b" stroke="#17102b" strokeWidth="2" strokeLinejoin="round" />}
      {look !== "none" && look !== "shades" && <g transform={`translate(32 ${top})`}>{WORN[look]}</g>}
    </svg>
  );
}
