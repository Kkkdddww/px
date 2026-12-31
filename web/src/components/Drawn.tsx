import { lineUp, ringPath } from "@/lib/draw";
import { VESTS, vestText } from "@/lib/vest";

/** 로고와 같은 획으로 그린 숫자. 읽어 줄 글자는 쓰는 쪽에서 단다. */
export function Digits({ text, height, color = "currentColor", className }: { text: string | number; height: number; color?: string; className?: string }) {
  const { from, width, parts } = lineUp(String(text));
  return (
    <svg width={((width * height) / 152).toFixed(1)} height={height} viewBox={`${from} 0 ${width} 152`} className={className} style={{ overflow: "visible" }} fill="none" strokeWidth="34" aria-hidden>
      {parts.map(({ at, d, dots }) => (d ? <path key={at} d={d} transform={`translate(${at})`} stroke={color} /> : dots.map(([x, y, r]) => <circle key={y} cx={x} cy={y} r={r} fill={color} />)))}
    </svg>
  );
}

/** 손으로 그린 원 하나. 원픽인 날과 매니저 동그라미에 쓴다. */
export function Ring({ w, h, color = "currentColor", seed = 9, line = 2.6, className }: { w: number; h: number; color?: string; seed?: number; line?: number; className?: string }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={className} style={{ overflow: "visible" }} aria-hidden>
      <path d={ringPath(w, h, seed, line)} fill={color} />
    </svg>
  );
}

/** 조끼 색으로 칠한 칸. 흰색은 흰 바탕에서 보이게 테두리를 둔다. */
export const vestBox = (team: number) => ({ background: VESTS[team].bg, boxShadow: VESTS[team].name === "흰색" ? "inset 0 0 0 1.5px #D5DADF" : undefined });

/** 이름 앞에 붙는 작은 조끼 번호 */
export function VestNo({ team, no }: { team: number; no: number }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={vestBox(team)}>
      <Digits text={no} height={18} color={VESTS[team].ink} />
    </span>
  );
}

/** 그날 입은 조끼 번호. 매니저 동그라미를 받았으면 빨간 원이 있다. */
export function Worn({ team, no, ring }: { team: number; no: number; ring: boolean }) {
  const v = VESTS[team];
  return (
    <span
      role="img"
      aria-label={`${vestText(team, no)}${ring ? ", 매니저 동그라미" : ""}`}
      className="relative grid h-[60px] w-[60px] shrink-0 place-items-center rounded-[14px]"
      style={vestBox(team)}
    >
      <Digits text={no} height={26} color={v.ink} />
      {ring && <Ring w={48} h={46} color={v.red} seed={no + 4} line={3} className="absolute top-[7px] left-[6px]" />}
    </span>
  );
}
