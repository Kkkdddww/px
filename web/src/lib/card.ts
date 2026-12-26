// 농구 카드 규칙. 기획: docs/tapin-platform-roadmap.md 1단계
// 숫자 범위는 supabase/migrations/20270103000000_cards.sql의 check와 같아야 한다.

export const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;
export type Position = (typeof POSITIONS)[number];
export const POSITION_LABEL: Record<Position, string> = {
  PG: "포인트가드",
  SG: "슈팅가드",
  SF: "스몰포워드",
  PF: "파워포워드",
  C: "센터",
};

export const STATS = ["슛", "드리블", "패스", "수비", "체력"] as const;
/** 슛, 드리블, 패스, 수비, 체력 순서 */
export type Stats = [number, number, number, number, number];
export const STAT_TOTAL = 15;
export const STAT_MIN = 1;
export const STAT_MAX = 5;

export const YEARS = ["0", "1-3", "4-6", "7-10", "10+"] as const;
export type Years = (typeof YEARS)[number];
export const YEARS_LABEL: Record<Years, string> = {
  "0": "1년 안 됨",
  "1-3": "1~3년",
  "4-6": "4~6년",
  "7-10": "7~10년",
  "10+": "10년 넘게",
};

export const LEVELS = ["beginner", "amateur", "semipro", "player"] as const;
export type Level = (typeof LEVELS)[number];
export type Division = 1 | 2;
export const LEVEL_INFO: Record<Level, { label: string; divisions: Record<Division, string> }> = {
  beginner: { label: "입문", divisions: { 1: "규칙 알고 5대5 해 봤어요", 2: "이제 막 시작했어요" } },
  amateur: { label: "아마추어", divisions: { 1: "동호회에서 매주 뛰어요", 2: "동네에서 가끔 뛰어요" } },
  semipro: { label: "세미프로", divisions: { 1: "동호회 대회에서 입상했어요", 2: "동호회 대회에 나가 봤어요" } },
  player: { label: "선수 출신", divisions: { 1: "고등학교 이후에도 선수였어요", 2: "중학교 때까지 선수였어요" } },
};

export const HEIGHT = { min: 130, max: 230, start: 175 };
export const WEIGHT = { min: 30, max: 180, start: 70 };
export const NAME_MAX = 8;
/** 이 번호까지 1기 */
export const FIRST_EDITION = 1000;
/** 이 인원이 안 되는 동네는 인원수만 보여 준다 (서버에서도 막는다). */
export const REGION_DETAIL_MIN = 5;

export interface CardInput {
  name: string;
  jersey: number;
  position: Position;
  height: number;
  /** 카드에 안 넣으면 null. 저장도 하지 않는다. */
  weight: number | null;
  sido: string;
  sigungu: string;
  years: Years;
  level: Level;
  division: Division;
  stats: Stats;
}

export interface Card extends CardInput {
  slug: string;
  serial: number;
  /** 1기 흰색 카드 */
  white: boolean;
  is_public: boolean;
}

export const pointsLeft = (stats: Stats) => STAT_TOTAL - stats.reduce((a, b) => a + b, 0);

/** 능력치 하나를 1점 올리거나 내린다. 안 되면 그대로 돌려준다. */
export function changeStat(stats: Stats, index: number, by: 1 | -1): Stats {
  const next = stats[index] + by;
  if (next < STAT_MIN || next > STAT_MAX || (by > 0 && pointsLeft(stats) <= 0)) return stats;
  return stats.map((v, i) => (i === index ? next : v)) as Stats;
}

// 점수가 같을 때 앞에 둘 능력치 (포지션에 어울리는 순서)
const TIE_ORDER: Record<Position, number[]> = {
  PG: [2, 1, 0, 3, 4],
  SG: [0, 1, 2, 3, 4],
  SF: [1, 0, 4, 3, 2],
  PF: [4, 3, 0, 2, 1],
  C: [3, 4, 0, 2, 1],
};

/** 가장 높은 능력치의 순서 번호 */
export function topStat({ stats, position }: Pick<Card, "stats" | "position">): number {
  return TIE_ORDER[position].reduce((best, i) => (stats[i] > stats[best] ? i : best));
}

const TITLES = ["외곽 슈터", "돌파형", "플레이메이커", "골밑 수문장", "지치지 않는 엔진"];
export function cardTitle(card: Pick<Card, "stats" | "position">): string {
  const top = topStat(card);
  // 골밑을 지키는 건 센터·파워포워드
  if (top === 3 && card.position !== "C" && card.position !== "PF") return "앞선 수비수";
  return TITLES[top];
}

export interface CardTheme {
  bg: string;
  ink: string;
  shape: string;
  dot: string;
  number: string;
  numberOpacity: number;
  miniOpacity: number;
  serial: string;
}
const INK = "#191F28";
const light = (bg: string): CardTheme => ({
  bg,
  ink: INK,
  shape: INK,
  dot: "#fff",
  number: "#fff",
  numberOpacity: 0.34,
  miniOpacity: 0.62,
  serial: INK,
});
const THEMES: CardTheme[] = [
  light("#F08A4B"),
  light("#7FA7E8"),
  light("#5CC596"),
  { ...light("#2B3440"), ink: "#fff", shape: "#F08A4B", numberOpacity: 0.1, miniOpacity: 0.3, serial: "#fff" },
  light("#F4CB55"),
];
const WHITE_THEME: CardTheme = {
  bg: "#fff",
  ink: INK,
  shape: "#F08A4B",
  dot: INK,
  number: "#F08A4B",
  numberOpacity: 1,
  miniOpacity: 1,
  serial: "#B4531D",
};
export const cardTheme = (card: Pick<Card, "stats" | "position" | "white">): CardTheme =>
  card.white ? WHITE_THEME : THEMES[topStat(card)];

export const levelText = (c: Pick<Card, "level" | "division">) => `${LEVEL_INFO[c.level].label} ${c.division}부`;
export const regionText = (c: Pick<Card, "sido" | "sigungu">) =>
  c.sido === "세종" ? "세종시" : `${c.sido} ${c.sigungu}`;
export const isFirstEdition = (c: Pick<Card, "serial">) => c.serial >= 1 && c.serial <= FIRST_EDITION;
/** "1기 0007번". 1기가 아니면 null */
export const serialText = (c: Pick<Card, "serial">) =>
  isFirstEdition(c) ? `1기 ${String(c.serial).padStart(4, "0")}번` : null;

/** 카톡 말풍선·미리보기 제목 */
export const cardHeadline = (c: Card) => `${c.name}의 농구 카드`;
export const cardSummary = (c: Card) => `${POSITION_LABEL[c.position]} · ${levelText(c)} · ${cardTitle(c)}`;

/** 내용이 바뀌면 달라지는 짧은 값. 카카오가 미리보기 이미지를 주소별로 저장해 두기 때문에 붙인다. */
export function cardVersion(c: Card): string {
  let h = 5381;
  for (const ch of JSON.stringify([c.name, c.jersey, c.position, c.height, c.level, c.division, c.stats, c.white]))
    h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

/* ---------------- 오각형 그리기 (화면·미리보기 이미지 공용) ---------------- */

export function radarPoint(cx: number, cy: number, r: number, i: number): [number, number] {
  const a = ((-90 + 72 * i) * Math.PI) / 180;
  // 서버와 브라우저의 소수 끝자리가 달라지지 않게 반올림한다.
  const round = (n: number) => Math.round(n * 10) / 10;
  return [round(cx + r * Math.cos(a)), round(cy + r * Math.sin(a))];
}
export const radarPolygon = (cx: number, cy: number, radius: (i: number) => number) =>
  [0, 1, 2, 3, 4].map((i) => radarPoint(cx, cy, radius(i), i).join(",")).join(" ");

/* ---------------- 예시 카드 (실제 사람이 아님. 화면에 예시라고 적는다) ---------------- */

const ex = (
  slug: string, name: string, jersey: number, position: Position, stats: Stats, level: Level, division: Division,
  height: number, sigungu: string,
): Card => ({
  slug, name, jersey, position, stats, level, division, height, sigungu,
  sido: "서울", weight: null, years: "4-6", serial: 0, white: false, is_public: true,
});
export const EXAMPLE_CARDS: Card[] = [
  ex("example-1", "준호", 1, "PG", [2, 4, 5, 2, 2], "amateur", 1, 174, "성북구"),
  ex("example-2", "태윤", 33, "C", [2, 1, 2, 5, 5], "semipro", 2, 191, "동대문구"),
  ex("example-3", "성민", 11, "PG", [3, 5, 3, 2, 2], "beginner", 1, 171, "마포구"),
  ex("example-4", "현우", 23, "SF", [2, 3, 2, 3, 5], "amateur", 2, 183, "송파구"),
];
