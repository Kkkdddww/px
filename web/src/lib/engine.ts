// 픽업 엔진: 매니저가 누른 것 → 한 경기에 만든 점수 → 그날 평점 → 칸 → 승급전 → 레벨.
// 평점은 누구를 볼지 고르고, 레벨은 매니저가 정한다.
// 화면도 DB도 모르는 계산만 둔다. 같은 기록이면 늘 같은 답이라서, 기록을 고치면 처음부터 다시 계산한다.
// 규칙과 숫자를 고른 까닭: docs/tapin-level-system.md

/** 가정으로 만든 경기에서 고른 시작값이다. 2월 기록과 운영진이 따로 본 것을 견줘서 다시 맞춘다. */
export const RULE = {
  /** 굿플레이 하나는 3점 골 하나와 같다 */
  good: 3,
  /** 평점은 7점부터 10점이고, 그날 평균만큼 만든 사람이 8점이다 */
  mid: 8,
  low: 7,
  high: 10,
  /** 평점 1점은 한 경기에 3점을 더 만든 차이다(one). 팀 점수 차는 뛰는 다섯 명이 나눠 갖는다(on). 3대3은 골이 많이 나서 5점이다 */
  five: { one: 3, on: 5 },
  three: { one: 5, on: 3 },
  /** 차이가 유난히 큰 날에는 평점 1점을 퍼짐의 이만큼으로 늘린다. 여럿이 7점과 10점에 몰리지 않게 한다 */
  wild: 0.9,
  /** 레벨이 한 단계 높은 사람은 평점이 이만큼 높다 */
  step: 0.28,
  /** 같은 실력이어도 평점은 날마다 흔들린다. 그날의 몸 상태(form)와, 적게 뛸수록 커지는 운(luck)을 분산으로 적은 것 */
  form: 0.145,
  luck: 1.52,
  /** 흔들리는 폭의 이만큼을 넘으면 잘한 날이다. 같은 레벨 다섯 명 가운데 한 명이 넘는다 */
  rare: 0.84,
  /** 레벨은 세 번 뛰면 나온다. 고른 레벨은 평점 셋만큼, 모두의 가운데인 스타터 2부는 둘만큼 친다 */
  open: 3,
  own: 3,
  middle: 4,
  pull: 2,
  /** 첫 레벨이 두 레벨의 한가운데에서 이만큼 안쪽이면 매니저에게 묻는다. 열 명 가운데 네 명쯤이다 */
  near: 0.2,
  /** 세 칸이면 레벨이 바뀐다. 두 칸은 평점으로, 마지막 한 칸은 매니저가 정한다 */
  need: 3,
  /** 가장 높은 레벨. LEVEL_STEPS의 순서로 센다 (0 루키 2부 ~ 9 엘리트) */
  top: 9,
} as const;

const round1 = (x: number) => Math.round(x * 10 + 1e-6) / 10;
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));
const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;

// ───────────── 하룻밤의 기록 ─────────────

/** 그날의 경기에서 만난 두 팀. 첫 번째가 1경기다. 팀 번호는 vest.ts의 순서와 같다 */
export interface Game {
  a: number;
  b: number;
}

export interface Player {
  id: string;
  team: number;
  /** 조끼 번호 */
  no: number;
  /** 지금 레벨. 아직 세 번을 못 뛰었으면 본인이 고른 레벨 */
  level: number;
  /** 늦게 왔거나 먼저 갔을 때만: 처음 뛴 경기와 마지막으로 뛴 경기 */
  from?: number;
  to?: number;
}

/** 매니저가 누른 것 하나. 되돌리면 지운다. no가 0이면 누가 넣었는지 모르는 골이다 */
export interface Tap {
  game: number;
  team: number;
  no: number;
  kind: 2 | 3 | "good";
}

/** 레벨이 정해지는 날에 매니저에게 묻는 것 하나: "이 레벨에서 뛸 만한가요?" 동그라미면 true, 아직이면 false, 못 봤으면 null */
export interface Ask {
  id: string;
  level: number;
  ring?: boolean | null;
}

/** 레벨을 계산할 때 쓰는 한 사람의 하루 */
export interface Day {
  rating: number;
  /** 뛴 경기 수. 적게 뛴 날일수록 평점이 많이 흔들린다 */
  played: number;
  /** 같이 뛴 사람들의 평균 레벨 */
  group: number;
  /** 매니저에게 물어본 레벨. 묻지 않은 날은 비운다 */
  asked?: number;
  ring?: boolean | null;
  /** 가장 많이 뛴 사람의 절반도 못 뛴 날. 평점은 나오지만 레벨에는 쓰지 않는다 */
  short?: boolean;
  /** 레벨이 바뀔 차례일 때 운영진의 답. null이면 아직 확인하지 않았고, true면 이번에는 그대로 둔다 */
  hold?: boolean | null;
  /** 끝나고 하루가 지나지 않았다. 평점은 바로 보이고, 레벨은 다음 날 정해진다 */
  sealed?: boolean;
}

/** 평점 하나가 나온 재료. 화면에 보이는 이 숫자들로 다시 계산해도 같은 평점이 나온다 */
export interface Made {
  points: number;
  good: number;
  /** 뛴 경기의 팀 점수 차를 모두 더한 것 */
  diff: number;
  played: number;
  /** 한 팀에서 함께 뛰는 사람 수 */
  on: number;
  /** 평점 1점이 되는 점수 */
  one: number;
  /** 오늘 모두가 한 경기에 만든 점수의 평균 */
  mean: number;
}
export interface Result extends Day, Made {
  id: string;
  win: number;
  lose: number;
}

const goal = (t: Tap) => (t.kind === "good" ? 0 : t.kind);
const has = (g: Game, team: number) => g.a === team || g.b === team;
/** 이 사람이 뛴 경기 번호 */
const playedIn = (p: Player, games: Game[]) => games.flatMap((g, i) => (has(g, p.team) && i + 1 >= (p.from ?? 1) && i + 1 <= (p.to ?? games.length) ? [i + 1] : []));

/** 경기마다 두 팀(a, b)의 점수. 번호를 모르는 골도 팀 점수에는 들어간다. 점수판과 같은지 견줄 때도 쓴다 */
export const scores = (games: Game[], taps: Tap[]) =>
  games.map(({ a, b }, i) => [a, b].map((team) => taps.reduce((sum, t) => (t.game === i + 1 && t.team === team ? sum + goal(t) : sum), 0)));

/** 팀 점수 차에서 내 몫 */
export const share = ({ diff, on }: Pick<Made, "diff" | "on">) => round1(diff / on);
/** 한 경기에 만든 점수: (득점 + 굿플레이 × 3 + 팀 점수 차에서 내 몫) ÷ 뛴 경기 */
export const madeBy = (m: Omit<Made, "one" | "mean">) => round1((m.points + RULE.good * m.good + share(m)) / m.played);
/** 평점: 8 + (내가 만든 점수 − 오늘 평균) ÷ 평점 1점이 되는 점수 */
const rate = (m: Made) => round1(clamp(RULE.mid + round1(madeBy(m) - m.mean) / m.one, RULE.low, RULE.high));

/** 하룻밤의 기록을 뛴 사람마다 하나씩 정리하고 평점을 매긴다. three면 3대3이다 */
export function night(players: Player[], games: Game[], taps: Tap[], asks: Ask[] = [], three = false): Result[] {
  const board = scores(games, taps);
  const { on, one: usualOne } = three ? RULE.three : RULE.five;
  const rows = players.flatMap((p) => {
    const mine = playedIn(p, games);
    if (!mine.length) return [];
    const pressed = taps.filter((t) => t.team === p.team && t.no === p.no && mine.includes(t.game));
    const gaps = mine.map((g) => (board[g - 1][0] - board[g - 1][1]) * (games[g - 1].a === p.team ? 1 : -1));
    const made = {
      points: pressed.reduce((sum, t) => sum + goal(t), 0),
      good: pressed.filter((t) => t.kind === "good").length,
      diff: gaps.reduce((a, b) => a + b, 0),
      played: mine.length,
      on,
    };
    return [{ p, made, win: gaps.filter((x) => x > 0).length, lose: gaps.filter((x) => x < 0).length, each: madeBy(made) }];
  });
  if (!rows.length) return [];

  const most = Math.max(...rows.map((r) => r.made.played));
  const isShort = (played: number) => played * 2 < most;
  // 평균과 퍼짐은 제대로 뛴 사람들로만 잡는다
  const full = rows.filter((r) => !isShort(r.made.played)).map((r) => r.each);
  const middle = mean(full);
  const spread = Math.sqrt(mean(full.map((x) => (x - middle) ** 2)));
  const today = { mean: round1(middle), one: Math.max(usualOne, round1(spread * RULE.wild)) };
  const group = round1(mean(rows.map((r) => r.p.level)));

  return rows.map(({ p, made, win, lose }) => {
    const all = { ...made, ...today };
    const day: Result = { id: p.id, ...all, win, lose, rating: rate(all), group };
    if (isShort(made.played)) day.short = true;
    const ask = asks.find((x) => x.id === p.id);
    if (ask) Object.assign(day, { asked: ask.level, ring: ask.ring ?? null });
    return day;
  });
}

// ───────────── 평점과 레벨 ─────────────

/** 그날의 기준. 이 사람에게 기대한 평점(usual)과, 잘한 날이 시작되는 평점(good), 아쉬운 날이 시작되는 평점(low) */
export interface Lines {
  usual: number;
  good: number;
  low: number;
}
/**
 * 기대한 평점은 같이 뛴 사람들의 평균 레벨에서 나온다. 센 사람들과 뛴 날은 낮아진다.
 * 기준은 같은 실력이어도 평점이 흔들리는 폭에서 나온다. 여섯 경기를 뛰면 위아래로 0.5, 네 경기를 뛰면 0.6이다.
 */
export function linesOf(level: number, { group, played }: Pick<Day, "group" | "played">): Lines {
  const usual = round1(clamp(RULE.mid + (level - group) * RULE.step, RULE.low, RULE.high));
  const reach = round1(RULE.rare * Math.sqrt(RULE.form + RULE.luck / played));
  return { usual, good: Math.min(RULE.high, round1(usual + reach)), low: round1(usual - reach) };
}
/** 평점을 레벨로 바꾼 값. 누구와 뛰었는지를 넣어서, 처음 하는 사람들 사이에서 잘한 날이 높은 레벨로 보이지 않게 한다 */
const asLevel = ({ rating, group }: Day) => group + (rating - RULE.mid) / RULE.step;

/** 첫 레벨이 될 자리. 고른 레벨과 평점에 모두의 가운데를 조금 섞는다. 2.5면 2와 3의 한가운데다 */
function firstSpot(days: Day[], own: number) {
  const seen = days.filter((d) => !d.short).map(asLevel);
  return clamp((RULE.middle * RULE.pull + own * RULE.own + seen.reduce((a, b) => a + b, 0)) / (RULE.pull + RULE.own + seen.length), 0, RULE.top);
}
/** 첫 레벨. 매니저가 답했으면 그 답을 따르고, 묻지 않았으면 가까운 레벨이다 */
function firstLevel(days: Day[], own: number) {
  const { asked, ring } = days[days.length - 1];
  return asked !== undefined && ring != null ? sayLevel(asked, ring) : clamp(Math.floor(firstSpot(days, own) + 0.5 + 1e-9), 0, RULE.top);
}
/** 매니저의 답은 늘 같은 뜻이다. 동그라미면 물어본 레벨, 아직이면 바로 아래 레벨 */
const sayLevel = (asked: number, ring: boolean) => clamp(ring ? asked : asked - 1, 0, RULE.top);

/** 다음 픽업이 무엇인지. up은 승급전, keep은 지금 레벨을 지키는 날, 보통 픽업이면 null */
export function doorOf(level: number, at: number): "up" | "keep" | null {
  if (level >= 0 && level < RULE.top && at >= RULE.need - 1) return "up";
  if (level > 0 && at <= 1 - RULE.need) return "keep";
  return null;
}

export interface Step {
  before: number;
  level: number;
  /** 레벨 안에서의 자리. 0이 가운데이고 -2부터 2까지다. 2에 서면 다음 픽업이 승급전이다 */
  at: number;
  move: number;
  /** 그날의 기준. 첫 레벨이 나올 때까지는 null */
  lines: Lines | null;
  /** 레벨이 정해지는 날이었나. first는 첫 레벨이 나온 날 */
  kind: "first" | "up" | "keep" | null;
  /** 레벨이 정해지는 날이었는데 아직 알려 주지 않는다. 하루가 지나지 않았거나, 운영진이 확인하기 전이다 */
  wait: boolean;
}

/**
 * 한 사람이 뛴 날들을 차례로 따라가며 레벨을 구한다. own은 처음에 본인이 고른 레벨이다. 세 번 뛰기 전에는 level이 -1이다.
 * 그날의 기준을 넘으면 한 칸 위, 아래 기준에 못 미치면 한 칸 아래. 두 칸 위에 서면 다음 픽업이 승급전이다.
 * 승급전에서는 평점을 보지 않는다. 동그라미를 받으면 다음 레벨, 아직이면 한 칸 아래에서 다시, 못 봤으면 다음 픽업에 다시 한다.
 * 두 칸 아래에 서면 다음 픽업에서 지금 레벨을 지킨다. 동그라미를 받으면 가운데로, 아직이면 한 단계 아래로 간다.
 * 레벨이 정해지는 날의 결과는 하루 뒤에 나온다.
 */
export function walk(days: Day[], own: number) {
  let level = -1;
  let at = 0;
  const steps = days.map((d, i): Step => {
    const before = level;
    const from = at;
    // 첫 레벨이 나오기 전에 한 번 더 뛰었다
    if (i >= RULE.open && level < 0) return { before, level, at, move: 0, lines: null, kind: null, wait: true };
    if (i < RULE.open) {
      const last = i === RULE.open - 1;
      const wait = last && !!d.sealed;
      if (last && !wait) level = firstLevel(days.slice(0, RULE.open), own);
      return { before, level, at, move: 0, lines: null, kind: last ? "first" : null, wait };
    }
    const lines = linesOf(level, d);
    // 물어본 기록이 있으면 그것을 따른다. 나중에 앞의 평점을 고쳐도 매니저가 이미 정한 레벨은 바뀌지 않는다
    const kind = d.asked === undefined ? doorOf(level, at) : d.asked > level ? "up" : "keep";
    let wait = false;
    if (kind && d.sealed) wait = true;
    else if (kind) {
      const ring = d.short ? null : (d.ring ?? null);
      const turn = kind === "up" ? ring === true : ring === false;
      if (turn && d.hold === null) wait = true;
      else if (turn && !d.hold) {
        level = clamp(level + (kind === "up" ? 1 : -1), 0, RULE.top);
        at = 0;
      } else if (ring !== null) at = kind === "up" ? RULE.need - 2 : 0;
    } else if (!d.short) at = clamp(at + (d.rating >= lines.good ? 1 : d.rating <= lines.low ? -1 : 0), 1 - RULE.need, RULE.need - 1);
    return { before, level, at, move: Math.sign(level - before) || Math.sign(at - from), lines, kind, wait };
  });
  return { steps, level, at };
}

/**
 * 매니저에게 "이 레벨에서 뛸 만한가요?"라고 물어볼 레벨. 묻지 않는 픽업이면 null.
 * 첫 레벨은 세 번째 픽업이 끝나고(today) 두 레벨 사이에 걸렸을 때만 묻는다. 위쪽 레벨을 묻는다.
 */
export function askLevel(days: Day[], own: number, today?: Day): number | null {
  if (days.length < RULE.open) {
    if (!today || days.length < RULE.open - 1) return null;
    const spot = firstSpot([...days, today], own);
    const up = Math.floor(spot) + 1;
    return up <= RULE.top && Math.abs(spot - (up - 0.5)) <= RULE.near + 1e-9 ? up : null;
  }
  const { level, at } = walk(days, own);
  const door = doorOf(level, at);
  return door === "up" ? level + 1 : door === "keep" ? level : null;
}

// ───────────── 매니저 기록 점검 ─────────────

/** 매니저가 한 번 일한 기록 */
export interface Shift {
  manager: string;
  games: number;
  good: number;
  asks: Ask[];
}
export interface Habit {
  manager: string;
  /** 한 경기에 누른 굿플레이 */
  good: number;
  /** "못 봤어요"의 비율 */
  unsure: number;
  /** 답한 사람 가운데 동그라미의 비율. 매니저마다 후하고 짠 정도 */
  yes: number;
}

/** 매니저마다 버릇이 다른지 달마다 견줄 숫자 */
export function habits(shifts: Shift[]): Habit[] {
  return [...new Set(shifts.map((s) => s.manager))].map((manager) => {
    const mine = shifts.filter((s) => s.manager === manager);
    const asks = mine.flatMap((s) => s.asks);
    const said = asks.filter((a) => a.ring != null);
    const sum = (of: (s: Shift) => number) => mine.reduce((a, s) => a + of(s), 0);
    const rate = (n: number, all: number) => (all ? n / all : 0);
    return { manager, good: sum((s) => s.good) / sum((s) => s.games), unsure: rate(asks.length - said.length, asks.length), yes: rate(said.filter((a) => a.ring).length, said.length) };
  });
}
