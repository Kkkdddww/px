// 카드 미리보기 이미지(/og/card, /og/story)가 같이 쓰는 글꼴과 오각형. 서버 전용.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { radarPoint, radarPolygon, STATS, type Card, type CardTheme } from "./card";

// 한글 2,350자(KS X 1001)만 남긴 Paperlogy
const files = Promise.all([
  readFile(join(process.cwd(), "assets/og/Paperlogy-8ExtraBold-ksx.ttf")),
  readFile(join(process.cwd(), "assets/og/Paperlogy-5Medium-ksx.ttf")),
]);
export async function ogFonts() {
  const [bold, medium] = await files;
  return [
    { name: "Paperlogy", data: bold, weight: 800 as const, style: "normal" as const },
    { name: "Paperlogy", data: medium, weight: 500 as const, style: "normal" as const },
  ];
}

/** 오각형과 능력치 글씨. width×height 전체를 덮는 자리에 놓는다. */
export function OgRadar({
  card,
  theme: t,
  width,
  height,
  cx,
  cy,
  r,
  children,
}: {
  card: Card | null;
  theme: CardTheme;
  width: number;
  height: number;
  cx: number;
  cy: number;
  r: number;
  /** 오각형 뒤에 그릴 코트 선 */
  children?: React.ReactNode;
}) {
  const k = r / 190; // 기준 크기에 대한 비율
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width, height, display: "flex" }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {children}
        {[1, 2, 3, 4, 5].map((n) => (
          <polygon
            key={n}
            points={radarPolygon(cx, cy, () => (r * n) / 5)}
            fill="none"
            stroke={t.ink}
            strokeOpacity={n === 5 ? 0.4 : 0.2}
            strokeWidth={(n === 5 ? 3 : 2) * k}
          />
        ))}
        {card && (
          <polygon
            points={radarPolygon(cx, cy, (i) => (r * card.stats[i]) / 5)}
            fill={t.shape}
            stroke={t.shape}
            strokeWidth={12 * k}
            strokeLinejoin="round"
          />
        )}
        {card &&
          STATS.map((s, i) => {
            const [x, y] = radarPoint(cx, cy, (r * card.stats[i]) / 5, i);
            return <circle key={s} cx={x} cy={y} r={9 * k} fill={t.dot} />;
          })}
      </svg>
      {card &&
        STATS.map((s, i) => {
          const [x, y] = radarPoint(cx, cy, r + 52 * k, i);
          return (
            <div
              key={s}
              style={{
                position: "absolute",
                left: x - 70 * k,
                top: y - 38 * k,
                width: 140 * k,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                lineHeight: 1.1,
              }}
            >
              <div style={{ display: "flex", fontSize: 26 * k }}>{s}</div>
              <div style={{ display: "flex", fontSize: 42 * k }}>{card.stats[i]}</div>
            </div>
          );
        })}
    </div>
  );
}
