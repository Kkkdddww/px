import type { CourtStatus, GameState } from "@/lib/status";
import { STATE_LABEL } from "@/lib/status";

const COLOR: Record<GameState, string> = {
  empty: "var(--color-s-empty)",
  shoot: "var(--color-s-shoot)",
  one_more: "var(--color-s-one)",
  game: "var(--color-s-game)",
  wait: "var(--color-s-wait)",
  unknown: "var(--color-s-empty)",
};

const LABEL_COLOR: Partial<Record<GameState, string>> = {
  one_more: "var(--color-brand-deep)",
  game: "#1E8E58",
  wait: "#D04545",
};

/** 지도 핀. 색만으로 구분하지 않도록 주요 상태에는 라벨을 붙인다. */
export function Pin({
  status,
  planBadge,
  selected,
}: {
  status: CourtStatus;
  planBadge?: string | null;
  selected?: boolean;
}) {
  const { state, freshness } = status;
  const big = state === "one_more";
  const size = selected ? 40 : big ? 34 : 26;
  const label = LABEL_COLOR[state] ? STATE_LABEL[state] : null;

  return (
    <div
      className="relative flex flex-col items-center"
      style={{ opacity: freshness === "stale" ? 0.5 : 1 }}
    >
      {label && (
        <span
          className="absolute bottom-[calc(100%+6px)] whitespace-nowrap rounded-[10px] bg-white px-2 py-1 text-xs font-bold shadow-[0_2px_8px_rgba(0,0,0,.12)]"
          style={{ color: LABEL_COLOR[state] }}
        >
          {label}
        </span>
      )}
      {big && (
        <span
          className="absolute rounded-full"
          style={{
            width: 58,
            height: 58,
            top: (size - 58) / 2,
            background: COLOR.one_more,
            animation: "pin-pulse 2s ease-out infinite",
          }}
        />
      )}
      <span
        className="relative block rounded-full shadow-[0_2px_6px_rgba(0,0,0,.18)]"
        style={{
          width: size,
          height: size,
          background: COLOR[state],
          border: `${selected ? 4 : 3}px ${state === "unknown" ? "dashed" : "solid"} #fff`,
        }}
      />
      {planBadge && (
        <span className="absolute -top-2 left-4 whitespace-nowrap rounded-lg bg-t1 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {planBadge}
        </span>
      )}
    </div>
  );
}
