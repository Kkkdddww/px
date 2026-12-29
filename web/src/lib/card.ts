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

/** 낮은 것부터. 배지 그림은 components/LevelBadge.tsx */
export const LEVELS = ["rookie", "starter", "ace", "elite"] as const;
export type Level = (typeof LEVELS)[number];
/** 1부가 가장 높다. 엘리트는 나누지 않아서 늘 1이다. */
export type Division = 1 | 2 | 3 | 4;
export interface LevelStep {
  level: Level;
  division: Division;
}
export const LEVEL_LABEL: Record<Level, string> = { rookie: "루키", starter: "스타터", ace: "에이스", elite: "엘리트" };
/** 낮은 것부터 10단계. text는 레벨을 고를 때 읽는 한 줄이고, like는 어떤 모습인지 보여 주는 예시다. 예시로 레벨을 정하지는 않는다. */
export const LEVEL_STEPS: (LevelStep & { text: string; like: string[] })[] = [
  { level: "rookie", division: 2, text: "농구를 이제 시작했어요", like: ["골대 가까이에서 슛을 던져 봐요", "내가 막을 사람을 찾아요", "공을 받으러 다가가요"] },
  { level: "rookie", division: 1, text: "규칙을 알고 5대5를 해 봤어요", like: ["앞이 비면 슛을 던져요", "맡은 사람 앞에 서요", "공격과 수비가 바뀌면 같이 뛰어요"] },
  { level: "starter", division: 4, text: "빈 곳으로 움직여서 슛을 던져요", like: ["빈 곳에서 받아 바로 던져요", "상대와 골대 사이를 지켜요", "패스하고 나서 자리를 옮겨요"] },
  { level: "starter", division: 3, text: "맡은 사람을 따라다니며 막아요", like: ["슛이 막히면 패스를 찾아요", "맡은 사람을 놓치지 않아요", "골대 쪽으로 뛰어들며 받아요"] },
  { level: "starter", division: 2, text: "속공과 리바운드에 꾸준히 참여해요", like: ["속공 때 앞으로 먼저 달려요", "슛이 올라가면 자리부터 잡아요", "마지막 경기까지 뛰어다녀요"] },
  { level: "starter", division: 1, text: "드리블로 한 명은 제칠 수 있어요", like: ["제친 뒤에 슛과 패스 중에 골라요", "돌파하는 상대 앞을 막아서요", "동료가 들어올 자리를 비워 줘요"] },
  { level: "ace", division: 3, text: "스크린과 도움 수비를 알고 움직여요", like: ["스크린을 받아서 슛까지 가요", "동료가 뚫리면 도우러 가요", "공이 없을 때 스크린을 서요"] },
  { level: "ace", division: 2, text: "공격과 수비 모두 제 몫을 해요", like: ["안에서도 밖에서도 점수를 내요", "상대가 잘하는 쪽을 막아요", "동료에게 자리를 말로 알려 줘요"] },
  { level: "ace", division: 1, text: "동호회 경기에서 공격을 이끌어요", like: ["점수가 필요할 때 만들어 내요", "상대 팀 에이스를 맡아요", "경기 속도를 조절해요"] },
  { level: "elite", division: 1, text: "대회에서 만나는 센 상대에게도 통해요", like: ["두 명이 붙어도 답을 찾아요", "가드도 센터도 막을 수 있어요", "팀 전체를 움직이게 해요"] },
];
export const levelIndex = (c: LevelStep) => LEVEL_STEPS.findIndex((s) => s.level === c.level && s.division === c.division);

/** 2026년 12월까지 쓰던 레벨 이름. DB를 바꾸기 전에도 화면이 멈추지 않게 읽을 때 옮긴다 (20270109000000_levels.sql과 같은 표). */
const OLD_STEPS: Record<string, [LevelStep, LevelStep]> = {
  beginner: [{ level: "rookie", division: 1 }, { level: "rookie", division: 2 }],
  amateur: [{ level: "starter", division: 2 }, { level: "starter", division: 4 }],
  semipro: [{ level: "ace", division: 2 }, { level: "ace", division: 3 }],
  player: [{ level: "elite", division: 1 }, { level: "ace", division: 1 }],
};
export function fixLevels<T>(data: T): T {
  if (Array.isArray(data)) return data.map(fixLevels) as T;
  if (!data || typeof data !== "object") return data;
  const o = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, fixLevels(v)]));
  const old = typeof o.level === "string" ? OLD_STEPS[o.level] : undefined;
  if (old) Object.assign(o, "division" in o ? old[o.division === 2 ? 1 : 0] : { level: old[0].level });
  return o as T;
}

export const HEIGHT = { min: 130, max: 230, start: 175 };
export const WEIGHT = { min: 30, max: 180, start: 70 };
export const NAME_MAX = 8;
/** 이 번호까지 1기 */
export const FIRST_EDITION = 1000;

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

export const levelText = (c: Pick<Card, "level" | "division">) => (c.level === "elite" ? LEVEL_LABEL.elite : `${LEVEL_LABEL[c.level]} ${c.division}부`);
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
  ex("example-1", "준호", 1, "PG", [2, 4, 5, 2, 2], "starter", 2, 174, "성북구"),
  ex("example-2", "태윤", 33, "C", [2, 1, 2, 5, 5], "ace", 3, 191, "동대문구"),
  ex("example-3", "성민", 11, "PG", [3, 5, 3, 2, 2], "rookie", 1, 171, "마포구"),
  ex("example-4", "현우", 23, "SF", [2, 3, 2, 3, 5], "starter", 4, 183, "송파구"),
];
