import { LOGO_WORD as L } from "@/lib/logo";

/** 탭인 로고. tap은 color, in은 주황(주황 바탕에서는 accent로 흰색). mono면 전부 color. 공유 그림(서버)에서도 쓴다. */
export function TapinMark({ width, color = "currentColor", accent = "#F08A4B", mono = false, className, x, y }: { width: number | string; color?: string; accent?: string; mono?: boolean; className?: string; x?: number; y?: number }) {
  const size = typeof width === "number" ? { width, height: (width * L.h) / L.w } : { style: { width, height: "auto" } };
  return (
    <svg {...size} x={x} y={y} viewBox={`0 0 ${L.w} ${L.h}`} className={className} aria-hidden>
      <path d={L.ink} fill={color} />
      <path d={L.orange} fill={mono ? color : accent} />
    </svg>
  );
}
