import { describe, expect, it } from "vitest";
import { LEVEL_STEPS } from "./card";
import { askLevel, doorOf, habits, linesOf, madeBy, night, RULE, scores, walk, type Day, type Game, type Player, type Tap } from "./engine";
import { turn } from "./manager";

/** 여섯 명씩 세 팀, 열두 경기. 매니저 화면이 다음 경기를 정하는 순서 그대로다 */
const GAMES = Array.from({ length: 12 }).reduce<Game[]>((list) => [...list, turn(list, 3)], []);
const everyone = (level: (i: number) => number = () => 4): Player[] => Array.from({ length: 18 }, (_, i) => ({ id: `p${i}`, team: i % 3, no: Math.floor(i / 3) + 1, level: level(i) }));
const tap = (game: number, p: { team: number; no: number }, kind: Tap["kind"]): Tap => ({ game, team: p.team, no: p.no, kind });
const by = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!;
it("레벨은 카드의 열 단계와 같다", () => {
  expect(RULE.top).toBe(LEVEL_STEPS.length - 1);
});

describe("하룻밤의 기록", () => {
  const people = everyone();
  const [ace, rival] = people;
  const taps = [tap(1, ace, 2), tap(1, ace, 3), tap(1, ace, "good"), tap(1, rival, 2), tap(3, ace, 2)];

  it("골은 점수로, 굿플레이는 횟수로 세고 뛴 경기의 팀 점수 차를 더한다", () => {
    expect(scores(GAMES, taps)[0]).toEqual([5, 2]);
    expect(by(night(people, GAMES, taps), "p0")).toMatchObject({ points: 7, good: 1, diff: 5, win: 2, lose: 0, played: 8 });
    expect(by(night(people, GAMES, taps), "p1")).toMatchObject({ points: 2, good: 0, diff: -3, win: 0, lose: 1, played: 8 });
  });

  it("평점은 한 경기에 만든 점수를 그날 평균과 견준 값이다. 5대5는 3점, 3대3은 5점이 평점 1점이다", () => {
    // 둘씩 두 번: 5 대 2, 3 대 2. 팀 점수 차 4점은 다섯이 나눠 0.8점이다.
    // 한 경기에 만든 점수는 (5+3+0.8)/2 = 4.4, (2-0.8)/2 = 0.6, (3+0.8)/2 = 1.9, 0.6이고 평균은 1.9다
    const four = [0, 1, 0, 1].map((team, i) => ({ id: `p${i}`, team, no: i < 2 ? 1 : 2, level: 4 }));
    const two = [{ a: 0, b: 1 }, { a: 1, b: 0 }];
    const pressed = [tap(1, four[0], 2), tap(1, four[0], 3), tap(1, four[0], "good"), tap(1, four[1], 2), tap(2, four[2], 3), tap(2, four[3], 2)];
    const five = night(four, two, pressed);
    expect(five.map(madeBy)).toEqual([4.4, 0.6, 1.9, 0.6]);
    expect(five[0]).toMatchObject({ diff: 4, on: 5, one: 3, mean: 1.9 });
    expect(five.map((r) => r.rating)).toEqual([8.8, 7.6, 8, 7.6]);
    // 셋이 나누면 1.3점이다. 한 경기에 4.7, 0.4, 2.2, 0.4점을 만들었다
    const three = night(four, two, pressed, [], true);
    expect(three.map(madeBy)).toEqual([4.7, 0.4, 2.2, 0.4]);
    expect(three.map((r) => r.rating)).toEqual([8.6, 7.7, 8.1, 7.7]);
  });

  it("번호를 모르는 골은 팀 점수에만 들어간다", () => {
    const more = [...taps, tap(1, { team: 1, no: 0 }, 2), tap(1, { team: 1, no: 0 }, 2)];
    expect(scores(GAMES, more)[0]).toEqual([5, 6]);
    expect(by(night(people, GAMES, more), "p1")).toMatchObject({ points: 2, win: 1, lose: 0 });
  });

  it("되돌린 것은 누르지 않은 것과 같다", () => {
    const wrong = tap(5, rival, "good");
    expect(night(people, GAMES, [...taps, wrong].filter((t) => t !== wrong))).toEqual(night(people, GAMES, taps));
    expect(night(people, GAMES, [...taps, wrong])).not.toEqual(night(people, GAMES, taps));
  });

  it("남은 숫자로 다시 계산해도 같은 평점이 나온다. 차이가 유난히 큰 날에는 평점 1점이 더 커진다", () => {
    const lots = people.flatMap((p, i) => Array.from({ length: (i * 7) % 18 }, (_, k) => tap(GAMES.findIndex((g) => g.a === p.team || g.b === p.team) + 1 + (k % 2) * 2, p, k % 4 ? 3 : "good")));
    for (const list of [night(people, GAMES, taps), night(people, GAMES, lots), night(people, GAMES, [...lots, ...lots, ...lots])]) {
      for (const r of list) expect(r.rating).toBeCloseTo(Math.min(10, Math.max(7, Math.round((8 + Math.round((madeBy(r) - r.mean) * 10) / 10 / r.one) * 10) / 10)), 5);
    }
    expect(night(people, GAMES, taps)[0].one).toBe(3);
    const wild = night(people, GAMES, [...lots, ...lots, ...lots]);
    expect(wild[0].one).toBeGreaterThan(3);
    expect(wild.filter((r) => r.rating === 7 || r.rating === 10).length).toBeLessThan(6);
  });

  it("모두 똑같이 뛰면 모두 8점, 기록이 거의 없는 날에는 크게 벌어지지 않는다", () => {
    expect(night(people, GAMES, []).every((r) => r.rating === 8)).toBe(true);
    const one = night(people, GAMES, [tap(1, ace, 2)]);
    expect(by(one, "p0").rating).toBeLessThan(8.4);
  });

  it("7점 아래도 10점 위도 없고, 평점은 활약한 순서와 같다", () => {
    const many = people.flatMap((p, i) => Array.from({ length: i === 0 ? 90 : i }, (_, k) => tap(GAMES.findIndex((g) => g.a === p.team || g.b === p.team) + 1, p, k % 3 ? 2 : "good")));
    const list = night(people, GAMES, many);
    expect(by(list, "p0").rating).toBe(10);
    expect(by(list, "p17").rating).toBeGreaterThan(by(list, "p2").rating);
    expect(Math.min(...list.map((r) => r.rating))).toBeGreaterThanOrEqual(7);
  });

  it("절반도 못 뛴 사람은 표시해 두고, 다른 사람의 평점을 흔들지 않는다", () => {
    const early = people.map((p, i) => (i === 0 ? { ...p, to: 3 } : p));
    const busy = people.slice(3).flatMap((p, i) => Array.from({ length: 1 + (i % 3) }, () => tap(p.team === 1 ? 2 : 1, p, 2)));
    const list = night(early, GAMES, busy);
    const wild = night(early, GAMES, [...busy, ...Array(6).fill(tap(1, ace, "good"))]);
    expect(list.filter((r) => r.short).map((r) => [r.id, r.played])).toEqual([["p0", 2]]);
    expect(by(wild, "p0").rating).toBeGreaterThan(by(list, "p0").rating);
    expect(wild.slice(1)).toEqual(list.slice(1));
  });

  it("오지 않은 사람은 빠지고, 매니저의 답은 물어본 사람에게만 적힌다", () => {
    const list = night(people.map((p, i) => ({ ...p, ...(i === 17 ? { from: 13 } : {}) })), GAMES, taps, [{ id: "p0", level: 5, ring: true }, { id: "p1", level: 4 }]);
    expect(list).toHaveLength(17);
    expect(by(list, "p0")).toMatchObject({ asked: 5, ring: true });
    expect(by(list, "p1")).toMatchObject({ asked: 4, ring: null });
    expect(by(list, "p2").asked).toBeUndefined();
  });
});

describe("레벨", () => {
  const day = (rating: number, more: Partial<Day> = {}): Day => ({ rating, played: 6, group: 4, ...more });
  const good = day(8.6);
  const bad = day(7.4);
  const calm = day(8);
  const start = [calm, calm, calm];
  const [yes, no, missed] = [true, false, null].map((ring) => day(8, { ring }));
  const last = (days: Day[], own = 4) => walk(days, own).steps.at(-1)!;

  it("세 번 뛰면 나온다", () => {
    expect(walk([], 4).level).toBe(-1);
    expect(walk([good, good], 4).level).toBe(-1);
    expect(walk(start, 4)).toMatchObject({ level: 4, at: 0 });
    expect(last(start)).toMatchObject({ kind: "first", before: -1, lines: null });
  });

  it("첫 레벨은 고른 레벨과 평점 셋에서 나온다. 매니저에게 물었으면 그 답을 따른다", () => {
    const first = (d: Day, own = 4, more: Partial<Day> = {}) => walk([d, d, { ...d, ...more }], own).level;
    expect([first(calm, 0), first(calm, 4), first(calm, 9)]).toEqual([3, 4, 6]);
    expect([first(day(9.5)), first(day(7))]).toEqual([6, 3]);
    // 평점 8.3 셋이면 2부와 1부의 한가운데쯤이다
    const between = day(8.3);
    expect([first(between), first(between, 4, { asked: 5, ring: true }), first(between, 4, { asked: 5, ring: false }), first(between, 4, { asked: 5, ring: null })]).toEqual([4, 5, 4, 4]);
  });

  it("평점은 바로 나오고, 레벨이 정해지는 날의 결과는 하루 뒤에 나온다", () => {
    const sealed = (d: Day): Day => ({ ...d, sealed: true });
    const first = walk([calm, calm, sealed(calm)], 4);
    expect(first).toMatchObject({ level: -1 });
    expect(first.steps[2]).toMatchObject({ kind: "first", wait: true });
    // 첫 레벨이 나오기 전에 한 번 더 뛰어도 멈추지 않는다
    expect(walk([calm, calm, sealed(calm), sealed(good)], 4)).toMatchObject({ level: -1, at: 0 });
    // 보통 날은 기다리지 않는다
    expect(walk([...start, sealed(good)], 4)).toMatchObject({ level: 4, at: 1 });
    // 붙었는지 떨어졌는지는 기다리는 동안 똑같이 보인다
    const ready = [...start, good, good];
    const waiting = [yes, no, missed].map((d) => last([...ready, sealed({ ...d, asked: 5 })]));
    expect(waiting[0]).toMatchObject({ kind: "up", wait: true, level: 4, at: 2, move: 0 });
    expect(waiting[1]).toEqual(waiting[0]);
    expect(waiting[2]).toEqual(waiting[0]);
    expect(last([...start, bad, bad, sealed({ ...no, asked: 4 })])).toMatchObject({ kind: "keep", wait: true, level: 4, at: -2, move: 0 });
  });

  it("조금만 뛴 날은 첫 레벨에 넣지 않는다", () => {
    const left = day(10, { short: true });
    expect(walk([left, left, left], 4).level).toBe(4);
  });

  it("같은 레벨끼리 여섯 경기를 뛰면 8.5부터 한 칸 위, 7.5까지 한 칸 아래, 그 사이는 그대로", () => {
    const next = (rating: number) => walk([...start, day(rating)], 4).at;
    expect([7, 7.5, 7.6, 8, 8.4, 8.5, 10].map(next)).toEqual([-1, -1, 0, 0, 0, 1, 1]);
    expect(walk([...start, { ...good, short: true }], 4).at).toBe(0);
  });

  it("평점만으로는 레벨이 바뀌지 않는다", () => {
    for (const d of [day(10), day(7)]) expect(walk([...start, ...Array(40).fill(d)], 4).level).toBe(4);
  });

  it("두 칸 오르면 다음 픽업이 승급전이다. 동그라미를 받으면 다음 레벨, 아직이면 한 칸 아래, 못 봤으면 다음에 다시", () => {
    const ready = [...start, good, good];
    expect(doorOf(4, walk(ready, 4).at)).toBe("up");
    expect(walk([...ready, yes], 4)).toMatchObject({ level: 5, at: 0 });
    expect(walk([...ready, no], 4)).toMatchObject({ level: 4, at: 1 });
    expect(walk([...ready, missed], 4)).toMatchObject({ level: 4, at: 2 });
    expect(last([...ready, yes])).toMatchObject({ kind: "up", move: 1 });
    // 아직이었어도 잘한 날 한 번이면 다시 승급전이다
    expect(walk([...ready, no, good, yes], 4)).toMatchObject({ level: 5, at: 0 });
  });

  it("승급전 날의 평점은 보지 않는다", () => {
    const ready = [...start, good, good];
    for (const rating of [7, 8, 10]) {
      expect(walk([...ready, day(rating, { ring: true })], 4).level).toBe(5);
      expect(walk([...ready, day(rating, { ring: false })], 4)).toMatchObject({ level: 4, at: 1 });
    }
  });

  it("두 칸 내려가면 다음 픽업에서 지금 레벨을 지킨다. 동그라미를 받으면 가운데로, 아직이면 한 단계 아래로", () => {
    const low = [...start, bad, bad];
    expect(doorOf(4, walk(low, 4).at)).toBe("keep");
    expect(walk([...low, yes], 4)).toMatchObject({ level: 4, at: 0 });
    expect(walk([...low, no], 4)).toMatchObject({ level: 3, at: 0 });
    expect(walk([...low, missed], 4)).toMatchObject({ level: 4, at: -2 });
  });

  it("승급전에서 절반도 못 뛰었으면 못 본 것과 같다", () => {
    expect(walk([...start, good, good, { ...yes, short: true }], 4)).toMatchObject({ level: 4, at: 2 });
    expect(walk([...start, bad, bad, { ...no, short: true }], 4)).toMatchObject({ level: 4, at: -2 });
  });

  it("나중에 앞의 평점을 고쳐도 매니저가 이미 정한 레벨은 그대로다", () => {
    const up = { ...yes, asked: 5 };
    expect(walk([...start, good, good, up], 4)).toMatchObject({ level: 5, at: 0 });
    // 잘한 날 하나가 보통인 날로 고쳐졌다
    expect(walk([...start, good, calm, up], 4)).toMatchObject({ level: 5, at: 0 });
    expect(walk([...start, good, calm, { ...no, asked: 5 }], 4)).toMatchObject({ level: 4, at: 1 });
    expect(walk([...start, bad, calm, { ...no, asked: 4 }], 4)).toMatchObject({ level: 3, at: 0 });
    // 첫 레벨이 나중에 한 단계 올라갔으면 같은 답을 지금 레벨에 대한 답으로 읽는다
    const higher = Array(3).fill(day(8.9));
    expect(walk([...higher, good, good, up], 4)).toMatchObject({ level: 5, at: 0 });
    expect(walk([...Array(3).fill(day(7, { group: 0 })), { ...no, asked: 0 }], 0).level).toBe(0);
  });

  it("운영진이 확인하기 전에는 기다리고, 두기로 하면 아직과 같다", () => {
    const ready = [...start, good, good];
    expect(walk([...ready, { ...yes, hold: null }], 4)).toMatchObject({ level: 4, at: 2 });
    expect(last([...ready, { ...yes, hold: null }]).wait).toBe(true);
    expect(walk([...ready, { ...yes, hold: false }], 4)).toMatchObject({ level: 5, at: 0 });
    expect(walk([...ready, { ...yes, hold: true }], 4)).toMatchObject({ level: 4, at: 1 });
    // 레벨이 바뀌지 않는 답은 확인할 것이 없다
    expect(last([...ready, { ...no, hold: null }]).wait).toBe(false);
  });

  it("맨 위에는 승급전이 없고, 맨 아래에는 지킬 것이 없다", () => {
    const from = (level: number, first: Day, then: Day) => walk([first, first, first, ...Array(9).fill(then)].map((d) => ({ ...d, group: level })), level);
    expect(from(9, day(10, { ring: true }), good)).toMatchObject({ level: 9, at: 2 });
    expect(from(0, day(7, { ring: false }), bad)).toMatchObject({ level: 0, at: -2 });
    expect([doorOf(9, 2), doorOf(9, -2), doorOf(0, -2), doorOf(0, 2), doorOf(-1, 0)]).toEqual([null, "keep", null, "up", null]);
  });

  it("기준은 같이 뛴 사람들의 레벨과 뛴 경기 수에서 나온다", () => {
    const lines = (group: number, played: number, level = 4) => Object.values(linesOf(level, { group, played }));
    expect(lines(4, 6)).toEqual([8, 8.5, 7.5]);
    // 적게 뛴 날은 운이 커서 더 높이 넘어야 한다
    expect([lines(4, 4), lines(4, 3), lines(4, 8)]).toEqual([[8, 8.6, 7.4], [8, 8.7, 7.3], [8, 8.5, 7.5]]);
    // 두 단계 센 사람들과 뛰면 기준이 0.6 낮아진다
    expect([lines(6, 6), lines(2, 6)]).toEqual([[7.4, 7.9, 6.9], [8.6, 9.1, 8.1]]);
    // 10점을 넘는 기준은 없다
    expect(lines(3, 6, 9)).toEqual([9.7, 10, 9.2]);
    const among = (group: number) => walk(Array(3).fill(day(8.2, { group })), 4).level;
    expect(among(2)).toBeLessThan(among(6));
  });

  it("매니저에게는 두 레벨 사이에 걸린 첫 레벨과, 레벨이 정해지는 날에만 묻는다", () => {
    expect([[], [calm], start, [...start, good]].map((d) => askLevel(d, 4, calm))).toEqual([null, null, null, null]);
    const third = (rating: number) => askLevel([day(rating), day(rating)], 4, day(rating));
    // 가운데가 또렷하면 묻지 않고, 한가운데쯤이면 위쪽 레벨을 묻는다
    expect([8, 8.1, 8.3, 8.6, 7.7].map(third)).toEqual([null, null, 5, null, 4]);
    // 세 번째 픽업이 끝나기 전에는 아직 모른다
    expect(askLevel([day(8.3), day(8.3)], 4)).toBeNull();
    expect([askLevel([...start, good, good], 4), askLevel([...start, bad, bad], 4)]).toEqual([5, 4]);
  });
});

it("매니저마다 굿플레이 수, 못 봤다고 한 비율, 동그라미를 준 비율을 센다", () => {
  const ask = (ring: boolean | null) => ({ id: "p1", level: 4, ring });
  const [a, b] = habits([
    { manager: "가", games: 9, good: 45, asks: [ask(true), ask(null)] },
    { manager: "나", games: 10, good: 20, asks: [] },
    { manager: "가", games: 9, good: 27, asks: [ask(false), ask(false)] },
  ]);
  expect(a).toEqual({ manager: "가", good: 4, unsure: 1 / 4, yes: 1 / 3 });
  expect(b).toEqual({ manager: "나", good: 2, unsure: 0, yes: 0 });
});
