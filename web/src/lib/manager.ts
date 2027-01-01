// 매니저의 기록지: 출석 → 조끼 → 경기(골과 굿플레이) → 레벨 질문 두세 개 → 오늘의 원픽.
// 화면도 저장도 모르는 계산만 둔다. 함수는 모두 새 기록지를 돌려준다. 화면은 components/manager/, 저장은 lib/keeper.ts
import { levelIndex, type LevelStep } from "./card";
import type { Shape } from "./draw";
import { askLevel, night, RULE, scores, type Ask, type Day, type Game, type Player, type Tap } from "./engine";
import { isThree, teamCount, threeTeams } from "./match";
import { NO_LEVEL } from "./records";

/** 신청하고 입금한 사람. 전화번호는 매니저에게 가지 않는다 */
export interface Person {
  id: string;
  name: string;
  level: LevelStep | null;
  /** 지금까지 뛴 날과 처음에 고른 레벨. 오늘 누구의 레벨을 물을지 정할 때만 쓴다 */
  days?: Day[];
  own?: number;
}
export interface Pressed extends Tap {
  /** 눌렀을 때 경기 시계에 남은 초. 나중에 더한 것은 null */
  at: number | null;
  /** 물어봐도 누가 넣었는지 모르는 골 */
  lost?: boolean;
}
/** left: 멈춰 있을 때 남은 초, since: 이 시각(ms)부터 가고 있다 */
export interface Clock {
  left: number;
  since: number | null;
}
/** fix는 끝난 경기를 다시 열어 고치는 때 */
export type Stage = "come" | "vest" | "live" | "break" | "fix" | "done" | "ask" | "star" | "end";
export interface Night {
  v: 1;
  /** 마지막으로 적은 폰 */
  by: string;
  /** 3대3으로 하는 날. 없으면 5대5다 */
  three?: true;
  stage: Stage;
  /** 온 사람. 조끼를 나누기 전에는 번호가 0이다 */
  here: Player[];
  /** 시작한 경기들 */
  games: Game[];
  /** 보고 있는 경기. 1부터 */
  now: number;
  /** 다음 경기에 뛸 두 팀을 직접 골랐을 때만 */
  next: Game | null;
  taps: Pressed[];
  /** 레벨 질문에 한 답 */
  asks: Ask[];
  star: { id: string; shape: Shape } | null;
  clock: Clock;
  /** 고치기를 마치면 돌아갈 곳 */
  back?: "done" | "end";
  /** 끝낸 뒤에 고쳐서 다시 보내야 한다 */
  unsent?: boolean;
}
type Random = () => number;

/** 한 경기는 5대5면 10분, 3대3이면 7분이다 */
export const GAME = 600;
export const GAME3 = 420;
/** capacity는 모집 인원. 예전 DB가 알려 주지 않으면 5대5로 본다 */
export function newNight(by: string, capacity?: number): Night {
  const three = capacity !== undefined && isThree(capacity);
  return {
    v: 1, by, ...(three && { three }), stage: "come", here: [], games: [], now: 0, next: null, taps: [], asks: [], star: null,
    clock: { left: three ? GAME3 : GAME, since: null },
  };
}
/** 저장된 기록지. 아직 없거나 모르는 모양이면 null */
export function readNight(data: unknown): Night | null {
  const n = data as Partial<Night> | null;
  return n && n.v === 1 && [n.here, n.games, n.taps, n.asks].every(Array.isArray) && n.clock ? (n as Night) : null;
}

// ───────────── 출석과 조끼 ─────────────

const player = ({ id, level }: Person): Player => ({ id, team: 0, no: 0, level: level ? levelIndex(level) : NO_LEVEL });
export const check = (n: Night, p: Person): Night => ({ ...n, here: n.here.some((x) => x.id === p.id) ? n.here.filter((x) => x.id !== p.id) : [...n.here, player(p)] });
export const checkAll = (n: Night, people: Person[]): Night => ({ ...n, here: people.map((p) => n.here.find((x) => x.id === p.id) ?? player(p)) });

/** 가장 적은 팀의 비어 있는 첫 번호를 준다. 먼저 간 사람의 번호는 기록이 섞이지 않게 비워 둔다 */
function seat(here: Player[], p: Player, teams: number): Player {
  const size = (t: number) => here.filter((x) => x.team === t && x.to === undefined).length;
  const team = Array.from({ length: teams }, (_, t) => t).sort((a, b) => size(a) - size(b))[0];
  const used = new Set(here.filter((x) => x.team === team).map((x) => x.no));
  let no = 1;
  while (used.has(no)) no++;
  return { ...p, team, no };
}

const shuffle = <T,>(list: T[], random: Random): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
/** 온 사람을 몇 팀으로 나눌지 */
const split = (n: Night) => (n.three ? threeTeams : teamCount)(n.here.length);
/**
 * 온 사람을 인원과 실력이 비슷한 팀으로 나누고, 팀마다 1번부터 번호를 준다.
 * 레벨이 비슷한 사람끼리 팀 수만큼 묶어서 같은 번호를 주고, 한 명씩 다른 팀으로 보낸다. 그래서 같은 번호끼리 맡으면 실력이 비슷하다.
 * 묶음의 순서는 섞는다. 몇 번이 잘하는 번호인지는 드러나지 않는다.
 */
export function deal(n: Night, random: Random = Math.random): Night {
  const teams = split(n);
  const line = shuffle(n.here, random).sort((a, b) => b.level - a.level);
  // 딱 나누어떨어지지 않으면 한 묶음이 모자란다. 어느 레벨에서 모자랄지도 섞고, 마지막 번호를 준다
  const few = line.length % teams;
  const last = line.splice(Math.floor(random() * (Math.floor(line.length / teams) + 1)) * teams, few);
  const groups = shuffle(Array.from({ length: line.length / teams }, (_, i) => line.slice(i * teams, (i + 1) * teams)), random);
  const here = [...groups, last].flatMap((group, i) => shuffle(group, random).map((p, team) => ({ ...p, team, no: i + 1 })));
  return { ...n, stage: "vest", here: here.sort((a, b) => a.team - b.team || a.no - b.no) };
}
/** 조끼를 나눈다. 이미 나눴는데 출석만 고쳤으면 새로 온 사람에게만 번호를 준다 */
export function dress(n: Night, random: Random = Math.random): Night {
  const had = n.here.filter((p) => p.no);
  const teams = split(n);
  if (new Set(had.map((p) => p.team)).size !== teams) return deal(n, random);
  return { ...n, stage: "vest", here: n.here.filter((p) => !p.no).reduce((list, p) => [...list, seat(list, p, teams)], had) };
}
/** 두 사람의 조끼를 바꾼다 */
export function swap(n: Night, a: string, b: string): Night {
  const [x, y] = [a, b].map((id) => n.here.find((p) => p.id === id)!);
  return { ...n, here: n.here.map((p) => (p === x ? { ...x, team: y.team, no: y.no } : p === y ? { ...y, team: x.team, no: x.no } : p)) };
}
export const teamsOf = (n: Night) => Math.max(...n.here.map((p) => p.team)) + 1;

// ───────────── 경기 순서 ─────────────

const PAIRS: Record<number, [number, number][]> = {
  2: [[0, 1]],
  3: [[0, 1], [1, 2], [2, 0]],
  4: [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]],
};
/** 만날 수 있는 두 팀을 뛰는 순서대로. 한 팀이 세 번 내리 뛰지 않는다 */
export const pairs = (teams: number): Game[] => PAIRS[teams].map(([a, b]) => ({ a, b }));
/** 네 팀은 두 바퀴째에 순서를 바꾼다. 그래야 열두 경기에서 네 팀이 똑같이 한 번씩만 이어서 뛰고, 두 경기보다 오래 쉬지 않는다 */
const AGAIN: Game[] = [[0, 3], [1, 2], [1, 3], [0, 2], [0, 1], [2, 3]].map(([a, b]) => ({ a, b }));
/** 순서대로 돌아가는 다음 경기 */
export function turn(games: Game[], teams: number): Game {
  const order = teams === 4 ? [...pairs(4), ...AGAIN] : pairs(teams);
  return order[games.length % order.length];
}
export const nextGame = (n: Night): Game => n.next ?? turn(n.games, teamsOf(n));

export const begin = (n: Night, now: number): Night => startNext({ ...n, games: [], taps: [], asks: [], next: null }, now);
export function startNext(n: Night, now: number): Night {
  const games = [...n.games, nextGame(n)];
  return { ...n, stage: "live", games, now: games.length, next: null, clock: { left: n.three ? GAME3 : GAME, since: now } };
}
export const choosePair = (n: Night, next: Game): Night => ({ ...n, next });

/** 늦게 온 사람은 가장 적은 팀에 들어가 다음 경기부터 뛴다 */
export const arrive = (n: Night, person: Person): Night => ({ ...n, here: [...n.here, { ...seat(n.here, player(person), teamsOf(n)), from: n.games.length + 1 }] });
/** 먼저 간 사람은 방금 끝난 경기까지 뛴 것으로 적는다. 한 번도 못 뛰고 갔으면 온 사람에서 뺀다 */
export const leave = (n: Night, id: string): Night => ({ ...n, here: n.here.flatMap((p) => (p.id !== id ? [p] : (p.from ?? 1) > n.games.length ? [] : [{ ...p, to: n.games.length }])) });
export const stay = (n: Night, id: string): Night => ({ ...n, here: n.here.map((p) => (p.id === id ? { ...p, to: undefined } : p)) });

/** 그 경기에 뛸 수 있는 한 팀. 번호 순서 */
export const squad = (n: Night, team: number, game = n.now) => n.here.filter((p) => p.team === team && (p.from ?? 1) <= game && game <= (p.to ?? Infinity)).sort((a, b) => a.no - b.no);

// ───────────── 경기 중 ─────────────

export const leftAt = ({ left, since }: Clock, now: number) => (since === null ? left : Math.max(0, left - Math.floor(Math.max(0, now - since) / 1000)));
/** 시계를 멈추거나 다시 가게 한다 */
export const toggleClock = (n: Night, now: number): Night => ({ ...n, clock: { left: leftAt(n.clock, now), since: n.clock.since === null ? now : null } });

export const press = (n: Night, tap: Pick<Tap, "team" | "no" | "kind">, now: number): Night => ({ ...n, taps: [...n.taps, { game: n.now, ...tap, at: n.stage === "live" ? leftAt(n.clock, now) : null }] });
/** 이 경기에서 누른 것과 기록지에서의 자리. 누른 순서 */
export const tapsOf = (n: Night, game = n.now) => n.taps.flatMap((t, index) => (t.game === game ? [{ ...t, index }] : []));
export const drop = (n: Night, index: number): Night => ({ ...n, taps: n.taps.filter((_, i) => i !== index) });
export const scoreOf = (n: Night, game = n.now) => scores(n.games, n.taps)[game - 1];

export const endGame = (n: Night, now: number): Night => ({ ...n, stage: "break", clock: { left: leftAt(n.clock, now), since: null } });
/** 방금 끝낸 경기를 이어서 한다. 시계는 멈춘 채로 열린다 */
export const resume = (n: Night): Night => ({ ...n, stage: "live" });
/** 다 끝난 뒤에 한 경기를 다시 열어 고친다 */
export const fix = (n: Night, game: number): Night => ({ ...n, now: game, stage: "fix", back: n.stage === "end" ? "end" : "done" });
export const fixed = (n: Night): Night => ({ ...n, now: n.games.length, stage: n.back ?? "done", unsent: n.back === "end" });
/** 기록을 보냈다 */
export const finished = (n: Night): Night => ({ ...n, stage: "end", unsent: false });

// ───────────── 쉬는 시간 ─────────────

/** 누가 넣었는지 물어볼 골 */
export const unknown = (n: Night) => tapsOf(n).filter((t) => t.no === 0 && !t.lost);
/** no가 null이면 아무도 모르는 골이다. 팀 점수에만 남는다 */
export const answer = (n: Night, index: number, no: number | null): Night => ({ ...n, taps: n.taps.map((t, i) => (i !== index ? t : no === null ? { ...t, lost: true } : { ...t, no })) });

// ───────────── 레벨 질문 ─────────────

/** 경기 중에 조금 더 볼 사람. 승급전이거나 지금 레벨을 지키는 날인 사람이다 */
export const watched = (n: Night, people: Person[]) => people.filter((p) => p.days && askLevel(p.days, p.own ?? NO_LEVEL) !== null && n.here.some((x) => x.id === p.id)).map((p) => p.id);
/** 다 끝난 뒤 한 명씩 묻는 "이 레벨에서 뛸 만한가요?" 절반도 못 뛴 사람은 묻지 않는다. 이미 답했으면 그 답이 들어 있다 */
export function asksOf(n: Night, people: Person[]): Ask[] {
  if (!n.taps.length) return [];
  return night(n.here, n.games, n.taps, [], n.three).flatMap((day) => {
    const { days, own } = people.find((p) => p.id === day.id) ?? {};
    const level = days && !day.short ? askLevel(days, own ?? NO_LEVEL, day) : null;
    return level === null ? [] : [n.asks.find((a) => a.id === day.id && a.level === level) ?? { id: day.id, level }];
  });
}
/** ring은 동그라미면 true, 아직이면 false, 못 봤으면 null */
export const reply = (n: Night, { id, level }: Ask, ring: boolean | null): Night => ({ ...n, asks: [...n.asks.filter((a) => a.id !== id), { id, level, ring }] });
/** 그 레벨에서 뛰고 있는 다른 사람들. 매니저가 견주어 볼 수 있게 번호로 알려 준다 */
export const sameLevel = (n: Night, { id, level }: Ask, people: Person[]) => n.here.filter((p) => p.id !== id && p.level === level && (people.find((x) => x.id === p.id)?.days?.length ?? 0) >= RULE.open);

/** 마지막 경기였다. 잘못 시작해서 아무것도 안 적은 경기는 뺀다 */
export function wrapUp(n: Night): Night {
  const empty = n.games.length > 1 && !n.taps.some((t) => t.game === n.games.length);
  const games = empty ? n.games.slice(0, -1) : n.games;
  return { ...n, stage: "done", games, now: games.length };
}

// ───────────── 보내기 ─────────────

/** 온 사람의 팀과 번호, 경기, 평점. 아무것도 적지 않은 날은 평점을 만들지 않는다 */
export function report(n: Night) {
  const board = scores(n.games, n.taps);
  const level = new Map(n.here.map((p) => [p.id, p.level]));
  return {
    people: n.here.map(({ id, team, no }) => ({ id, team, no })),
    games: n.games.map(({ a, b }, i) => ({ a, b, winner: board[i][0] === board[i][1] ? null : board[i][0] > board[i][1] ? a : b })),
    results: (n.taps.length ? night(n.here, n.games, n.taps, n.asks, n.three) : []).map((r) => ({ ...r, level: level.get(r.id)!, asked: r.asked ?? null, ring: r.ring ?? null, short: !!r.short })),
    star: n.star?.id ?? null,
  };
}
export type Report = ReturnType<typeof report>;
/** 오늘 적은 것: 경기, 골, 굿플레이 */
export const totals = (n: Night) => ({ games: n.games.length, goals: n.taps.filter((t) => t.kind !== "good").length, good: n.taps.filter((t) => t.kind === "good").length });
