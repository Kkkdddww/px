import {
  cardTheme,
  cardTitle,
  levelText,
  POSITION_LABEL,
  radarPoint,
  radarPolygon,
  serialText,
  STATS,
  type Card,
  type Stats,
} from "@/lib/card";
import { TapinMark } from "./TapinMark";

/** 능력치 오각형. labels를 끄면 모양만 그린다. */
export function Radar({
  cx,
  cy,
  r,
  stats,
  ink,
  shape,
  dot,
  grid = 0.2,
  labels = true,
}: {
  cx: number;
  cy: number;
  r: number;
  stats: Stats | null;
  ink: string;
  shape: string;
  dot?: string;
  grid?: number;
  labels?: boolean;
}) {
  const ANCHOR = ["middle", "start", "middle", "middle", "end"] as const;
  const DX = [0, -12, 8, -8, 12];
  const DY = [-14, -4, 8, 8, -4];
  return (
    <g>
      {[1, 2, 3, 4, 5].map((k) => (
        <polygon
          key={k}
          points={radarPolygon(cx, cy, () => (r * k) / 5)}
          fill="none"
          stroke={ink}
          strokeOpacity={k === 5 ? grid * 1.9 : grid}
          strokeWidth={k === 5 ? 1.6 : 1}
        />
      ))}
      {STATS.map((s, i) => {
        const [x, y] = radarPoint(cx, cy, r, i);
        return <line key={s} x1={cx} y1={cy} x2={x} y2={y} stroke={ink} strokeOpacity={grid} />;
      })}
      {stats && (
        <polygon
          className="radar-shape"
          points={radarPolygon(cx, cy, (i) => (r * stats[i]) / 5)}
          fill={shape}
          stroke={shape}
          strokeWidth="6"
          strokeLinejoin="round"
        />
      )}
      {stats &&
        dot &&
        STATS.map((s, i) => {
          const [x, y] = radarPoint(cx, cy, (r * stats[i]) / 5, i);
          return <circle key={s} className="radar-dot" cx={x} cy={y} r="5" fill={dot} />;
        })}
      {stats &&
        labels &&
        STATS.map((s, i) => {
          const [x, y] = radarPoint(cx, cy, r + (i ? 26 : 20), i);
          return (
            <g key={s} fill={ink} textAnchor={ANCHOR[i]}>
              <text x={x + DX[i]} y={y + DY[i]} fontWeight="700" fontSize="14">
                {s}
              </text>
              <text x={x + DX[i]} y={y + DY[i] + 22} fontWeight="800" fontSize="23">
                {stats[i]}
              </text>
            </g>
          );
        })}
    </g>
  );
}

const NAME_SIZE = [58, 58, 58, 58, 50, 42, 36, 31, 27];

/** 카드 앞면 (350×580) */
export function PlayerCard({ card, className = "" }: { card: Card; className?: string }) {
  const t = cardTheme(card);
  const serial = serialText(card);
  return (
    <svg
      viewBox="0 0 350 580"
      role="img"
      aria-label={`${card.name}의 농구 카드. ${POSITION_LABEL[card.position]}, 키 ${card.height}cm, ${levelText(card)}, ${cardTitle(card)}. ${STATS.map((s, i) => `${s} ${card.stats[i]}`).join(", ")}. 등번호 ${card.jersey}`}
      className={`block w-full select-none ${className}`}
    >
      <rect width="350" height="580" rx="28" fill={t.bg} />
      <g fill="none" stroke={t.ink} strokeOpacity=".17" strokeWidth="2.5">
        <circle cx="175" cy="262" r="158" />
        <path d="M0 262H17M333 262H350" />
      </g>
      <text
        x="334"
        y="550"
        textAnchor="end"
        fill={t.number}
        fillOpacity={t.numberOpacity}
        fontWeight="800"
        fontSize={card.jersey > 9 ? 160 : 174}
        letterSpacing="-8"
      >
        {card.jersey}
      </text>
      <g fill={t.ink} fontWeight="800">
        <text x="24" y="58" fontSize="42" letterSpacing="-1">
          {card.position}
        </text>
        <text x="25" y="80" fontWeight="700" fontSize="14">
          {POSITION_LABEL[card.position]} · {card.height}cm
        </text>
        <TapinMark x={262} y={29} width={64} color={t.ink} mono />
        {serial && (
          <text x="326" y="72" textAnchor="end" fontSize="15" fill={t.serial}>
            {serial}
          </text>
        )}
      </g>
      <Radar cx={175} cy={270} r={100} stats={card.stats} ink={t.ink} shape={t.shape} dot={t.dot} />
      <g fill={t.ink}>
        <text x="24" y="494" fontWeight="700" fontSize="17">
          {levelText(card)} · {cardTitle(card)}
        </text>
        <text x="21" y="548" fontWeight="800" fontSize={NAME_SIZE[Math.min(card.name.length, 8)]} letterSpacing="-2">
          {card.name}
        </text>
      </g>
    </svg>
  );
}

/** 작은 카드 (106×142) */
export function MiniCard({ card, className = "" }: { card: Card; className?: string }) {
  const t = cardTheme(card);
  return (
    <svg
      viewBox="0 0 106 142"
      role="img"
      aria-label={`${card.name}, ${POSITION_LABEL[card.position]}`}
      className={`block w-full ${className}`}
    >
      <rect width="106" height="142" rx="16" fill={t.bg} />
      <text x="99" y="131" textAnchor="end" fill={t.number} fillOpacity={t.miniOpacity} fontWeight="800" fontSize="42" letterSpacing="-2">
        {card.jersey}
      </text>
      <text x="11" y="25" fill={t.ink} fontWeight="800" fontSize="16">
        {card.position}
      </text>
      <Radar cx={64} cy={58} r={32} stats={card.stats} ink={t.ink} shape={t.shape} grid={0.22} labels={false} />
      <text x="11" y="130" fill={t.ink} fontWeight="800" fontSize={card.name.length > 4 ? 12 : card.name.length > 3 ? 15 : 19}>
        {card.name}
      </text>
    </svg>
  );
}
