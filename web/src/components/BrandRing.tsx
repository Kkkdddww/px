import { cardTheme, radarPolygon, type Position, type Stats } from "@/lib/card";

// 카드 열 자리 중 아홉 장과 빈자리 하나. 실제 사람이 아니라서 이름은 넣지 않는다.
const NINE: [Position, number, Stats][] = [
  ["C", 33, [2, 1, 2, 5, 5]],
  ["SF", 23, [2, 3, 2, 3, 5]],
  ["PG", 11, [3, 5, 3, 2, 2]],
  ["PF", 10, [2, 2, 5, 3, 3]],
  ["PF", 5, [2, 2, 3, 5, 3]],
  ["C", 15, [3, 2, 2, 3, 5]],
  ["SG", 8, [4, 5, 2, 2, 2]],
  ["PG", 1, [2, 4, 5, 2, 2]],
  ["SF", 30, [2, 3, 2, 3, 5]],
];
const [CX, CY, R] = [540, 700, 376];
const place = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  const n = (v: number) => Math.round(v * 10) / 10;
  return `translate(${n(CX + R * Math.cos(a))} ${n(CY + R * Math.sin(a))}) rotate(${deg + 90})`;
};
const Box = (props: React.SVGProps<SVGRectElement>) => <rect x="-75" y="-124" width="150" height="248" rx="17" {...props} />;

export function BrandRing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1080 1210" role="img" aria-label="카드 아홉 장이 농구공을 둘러싸고 모여 있고, 빈 한 자리로 흰 카드가 들어가고 있어요" className={`block ${className}`}>
      <g fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="5">
        <circle cx={CX} cy={CY} r={R - 152} />
      </g>
      <Box transform={place(-90)} fill="#fff" fillOpacity=".16" stroke="#fff" strokeWidth="4" strokeDasharray="11 10" />
      {NINE.map(([position, jersey, stats], i) => {
        // 주황 바탕이라 주황 카드(슛)는 쓰지 않는다.
        const t = cardTheme({ position, stats, white: false });
        return (
          <g key={jersey} transform={place(-90 + 36 * (i + 1))} fontWeight="800">
            <Box fill={t.bg} />
            <text x="66" y="110" textAnchor="end" fontSize={jersey > 9 ? 74 : 84} letterSpacing="-4" fill="#fff" fillOpacity={t.numberOpacity + 0.06}>
              {jersey}
            </text>
            <text x="-62" y="-88" fontSize="28" fill={t.ink}>
              {position}
            </text>
            {[2, 4, 5].map((k) => (
              <polygon key={k} points={radarPolygon(0, -8, () => 10 * k)} fill="none" stroke={t.ink} strokeOpacity={k === 5 ? 0.45 : 0.2} strokeWidth="1.5" />
            ))}
            <polygon points={radarPolygon(0, -8, (n) => 10 * stats[n])} fill={t.shape} stroke={t.shape} strokeWidth="4" strokeLinejoin="round" />
          </g>
        );
      })}
      <g transform={`translate(${CX} ${CY}) rotate(-24)`}>
        <circle r="96" fill="#191F28" />
        <path d="M-96 0H96M0-96V96M-66-70Q-14 0-66 70M66-70Q14 0 66 70" fill="none" stroke="#F08A4B" strokeWidth="6" />
      </g>
      <g className="ring-in">
        <g transform="translate(596 226) rotate(11) scale(1.12)" fontWeight="800">
          <Box fill="#5a2a0c" fillOpacity=".16" transform="translate(5 12)" />
          <Box fill="#fff" />
          {[1, 2, 3, 4, 5].map((k) => (
            <polygon key={k} points={radarPolygon(0, 4, () => 10.8 * k)} fill="none" stroke="#191F28" strokeOpacity={k === 5 ? 0.35 : 0.14} strokeWidth="1.5" />
          ))}
          <text y="24" textAnchor="middle" fontSize="58" fill="#F08A4B">
            ?
          </text>
        </g>
      </g>
    </svg>
  );
}
