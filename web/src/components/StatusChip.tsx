import type { GameState } from "@/lib/status";

const STYLE: Record<GameState, { bg: string; fg: string; dot: string }> = {
  one_more: { bg: "var(--color-brand-tint)", fg: "var(--color-brand-deep)", dot: "var(--color-s-one)" },
  game: { bg: "#E8F7EF", fg: "#1E8E58", dot: "var(--color-s-game)" },
  shoot: { bg: "#EDF3FD", fg: "#4A78C4", dot: "var(--color-s-shoot)" },
  wait: { bg: "#FDEDED", fg: "#D04545", dot: "var(--color-s-wait)" },
  empty: { bg: "var(--color-fill)", fg: "var(--color-t3)", dot: "var(--color-s-empty)" },
  unknown: { bg: "var(--color-fill)", fg: "var(--color-t3)", dot: "var(--color-s-empty)" },
};

export function StatusChip({ state, children }: { state: GameState; children: React.ReactNode }) {
  const s = STYLE[state];
  return (
    <span
      className="inline-flex h-7 items-center gap-1.5 rounded-[14px] px-[11px] text-[13px] font-bold"
      style={{ background: s.bg, color: s.fg }}
    >
      <span className="h-[7px] w-[7px] rounded-full" style={{ background: s.dot }} />
      {children}
    </span>
  );
}
