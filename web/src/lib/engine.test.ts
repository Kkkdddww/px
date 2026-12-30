import { describe, expect, it } from "vitest";
import { LEVEL_STEPS } from "./card";
import { duos, habits, night, onePick, RULE, scores, usual, walk, type Day, type Game, type Player, type Tap } from "./engine";
import { turn } from "./manager";

/** 여섯 명씩 세 팀, 열두 경기. 매니저 화면이 다음 경기를 정하는 순서 그대로다 */
const GAMES = Array.from({ length: 12 }).reduce<Game[]>((list) => [...list, turn(list, 3)], []);
const everyone = (level: (i: number) => number = () => 4): Player[] => Array.from({ length: 18 }, (_, i) => ({ id: `p${i}`, team: i % 3, no: Math.floor(i / 3) + 1, level: level(i) }));
const tap = (game: number, p: { team: number; no: number }, kind: Tap["kind"]): Tap => ({ game, team: p.team, no: p.no, kind });
const by = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!;
/** 늘 같은 순서로 나오는 난수 */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

it("레벨은 카드의 열 단계와 같다", () => {
  expect(RULE.top).toBe(LEVEL_STEPS.length - 1);
});

describe("하룻밤의 기록", () => {
  const people = everyone();
  const [ace, rival] = people;
  const taps = [tap(1, ace, 2), tap(1, ace, 3), tap(1, ace, "good"), tap(1, rival, 2), tap(3, ace, 2)];

  it("골은 점수로, 굿플레이는 횟수로 세고 이긴 경기를 더한다", () => {
    expect(scores(GAMES, taps)[0]).toEqual([5, 2]);
    expect(by(night(people, GAMES, taps), "p0")).toMatchObject({ points: 7, good: 1, win: 2, lose: 0, played: 8 });
    expect(by(night(people, GAMES, taps), "p1")).toMatchObject({ points: 2, good: 0, win: 0, lose: 1, played: 8 });
  });

  it("평점은 (득점 + 굿플레이 × 2 + 이긴 경기) ÷ 경기 수를 그날 온 사람끼리 견준 값이다", () => {
    // 둘씩 두 번: 5 대 2, 3 대 2. 활약은 (5+2+2)/2, 2/2, (3+2)/2, 2/2
    const four = [0, 1, 0, 1].map((team, i) => ({ id: `p${i}`, team, no: i < 2 ? 1 : 2, level: 4 }));
    const two = [{ a: 0, b: 1 }, { a: 1, b: 0 }];
    const pressed = [tap(1, four[0], 2), tap(1, four[0], 3), tap(1, four[0], "good"), tap(1, four[1], 2), tap(2, four[2], 3), tap(2, four[3], 2)];
    expect(night(four, two, pressed).map((r) => r.rating)).toEqual([8.4, 5.9, 6.7, 5.9]);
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

  it("모두 똑같이 뛰면 모두 6.5, 기록이 거의 없는 날에는 크게 벌어지지 않는다", () => {
    expect(night(people, GAMES, []).every((r) => r.rating === 6.5)).toBe(true);
    const one = night(people, GAMES, [tap(1, ace, 2)]);
    expect(by(one, "p0").rating).toBeLessThan(7);
  });

  it("혼자 아주 잘해도 10점을 넘지 않고, 평점은 활약한 순서와 같다", () => {
    const many = people.flatMap((p, i) => Array.from({ length: i === 0 ? 90 : i }, (_, k) => tap(GAMES.findIndex((g) => g.a === p.team || g.b === p.team) + 1, p, k % 3 ? 2 : "good")));
    const list = night(people, GAMES, many);
    expect(by(list, "p0").rating).toBe(10);
    expect(by(list, "p17").rating).toBeGreaterThan(by(list, "p2").rating);
    expect(Math.min(...list.map((r) => r.rating))).toBeGreaterThan(5);
  });

  it("절반도 못 뛴 사람은 표시해 두고, 다른 사람의 평점을 흔들지 않는다", () => {
    const early = people.map((p, i) => (i === 0 ? { ...p, to: 3 } : p));
    const busy = people.slice(3).flatMap((p, i) => Array.from({ length: i + 1 }, () => tap(p.team === 1 ? 2 : 1, p, 2)));
    const list = night(early, GAMES, busy);
    const wild = night(early, GAMES, [...busy, ...Array(6).fill(tap(1, ace, 3))]);
    expect(list.filter((r) => r.short).map((r) => [r.id, r.played])).toEqual([["p0", 2]]);
    expect(by(wild, "p0").rating).toBeGreaterThan(by(list, "p0").rating);
    expect(wild.slice(1)).toEqual(list.slice(1));
  });

  it("오지 않은 사람은 빠지고, 견준 결과가 두 사람에게 나뉘어 적힌다", () => {
    const list = night(people.map((p, i) => ({ ...p, level: i % 5, ...(i === 17 ? { from: 13 } : {}) })), GAMES, taps, [
      { game: 3, two: ["p0", "p2"], ring: "p2" },
      { game: 4, two: ["p1", "p3"], ring: null },
    ]);
    expect(list).toHaveLength(17);
    expect(by(list, "p0")).toMatchObject({ ring: false, peer: 2 });
    expect(by(list, "p2")).toMatchObject({ ring: true, peer: 0 });
    expect(by(list, "p1")).toMatchObject({ ring: null, peer: 3 });
    expect(by(list, "p4").ring).toBeUndefined();
  });
});

describe("레벨", () => {
  const day = (rating: number, ring?: boolean | null, more: Partial<Day> = {}): Day => ({ rating, ring, group: 4, peer: ring === undefined ? undefined : 4, ...more });
  const good = day(7.8, true);
  const bad = day(5.8, false);
  const calm = day(6.5, null);
  const start = [calm, calm, calm];

  it("세 번 뛰면 나온다", () => {
    expect(walk([], 4).level).toBe(-1);
    expect(walk([good, good], 4).level).toBe(-1);
    expect(walk(start, 4)).toMatchObject({ level: 4, at: 0 });
    expect(walk([good, good, good], 4).level).toBeGreaterThan(4);
  });

  it("첫 레벨에는 고른 레벨, 평점, 매니저 동그라미가 모두 들어간다", () => {
    const first = (d: Day, own = 4) => walk([d, d, d], own).level;
    expect([first(day(6.5, true)), first(day(6.5, null)), first(day(6.5, false))]).toEqual([5, 4, 3]);
    expect([first(day(8, null)), first(day(5.6, null))]).toEqual([5, 3]);
    expect([first(calm, 8), first(calm, 0)]).toEqual([5, 3]);
  });

  it("첫 레벨은 없는 기록을 빼고 센다", () => {
    expect(walk([day(6.5), day(6.5), day(6.5)], 4).level).toBe(4);
    expect(walk([day(9.9, undefined, { short: true }), day(9.9, undefined, { short: true }), day(9.9, undefined, { short: true })], 2).level).toBe(2);
  });

  it("둘 다 좋으면 한 칸 위, 하나만 좋으면 그대로, 둘 다 아니면 한 칸 아래", () => {
    const next = (d: Day) => walk([...start, d], 4).at;
    expect([next(good), next(day(7.8, false)), next(day(5.8, true)), next(bad)]).toEqual([1, 0, 0, -1]);
  });

  it("평점이 보통과 같거나, 모르겠다고 했거나, 견주지 않았거나, 조금만 뛴 날은 그대로다", () => {
    for (const d of [day(usual(4, 4), true), day(7.8, null), day(5.8, null), day(7.8), day(5.8), { ...good, short: true }, { ...bad, short: true }]) expect(walk([...start, d], 4).at).toBe(0);
  });

  it("평점만으로도, 매니저만으로도 레벨은 바뀌지 않는다", () => {
    for (const d of [day(9.9, false), day(9.9), day(5.2, true), day(5.2), day(6.5, true), day(6.5, false)]) expect(walk([...start, ...Array(40).fill(d)], 4)).toMatchObject({ level: 4, at: 0 });
  });

  it("세 칸이면 바뀌고 가운데에서 다시 시작한다. 빨라도 여섯 번째부터다", () => {
    expect(walk([...start, good, good], 4)).toMatchObject({ level: 4, at: 2 });
    expect(walk([...start, good, good, good], 4)).toMatchObject({ level: 5, at: 0 });
    expect(walk([...start, bad, bad, bad], 4)).toMatchObject({ level: 3, at: 0 });
  });

  it("세 칸을 채워도 최근 다섯 번이 아직이면 앞 칸에서 기다렸다가, 채워지면 바뀐다", () => {
    const slump = day(5.4, true); // 동그라미를 받아서 칸은 지켰지만 평점은 낮은 날
    const just = day(6.7, true);
    const road = walk([...start, slump, slump, just, just, just], 4);
    expect(road).toMatchObject({ level: 4, at: 2 });
    expect(road.steps.at(-1)).toMatchObject({ move: 1, wait: "total" });
    const later = walk([...start, slump, slump, just, just, just, good, good], 4);
    expect(later.steps.map((s) => s.level).slice(-2)).toEqual([4, 5]);
    expect(later.steps.at(-1)!.wait).toBe(false);
  });

  it("다섯 번을 제대로 뛰기 전에는 바뀌지 않는다", () => {
    const left = { ...calm, short: true };
    expect(walk([left, left, left, good, good, good], 4)).toMatchObject({ level: 4, at: 2 });
    expect(walk([left, left, left, good, good, good, good, good], 4).level).toBe(5);
  });

  it("운영진이 두기로 한 날에는 바뀌지 않고, 다음 잘한 날에 바뀐다", () => {
    const held = [...start, good, good, { ...good, hold: true }];
    expect(walk(held, 4)).toMatchObject({ level: 4, at: 2 });
    expect(walk(held, 4).steps.at(-1)!.wait).toBe("hold");
    expect(walk([...held, good], 4)).toMatchObject({ level: 5, at: 0 });
  });

  it("맨 위와 맨 아래를 넘지 않는다", () => {
    const top = { group: 9, peer: 9 };
    const up = walk([...Array(3).fill(day(6.5, null, top)), ...Array(20).fill(day(9, true, top))], 9);
    expect(up).toMatchObject({ level: 9, at: 2 });
    expect(up.steps.some((s) => s.wait)).toBe(false);
    const low = { group: 0, peer: 0 };
    expect(walk([...Array(3).fill(day(6.5, null, low)), ...Array(20).fill(day(5.4, false, low))], 0)).toMatchObject({ level: 0, at: -2 });
  });

  it("처음 하는 사람들 사이에서 받은 평점은 센 사람들 사이에서 받은 것보다 낮게 친다", () => {
    expect(usual(4, 2)).toBeGreaterThan(usual(4, 4));
    expect(usual(4, 6)).toBeLessThan(usual(4, 4));
    const among = (group: number) => walk(Array(3).fill(day(7.5, undefined, { group })), 4).level;
    expect(among(2)).toBeLessThan(among(6));
  });
});

describe("견줄 두 사람", () => {
  const level = (r: () => number) => () => Math.max(0, Math.min(9, Math.round(4.2 + (r() + r() + r() - 1.5) * 3.6)));

  it("열여덟 명이 3~11번째 경기 뒤에 딱 한 번씩, 방금 뛴 사람끼리 나온다", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const r = dice(seed);
      const people = everyone(level(r));
      const list = duos(people, GAMES, r);
      expect(list.map((p) => p.game)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11]);
      expect(new Set(list.flatMap((p) => p.two)).size).toBe(18);
      for (const { game, two } of list) {
        const { a, b } = GAMES[game - 1];
        const [x, y] = two.map((id) => by(people, id));
        expect([a, b]).toContain(x.team);
        expect([a, b]).toContain(y.team);
        // 놓는 순서는 팀과 번호로만 정한다. 레벨이 낮은 쪽이 늘 앞에 나오면 매니저가 알아차린다
        expect(x.team === y.team ? x.no < y.no : x.team === a).toBe(true);
      }
    }
  });

  it("2시간에 아홉 경기면 첫 경기부터 마지막 경기까지 하나씩이라 열여덟 명이 모두 나온다. 사람이 적으면 가운데 경기부터 쓴다", () => {
    const nine = GAMES.slice(0, 9);
    for (let seed = 1; seed <= 200; seed++) {
      const r = dice(seed);
      const list = duos(everyone(level(r)), nine, r);
      expect(list.map((p) => p.game)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      expect(new Set(list.flatMap((p) => p.two)).size).toBe(18);
    }
    expect(duos(everyone().slice(0, 16), nine, dice(3)).map((p) => p.game)).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
    expect(duos(everyone().slice(0, 15), nine, dice(3)).map((p) => p.game)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    // 여섯 경기를 마치고 다시 고르면 남은 세 경기만 쓴다
    expect(duos(everyone().slice(0, 6).map((p) => ({ ...p, from: 7 })), nine, dice(3)).map((p) => p.game)).toEqual([7, 8, 9]);
  });

  it("레벨이 비슷한 둘을 고른다", () => {
    const people = everyone((i) => Math.floor(i / 2));
    const gaps = duos(people, GAMES, dice(7)).map(({ two: [a, b] }) => Math.abs(by(people, a).level - by(people, b).level));
    expect(Math.max(...gaps)).toBeLessThanOrEqual(2);
    expect(gaps.filter((g) => g <= 1).length).toBeGreaterThanOrEqual(7);
  });

  it("홀수거나 사람이 적으면 되는 만큼만 고르고, 먼저 간 사람은 간 뒤에 나오지 않는다", () => {
    expect(duos(everyone().slice(0, 15), GAMES, dice(3))).toHaveLength(7);
    expect(duos([], GAMES)).toEqual([]);
    const people = everyone().map((p, i) => (i === 0 ? { ...p, to: 4 } : p));
    for (let seed = 1; seed <= 20; seed++) for (const { game, two } of duos(people, GAMES, dice(seed))) if (two.includes("p0")) expect(game).toBeLessThanOrEqual(4);
  });
});

describe("원픽", () => {
  it("원 셋부터이고, 매니저의 원은 둘로 치지만 혼자서는 정할 수 없다", () => {
    expect(onePick([], "a")).toEqual([]);
    expect(onePick(["a", "a"])).toEqual([]);
    expect(onePick(["a"], "a")).toEqual(["a"]);
    expect(onePick(["b", "b", "b", "b"], "a")).toEqual(["b"]);
  });
  it("가장 많은 사람이 여럿이면 모두 원픽이다", () => {
    expect(onePick(["a", "a", "a", "b", "b", "b", "c"]).sort()).toEqual(["a", "b"]);
  });
});

it("매니저마다 굿플레이 수, 모르겠다고 한 비율, 잇따라 준 동그라미를 센다", () => {
  const look = (two: [string, string], ring: string | null) => ({ game: 3, two, ring });
  const [a, b] = habits([
    { manager: "가", games: 12, good: 60, looks: [look(["p1", "p2"], "p1"), look(["p3", "p4"], null)] },
    { manager: "나", games: 10, good: 20, looks: [look(["p1", "p2"], "p2"), look(["p2", "p3"], "p3"), look(["p2", "p4"], "p2")] },
    { manager: "가", games: 12, good: 36, looks: [look(["p5", "p1"], "p1"), look(["p2", "p3"], "p3")] },
    { manager: "가", games: 12, good: 48, looks: [look(["p1", "p3"], "p1"), look(["p2", "p4"], "p4")] },
  ]);
  expect(a).toEqual({ manager: "가", good: 4, unsure: 1 / 6, streak: { id: "p1", count: 3 } });
  expect(b).toEqual({ manager: "나", good: 2, unsure: 0, streak: { id: "p2", count: 1 } });
});
