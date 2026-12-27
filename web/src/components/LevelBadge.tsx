import { levelText, type Division, type Level } from "@/lib/card";

const JERSEY = "M33 6H46C46 30 74 30 74 6H87C87 29 94 42 111 46V127Q111 134 104 134H16Q9 134 9 127V46C26 42 33 29 33 6Z";
/** 유니폼 숫자처럼 모서리를 깎은 글자. 32×44 안에 그린다. */
const MARK = {
  1: "M7 12L14 5H17V40M6 40H27",
  2: "M5 15V10L10 5H22L27 10V17L6 35V40H28",
  3: "M5 13V10L10 5H22L27 10V17L22 22H12M22 22L27 27V35L22 40H10L5 35V32",
  4: "M22 44V5H20L5 27V32H30",
  ace: "M6 44V14L13 5H19L26 14V44M6 29H26",
} as const;
const LOOK: Record<Level, { word: string; body: string; edge: string; ink: string; stripe: string }> = {
  rookie: { word: "ROOKIE", body: "#FFFFFF", edge: "#F08A4B", ink: "#191F28", stripe: "#F08A4B" },
  hooper: { word: "HOOPER", body: "#F08A4B", edge: "#191F28", ink: "#191F28", stripe: "#FFFFFF" },
  starter: { word: "STARTER", body: "#A93A1E", edge: "#F5B183", ink: "#FFFFFF", stripe: "#F5B183" },
  ace: { word: "ACE", body: "#191F28", edge: "#F2B84B", ink: "#F2B84B", stripe: "#F2B84B" },
};
const COUNT: Record<Level, number> = { rookie: 2, hooper: 4, starter: 3, ace: 1 };

/** 레벨 배지: 농구 유니폼. 한 단계 오를 때마다 밑단 줄이 하나씩 는다. 작게 쓸 때는 영어 이름을 뺀다. */
export function LevelBadge({ level, division, small = false, className = "" }: { level: Level; division: Division; small?: boolean; className?: string }) {
  const c = LOOK[level];
  const stripes = level === "ace" ? 0 : COUNT[level] - division + 1;
  const size = small ? 1.45 : 1.08;
  return (
    <svg viewBox="0 0 120 140" role="img" aria-label={`${levelText({ level, division })} 배지`} className={`shrink-0 ${className}`}>
      <path d={JERSEY} fill={c.body} stroke={c.edge} strokeWidth={small ? 7 : 5} strokeLinejoin="round" />
      {!small && (
        <text x="60" y="57" textAnchor="middle" fontWeight="800" fontSize="13" letterSpacing=".6" fill={c.ink}>
          {c.word}
        </text>
      )}
      <path
        d={MARK[level === "ace" ? "ace" : division]}
        transform={`translate(${60 - 16.5 * size} ${small ? 43 : 63}) scale(${size})`}
        fill="none"
        stroke={c.ink}
        strokeWidth="8.5"
        strokeLinejoin="miter"
      />
      {!small && level === "ace" && <path d="M12 122H108" stroke={c.stripe} strokeWidth="8" />}
      {!small && Array.from({ length: stripes }, (_, i) => <path key={i} d={`M12 ${128.5 - i * 5}H108`} stroke={c.stripe} strokeWidth="2.5" />)}
    </svg>
  );
}
