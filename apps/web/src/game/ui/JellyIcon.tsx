import type { Role } from "@auto-chaos/game-core";

const BODY: Record<Role, { d: string; fill: string }> = {
  driver: { fill: "var(--color-driver)", d: "M32 5C38 17 52 28 52 42c0 10-8 17-20 17S12 52 12 42C12 28 26 17 32 5Z" },
  navigator: { fill: "var(--color-navigator)", d: "M17 6c5 0 8 6 9 11h12c1-5 4-11 9-11s6 8 5 15c4 5 5 11 4 19-2 13-11 19-24 19S10 53 8 40c-1-8 0-14 4-19C11 14 12 6 17 6Z" },
  jelly_master: { fill: "var(--color-jelly)", d: "M18 9h28c6 0 9 3 9 9v30c0 7-3 11-10 11H19c-7 0-10-4-10-11V18c0-6 3-9 9-9Z" },
  chaos_manager: { fill: "var(--color-chaos)", d: "M32 4c5 0 7 13 11 16s17 1 18 6-11 10-12 15 5 15 1 18-13-6-18-6-14 9-18 6 2-13 1-18S2 31 3 26s14-3 18-6S27 4 32 4Z" },
};

/** Flat portrait of a crew jelly. Same shapes and colours as the 3D models. */
export function JellyIcon({ role, className = "size-14" }: { role: Role; className?: string }) {
  const { d, fill } = BODY[role];
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={d} fill={fill} />
      <circle cx="24" cy="34" r="6" fill="#fff" />
      <circle cx="40" cy="34" r="6" fill="#fff" />
      <circle cx="25" cy="35" r="3" fill="#241547" />
      <circle cx="39" cy="35" r="3" fill="#241547" />
      <path d="M27 45q5 5 10 0" stroke="#241547" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}
