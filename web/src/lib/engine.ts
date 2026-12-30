// 픽업 엔진: 매니저가 누른 것 → 그날 평점 → 누적 → 레벨, 그리고 원픽.
// 화면도 DB도 모르는 계산만 둔다. 같은 기록이면 늘 같은 답이라서, 기록을 고치면 처음부터 다시 계산한다.
// 규칙과 숫자를 고른 까닭: docs/tapin-level-system.md

/** 가정으로 만든 계산에서 고른 시작값이다. 첫 열 번 동안 운영진이 따로 본 것과 견줘서 다시 맞춘다. */
export const RULE = {
  /** 굿플레이 하나의 무게. 2점 골 하나와 같다 */
  good: 2,
  /** 그날 가운데인 사람의 평점. 잘한 쪽은 넓게, 아쉬운 쪽은 좁게 벌린다 */
  mid: 6.5,
  up: 1.2,
  down: 0.7,
  /** 가장 작은 퍼짐. 모두 비슷하게 뛴 날 작은 차이가 크게 보이지 않게 한다 */
  spread: 1,
  /** 레벨이 한 단계 높으면 그날 퍼짐의 이만큼 더 잘한다고 본다 */
  step: 0.368,
  /** 레벨은 세 번 뛰면 나온다. 이때 고른 레벨은 기록 두 개만큼, 동그라미는 두 단계만큼 친다 */
  open: 3,
  own: 2,
  look: 2,
  /** 세 칸이면 레벨이 바뀐다 */
  need: 3,
  /** 누적은 최근 다섯 번의 평균이다 */
  recent: 5,
  /** 원픽은 원 셋부터. 매니저의 원은 둘로 친다 */
  circles: 3,
  manager: 2,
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

/** 경기 사이에 견준 두 사람과 동그라미를 받은 사람. 잘 모르겠다고 했으면 null */
export interface Look {
  game: number;
  two: [string, string];
  ring: string | null;
}

/** 레벨을 계산할 때 쓰는 한 사람의 하루 */
export interface Day {
  rating: number;
  /** 같이 뛴 사람들의 평균 레벨 */
  group: number;
  /** 매니저 동그라미. 내가 받았으면 true, 상대가 받았으면 false, 모르겠다고 했으면 null. 견주지 않은 날은 비운다 */
  ring?: boolean | null;
  /** 나와 견준 사람의 레벨 */
  peer?: number;
  /** 가장 많이 뛴 사람의 절반도 못 뛴 날. 평점은 나오지만 레벨에는 쓰지 않는다 */
  short?: boolean;
  /** 운영진이 이번에는 레벨을 그대로 두기로 했거나 아직 확인하지 않은 날 */
  hold?: boolean;
}

export interface Result extends Day {
  id: string;
  points: number;
  good: number;
  win: number;
  lose: number;
  played: number;
}

const goal = (t: Tap) => (t.kind === "good" ? 0 : t.kind);
const has = (g: Game, team: number) => g.a === team || g.b === team;
/** 이 사람이 뛴 경기 번호 */
const playedIn = (p: Player, games: Game[]) => games.flatMap((g, i) => (has(g, p.team) && i + 1 >= (p.from ?? 1) && i + 1 <= (p.to ?? games.length) ? [i + 1] : []));

/** 경기마다 두 팀(a, b)의 점수. 번호를 모르는 골도 팀 점수에는 들어간다. 점수판과 같은지 견줄 때도 쓴다 */
export const scores = (games: Game[], taps: Tap[]) =>
  games.map(({ a, b }, i) => [a, b].map((team) => taps.reduce((sum, t) => (t.game === i + 1 && t.team === team ? sum + goal(t) : sum), 0)));

/** 하룻밤의 기록을 뛴 사람마다 하나씩 정리하고 평점을 매긴다 */
export function night(players: Player[], games: Game[], taps: Tap[], looks: Look[] = []): Result[] {
  const board = scores(games, taps);
  const rows = players.flatMap((p) => {
    const mine = playedIn(p, games);
    if (!mine.length) return [];
    const pressed = taps.filter((t) => t.team === p.team && t.no === p.no && mine.includes(t.game));
    const points = pressed.reduce((sum, t) => sum + goal(t), 0);
    const good = pressed.filter((t) => t.kind === "good").length;
    const gaps = mine.map((g) => (board[g - 1][0] - board[g - 1][1]) * (games[g - 1].a === p.team ? 1 : -1));
    const win = gaps.filter((x) => x > 0).length;
    const lose = gaps.filter((x) => x < 0).length;
    return [{ p, points, good, win, lose, played: mine.length, each: (points + RULE.good * good + win) / mine.length }];
  });
  if (!rows.length) return [];

  const most = Math.max(...rows.map((r) => r.played));
  const isShort = (r: { played: number }) => r.played * 2 < most;
  // 가운데와 퍼짐은 제대로 뛴 사람들로만 잡는다
  const full = rows.filter((r) => !isShort(r)).map((r) => r.each);
  const middle = mean(full);
  const spread = Math.max(RULE.spread, Math.sqrt(mean(full.map((x) => (x - middle) ** 2))));
  const group = round1(mean(rows.map((r) => r.p.level)));

  return rows.map(({ p, points, good, win, lose, played, each }) => {
    const z = (each - middle) / spread;
    const day: Result = { id: p.id, points, good, win, lose, played, rating: ratingAt(z), group };
    if (isShort({ played })) day.short = true;
    const look = looks.find((l) => l.two.includes(p.id));
    const peer = look && players.find((o) => o.id !== p.id && look.two.includes(o.id));
    if (look && peer) Object.assign(day, { ring: look.ring === null ? null : look.ring === p.id, peer: peer.level });
    return day;
  });
}

// ───────────── 평점과 레벨 ─────────────

/** 그날 가운데에서 얼마나 떨어졌는지를 1~10의 평점으로 */
const ratingAt = (z: number) => round1(clamp(RULE.mid + z * (z > 0 ? RULE.up : RULE.down), 1, 10));
/** 같은 레벨 사람이 그날 보통 받는 평점. 센 사람들과 뛴 날은 낮아진다 */
export const usual = (level: number, group: number) => ratingAt((level - group) * RULE.step);
/** 평점을 레벨로 바꾼 값. 누구와 뛰었는지를 넣어서, 처음 하는 사람들 사이에서 잘한 날이 높은 레벨로 보이지 않게 한다 */
const asLevel = ({ rating, group }: Day) => group + (rating - RULE.mid) / (rating > RULE.mid ? RULE.up : RULE.down) / RULE.step;

/** 첫 레벨: 고른 레벨, 평점, 매니저가 본 것의 평균. 없는 기록은 빼고 센다 */
function firstLevel(days: Day[], own: number) {
  const seen = days.flatMap((d) => [
    ...(d.short ? [] : [asLevel(d)]),
    ...(d.peer === undefined ? [] : [d.peer + (d.ring === true ? RULE.look : d.ring === false ? -RULE.look : 0)]),
  ]);
  return clamp(Math.round((own * RULE.own + seen.reduce((a, b) => a + b, 0)) / (RULE.own + seen.length) + 1e-9), 0, RULE.top);
}

export interface Step {
  before: number;
  level: number;
  /** 레벨 안에서의 자리. 0이 가운데이고 -2부터 2까지다 */
  at: number;
  move: number;
  /** 그날 내 레벨이 보통 받는 평점. 첫 레벨이 나올 때까지는 null */
  usual: number | null;
  /** 누적: 최근 다섯 번을 레벨로 바꾼 값의 평균 */
  total: number | null;
  /** 세 칸을 채웠지만 레벨이 안 바뀐 까닭. total: 최근 다섯 번이 아직 모자라다, hold: 운영진이 그대로 두었거나 아직 확인하지 않았다 */
  wait: false | "total" | "hold";
}

/**
 * 한 사람이 뛴 날들을 차례로 따라가며 레벨을 구한다. own은 처음에 본인이 고른 레벨이다. 세 번 뛰기 전에는 level이 -1이다.
 * 평점이 보통보다 높고 매니저 동그라미도 받으면 한 칸 위, 둘 다 아니면 한 칸 아래, 하나면 그대로.
 * 세 칸을 채우고 누적도 옆 레벨에 들어가면 레벨이 바뀐다. 아직이면 그 앞 칸에서 기다린다.
 */
export function walk(days: Day[], own: number) {
  const levels: number[] = [];
  let level = -1;
  let at = 0;
  const steps = days.map((d, i): Step => {
    const before = level;
    if (!d.short) levels.push(asLevel(d));
    const last = levels.slice(-RULE.recent);
    const total = last.length ? mean(last) : null;
    let normal: number | null = null;
    let move = 0;
    let wait: Step["wait"] = false;
    if (i === RULE.open - 1) level = firstLevel(days.slice(0, RULE.open), own);
    if (i >= RULE.open) {
      normal = usual(level, d.group);
      const high = Math.sign(round1(d.rating - normal));
      const seen = d.ring === true ? 1 : d.ring === false ? -1 : 0;
      move = !d.short && high === seen ? high : 0;
      if (Math.abs(at + move) < RULE.need) at += move;
      else {
        const next = level + move;
        const ready = last.length === RULE.recent && (total! - level) * move >= 0.5 - 1e-9;
        if (next >= 0 && next <= RULE.top) {
          wait = !ready ? "total" : d.hold ? "hold" : false;
          if (!wait) {
            level = next;
            at = 0;
          }
        }
      }
    }
    return { before, level, at, move, usual: normal, total, wait };
  });
  return { steps, level, at };
}

// ───────────── 매니저가 견줄 두 사람 ─────────────

export interface Duo {
  game: number;
  two: [string, string];
}

/** 짝마다 들어갈 수 있는 경기가 주어질 때, 되도록 많은 짝을 서로 다른 경기에 앉힌다 */
function seat(can: number[][]) {
  const taken = new Map<number, number>();
  const sit = (k: number, tried: Set<number>): boolean =>
    can[k].some((g) => {
      if (tried.has(g)) return false;
      tried.add(g);
      const other = taken.get(g);
      if (other !== undefined && !sit(other, tried)) return false;
      taken.set(g, k);
      return true;
    });
  can.forEach((_, k) => sit(k, new Set()));
  return taken;
}

/**
 * 경기가 끝날 때마다 매니저가 견줄 두 사람. 18명이 아홉 경기를 뛰면 경기마다 하나씩이라 모두 한 번씩 나온다.
 * 경기가 넉넉하면 매니저가 얼굴을 익힌 3번째 경기부터 마지막 앞 경기까지만 쓰고, 모자라면 2번째, 마지막, 첫 경기 순서로 더 쓴다.
 * 방금 뛴 사람 중에서 레벨이 비슷한 둘이고, 한 사람은 하룻밤에 한 번만 나온다. 뽑을 때마다 다르니 한 번 뽑아서 저장한다.
 */
export function duos(players: Player[], games: Game[], random: () => number = Math.random): Duo[] {
  const last = games.length;
  const left = games.map((_, i) => i + 1).filter((g) => players.some((p) => (p.from ?? 1) <= g));
  const breaks = left.filter((g) => g > 2 && g < last);
  for (const g of [2, last, 1]) if (breaks.length < Math.floor(players.length / 2) && left.includes(g) && !breaks.includes(g)) breaks.push(g);
  const played = new Map(players.map((p) => [p.id, playedIn(p, games).filter((g) => breaks.includes(g))]));
  const here = players.filter((p) => played.get(p.id)!.length);
  let best: Duo[] = [];
  let least = Infinity;
  for (let turn = 0; turn < 200 && least > 1.3; turn++) {
    // 레벨 순서로 세우고 조금 흔들어서 옆 사람끼리 묶는다. 짝이 안 나오면 점점 더 흔든다
    const line = here.map((p) => ({ p, at: p.level + random() * (0.9 + turn * 0.05) })).sort((a, b) => a.at - b.at).map((x) => x.p);
    if (line.length % 2) line.splice(Math.floor(random() * line.length), 1);
    const twos = line.flatMap((p, i) => (i % 2 ? [[line[i - 1], p]] : []));
    const taken = [...seat(twos.map((two) => breaks.filter((g) => two.every((p) => played.get(p.id)!.includes(g)))))];
    const gaps = taken.map(([, k]) => Math.abs(twos[k][0].level - twos[k][1].level));
    const cost = (Math.min(breaks.length, twos.length) - taken.length) * 10 + Math.max(0, ...gaps) + gaps.reduce((a, b) => a + b, 0) / 10;
    if (cost >= least) continue;
    least = cost;
    // 앞에 나온 사람이 레벨이 낮다는 게 드러나지 않게, 팀과 번호 순서로 놓는다
    best = taken.sort((a, b) => a[0] - b[0]).map(([game, k]) => {
      const order = (p: Player) => (games[game - 1].a === p.team ? 0 : 100) + p.no;
      const [a, b] = [...twos[k]].sort((x, y) => order(x) - order(y));
      return { game, two: [a.id, b.id] };
    });
  }
  return best;
}

// ───────────── 원픽과 매니저 기록 점검 ─────────────

/** 원픽. circles는 상대 팀이 원을 그려 준 사람들, manager는 매니저가 고른 사람. 가장 많은 사람이 여럿이면 모두 원픽이다 */
export function onePick(circles: string[], manager?: string): string[] {
  const count = new Map<string, number>();
  const add = (id: string, n: number) => count.set(id, (count.get(id) ?? 0) + n);
  circles.forEach((id) => add(id, 1));
  if (manager) add(manager, RULE.manager);
  const most = Math.max(RULE.circles, ...count.values());
  return [...count].filter(([, n]) => n === most).map(([id]) => id);
}

/** 매니저가 한 번 일한 기록 */
export interface Shift {
  manager: string;
  games: number;
  good: number;
  looks: Look[];
}
export interface Habit {
  manager: string;
  /** 한 경기에 누른 굿플레이 */
  good: number;
  /** "잘 모르겠어요"의 비율 */
  unsure: number;
  /** 한 사람에게 잇따라 준 동그라미가 가장 길 때 */
  streak: { id: string; count: number } | null;
}

/** 매니저마다 버릇이 다른지 달마다 견줄 숫자. 일한 순서대로 넣는다 */
export function habits(shifts: Shift[]): Habit[] {
  return [...new Set(shifts.map((s) => s.manager))].map((manager) => {
    const mine = shifts.filter((s) => s.manager === manager);
    const looks = mine.flatMap((s) => s.looks);
    const runs = new Map<string, number>();
    let streak: Habit["streak"] = null;
    for (const { two, ring } of looks) {
      if (ring === null) continue;
      for (const id of two) runs.set(id, id === ring ? (runs.get(id) ?? 0) + 1 : 0);
      const count = runs.get(ring)!;
      if (count > (streak?.count ?? 0)) streak = { id: ring, count };
    }
    const sum = (of: (s: Shift) => number) => mine.reduce((a, s) => a + of(s), 0);
    return { manager, good: sum((s) => s.good) / sum((s) => s.games), unsure: looks.length ? looks.filter((l) => l.ring === null).length / looks.length : 0, streak };
  });
}
