import { describe, expect, it } from "vitest";
import { LEVEL_STEPS } from "./card";
import { madeUp } from "./draw";
import * as m from "./manager";

/** 늘 같은 순서로 나오는 난수 */
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const crowd = (count: number): m.Person[] => Array.from({ length: count }, (_, i) => ({ id: `s${i}`, name: `연습 ${i + 1}`, level: i % 5 ? LEVEL_STEPS[(i * 7) % 10] : null }));
const T0 = Date.UTC(2027, 1, 6, 10);
const start = (count = 18, seed = 7) => m.begin(m.deal(m.checkAll(m.newNight("폰"), crowd(count)), dice(seed)), T0);

describe("출석과 조끼", () => {
  it("온 사람만 섞어서 인원이 비슷한 팀으로 나누고, 팀마다 1번부터 번호를 준다", () => {
    for (const [count, teams] of [[2, 2], [12, 2], [14, 2], [15, 3], [18, 3], [23, 3], [24, 4]]) {
      const n = m.deal(m.checkAll(m.newNight("폰"), crowd(count)), dice(count));
      expect(m.teamsOf(n)).toBe(teams);
      const sizes = Array.from({ length: teams }, (_, t) => m.squad(n, t, 1).map((p) => p.no));
      expect(Math.max(...sizes.map((s) => s.length)) - Math.min(...sizes.map((s) => s.length))).toBeLessThanOrEqual(1);
      sizes.forEach((nos) => expect(nos).toEqual(nos.map((_, i) => i + 1)));
    }
  });

  it("팀마다 실력이 비슷하고, 번호로는 레벨을 알 수 없다", () => {
    const first = Array(10).fill(0);
    for (let seed = 1; seed <= 200; seed++) {
      const n = m.deal(m.checkAll(m.newNight("폰"), crowd(18)), dice(seed * 31));
      const line = n.here.map((p) => p.level).sort((a, b) => b - a);
      // 레벨 순서로 셋씩 묶으면 팀마다 그 묶음에서 한 명씩 있다. 그래서 두 팀의 레벨 합은 묶음 안의 차이보다 더 벌어지지 않는다
      const most = [0, 3, 6, 9, 12, 15].reduce((sum, i) => sum + line[i] - line[i + 2], 0);
      const sums = [0, 1, 2].map((t) => m.squad(n, t, 1).reduce((sum, p) => sum + p.level, 0));
      expect(Math.max(...sums) - Math.min(...sums)).toBeLessThanOrEqual(most);
      n.here.filter((p) => p.no === 1).forEach((p) => first[p.level]++);
    }
    // 몇 번이 잘하는 번호인지는 알 수 없다
    const all = crowd(18).map((p) => m.check(m.newNight("폰"), p).here[0].level);
    const mean = first.reduce((sum, count, level) => sum + count * level, 0) / 600;
    expect(Math.abs(mean - all.reduce((a, b) => a + b, 0) / 18)).toBeLessThan(0.4);
  });

  it("같은 번호는 레벨이 비슷한 사람들이다. 그래서 같은 번호끼리 맡으면 된다", () => {
    for (const [count, three] of [[18, false], [17, false], [16, false], [12, true], [10, true]] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const n = m.deal(m.checkAll(m.newNight("폰", three ? 12 : 18), crowd(count)), dice(seed * 17));
        const line = n.here.map((p) => p.level).sort((a, b) => b - a);
        const groups = Array.from({ length: Math.max(...n.here.map((p) => p.no)) }, (_, i) => n.here.filter((p) => p.no === i + 1).map((p) => p.level));
        // 번호마다의 레벨은 전체를 높은 순서로 세웠을 때 나란히 선 사람들이다
        for (const levels of groups) {
          const [high, low] = [Math.max(...levels), Math.min(...levels)];
          expect(line.filter((x) => x < high && x > low).length).toBeLessThanOrEqual(levels.length - 2 < 0 ? 0 : levels.length - 2);
        }
        // 한 번호가 모자라면 늘 마지막 번호다
        groups.slice(0, -1).forEach((g) => expect(g).toHaveLength(m.teamsOf(n)));
      }
    }
  });

  it("누르면 온 사람이 되고 다시 누르면 빠진다. 레벨을 모르면 스타터 2부로 본다", () => {
    const [a, b] = crowd(2);
    const n = m.check(m.check(m.newNight("폰"), a), b);
    expect(n.here.map((p) => p.level)).toEqual([4, 7]);
    expect(m.check(n, a).here.map((p) => p.id)).toEqual(["s1"]);
  });

  it("조끼를 나눈 뒤 출석을 고치면 새로 온 사람에게만 번호를 준다. 팀 수가 달라지면 다시 나눈다", () => {
    const [last, ...rest] = crowd(18).reverse();
    const n = m.dress(m.checkAll(m.newNight("폰"), rest), dice(6));
    const gone = n.here.find((p) => p.team === 1 && p.no === 2)!;
    const again = m.dress(m.check(m.check({ ...n, stage: "come" }, { ...last }), { id: gone.id, name: "", level: null }), dice(8));
    expect(again.here).toHaveLength(17);
    expect(again.here.filter((p) => p.id !== last.id)).toEqual(n.here.filter((p) => p.id !== gone.id));
    const [new1] = again.here.filter((p) => p.id === last.id);
    expect(m.squad(again, new1.team, 1).map((p) => p.no)).toEqual([1, 2, 3, 4, 5, 6].slice(0, m.squad(again, new1.team, 1).length));
    const twelve = m.dress(m.checkAll(m.newNight("폰"), crowd(12)), dice(6));
    expect(m.teamsOf(twelve)).toBe(2);
    expect(m.teamsOf(m.dress(m.checkAll(twelve, crowd(14)), dice(6)))).toBe(2);
    expect(m.teamsOf(m.dress(m.checkAll(twelve, crowd(15)), dice(6)))).toBe(3);
    expect(m.checkAll(n, crowd(18)).here.filter((p) => p.no)).toHaveLength(17);
  });

  it("두 사람의 조끼를 바꾼다", () => {
    const n = m.deal(m.checkAll(m.newNight("폰"), crowd(18)), dice(3));
    const [a, b] = [n.here[0], n.here[4]];
    const after = m.swap(n, a.id, b.id);
    expect(after.here.find((p) => p.id === a.id)).toMatchObject({ team: b.team, no: b.no, level: a.level });
    expect(after.here.find((p) => p.id === b.id)).toMatchObject({ team: a.team, no: a.no, level: b.level });
    expect(new Set(after.here.map((p) => `${p.team}-${p.no}`)).size).toBe(18);
  });
});

describe("경기", () => {
  it("다음 경기는 순서대로 돌아가고, 두 팀을 바꾸면 그 경기만 바뀐다", () => {
    expect(m.pairs(2)).toEqual([{ a: 0, b: 1 }]);
    for (const teams of [3, 4]) {
      const games = Array.from({ length: 24 }).reduce<{ a: number; b: number }[]>((list) => [...list, m.turn(list, teams)], []);
      for (let t = 0; t < teams; t++) {
        expect(games.filter((g) => g.a === t || g.b === t)).toHaveLength(48 / teams);
        for (let i = 2; i < games.length; i++) expect(games.slice(i - 2, i + 1).every((g) => g.a === t || g.b === t)).toBe(false);
      }
    }
    let n = start();
    expect(n.games).toEqual([{ a: 0, b: 1 }]);
    n = m.startNext(m.choosePair(m.endGame(n, T0), { a: 0, b: 2 }), T0);
    expect(n.games[1]).toEqual({ a: 0, b: 2 });
    expect(m.nextGame(n)).toEqual({ a: 2, b: 0 });
  });

  it("시계는 화면을 닫았다 열어도 맞고, 멈췄다가 이어서 간다", () => {
    let n = start();
    expect(m.leftAt(n.clock, T0 + 90_500)).toBe(510);
    expect(m.leftAt(n.clock, T0 - 900)).toBe(600);
    n = m.toggleClock(n, T0 + 90_500);
    expect(m.leftAt(n.clock, T0 + 500_000)).toBe(510);
    n = m.toggleClock(n, T0 + 500_000);
    expect(m.leftAt(n.clock, T0 + 530_000)).toBe(480);
    expect(m.leftAt(n.clock, T0 + 9_000_000)).toBe(0);
  });

  it("번호를 모르는 골은 쉬는 시간에 하나씩 물어보고, 아무도 모르면 팀 점수에만 남는다", () => {
    let n = start();
    n = m.press(n, { team: 1, no: 0, kind: 3 }, T0 + 470_000);
    n = m.press(n, { team: 1, no: 0, kind: 2 }, T0 + 480_000);
    n = m.press(n, { team: 0, no: 2, kind: "good" }, T0 + 481_000);
    n = m.endGame(n, T0 + 600_000);
    expect(m.scoreOf(n)).toEqual([0, 5]);
    expect(m.unknown(n).map((t) => t.at)).toEqual([130, 120]);
    n = m.answer(n, m.unknown(n)[0].index, 4);
    n = m.answer(n, m.unknown(n)[0].index, null);
    expect(m.unknown(n)).toEqual([]);
    const four = n.here.find((p) => p.team === 1 && p.no === 4)!;
    expect(m.report(n).results.find((r) => r.id === four.id)).toMatchObject({ points: 3, win: 1 });
    expect(m.scoreOf(n)).toEqual([0, 5]);
  });

  it("누른 것은 하나씩 지울 수 있다", () => {
    let n = start();
    for (const no of [1, 2, 3]) n = m.press(n, { team: 0, no, kind: 2 }, T0);
    n = m.drop(n, m.tapsOf(n)[1].index);
    expect(m.tapsOf(n).map((t) => t.no)).toEqual([1, 3]);
  });
});

/** 하룻밤을 끝까지 적는다 */
function evening(count: number, seed: number, games = 9) {
  const r = dice(seed);
  let n = start(count, seed);
  for (let g = 1; g <= games; g++) {
    for (let k = 0; k < 14; k++) {
      const team = r() < 0.5 ? n.games[g - 1].a : n.games[g - 1].b;
      const squad = m.squad(n, team);
      n = m.press(n, { team, no: squad[Math.floor(r() * squad.length)].no, kind: r() < 0.3 ? "good" : r() < 0.8 ? 2 : 3 }, T0);
    }
    n = m.endGame(n, T0);
    if (g < games) n = m.startNext(n, T0);
  }
  return m.wrapUp(n);
}

describe("하룻밤", () => {
  it("열여덟 명이 아홉 경기를 뛰면 모두 여섯 경기를 뛰고 평점을 받는다", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const n = evening(18, seed);
      const out = m.report({ ...n, star: { id: "s3", shape: madeUp(4) } });
      expect(out.results).toHaveLength(18);
      out.results.forEach((r) => {
        expect(r).toMatchObject({ played: 6, short: false, asked: null, ring: null });
        expect(r.win + r.lose).toBeLessThanOrEqual(6);
        expect(r.level).toBe(n.here.find((p) => p.id === r.id)!.level);
      });
      expect(out.games).toHaveLength(9);
      expect(out.star).toBe("s3");
      out.games.forEach((g, i) => {
        const [a, b] = m.scoreOf(n, i + 1);
        expect(g.winner).toBe(a === b ? null : a > b ? g.a : g.b);
      });
      expect(JSON.stringify(n).length).toBeLessThan(40_000);
      expect(m.readNight(JSON.parse(JSON.stringify(n)))).toEqual(n);
    }
  });

  it("늦게 온 사람은 가장 적은 팀에서 다음 경기부터 뛴다", () => {
    let n = start(17, 5);
    for (let g = 1; g < 3; g++) n = m.startNext(m.endGame(n, T0), T0);
    n = m.arrive(m.endGame(n, T0), { id: "늦은", name: "늦은 사람", level: null });
    const late = n.here.find((p) => p.id === "늦은")!;
    expect(late).toMatchObject({ from: 4, no: 6 });
    expect(m.squad(n, late.team, 3)).toHaveLength(5);
    expect(m.squad(n, late.team, 4)).toHaveLength(6);
  });

  it("먼저 간 사람은 그 뒤 경기에서 빠지고, 다시 오면 돌아온다", () => {
    let n = start(18, 9);
    for (let g = 1; g < 5; g++) n = m.startNext(m.endGame(n, T0), T0);
    n = m.endGame(n, T0);
    const { id, team } = n.here[7];
    const left = m.leave(n, id);
    expect(m.squad(left, team, 5)).toHaveLength(6);
    expect(m.squad(left, team, 6)).toHaveLength(5);
    expect(m.squad(m.stay(left, id), team, 6)).toHaveLength(6);
    // 먼저 간 사람의 번호는 다시 쓰지 않는다
    const after = m.arrive(left, { id: "뒤", name: "뒤", level: null }).here.at(-1)!;
    expect(left.here.some((p) => p.team === after.team && p.no === after.no)).toBe(false);
    // 온 줄 알고 넣었는데 한 번도 못 뛰고 간 사람은 기록에 남지 않는다
    const wrong = m.leave(m.arrive(n, { id: "새", name: "새", level: null }), "새");
    expect(wrong.here.map((p) => p.id)).toEqual(n.here.map((p) => p.id));
  });

  it("잘못 시작한 빈 경기는 빼고 끝낸다. 아무것도 적지 않은 날은 평점이 없다", () => {
    const n = evening(18, 3, 6);
    const more = m.wrapUp(m.endGame(m.startNext({ ...n, stage: "break" }, T0), T0));
    expect(more).toMatchObject({ stage: "done", now: 6 });
    expect(m.report(more)).toEqual(m.report(n));
    const none = m.wrapUp(m.endGame(start(), T0));
    expect(m.report(none)).toMatchObject({ games: [{ a: 0, b: 1, winner: null }], results: [] });
    expect(m.report(none).people).toHaveLength(18);
  });

  it("끝낸 뒤에 고치면 다시 보내야 한다", () => {
    const end = m.finished(evening(18, 8));
    expect(end.unsent).toBe(false);
    const again = m.fixed(m.press(m.fix(end, 2), { team: end.games[1].a, no: 1, kind: 3 }, T0));
    expect(again).toMatchObject({ stage: "end", now: 9, unsent: true });
    expect(m.tapsOf(again, 2).at(-1)!.at).toBeNull();
    expect(m.scoreOf(again, 2)[0]).toBe(m.scoreOf(end, 2)[0] + 3);
    expect(m.fixed(m.fix(evening(18, 8), 2))).toMatchObject({ stage: "done", unsent: false });
  });

  it("모르는 모양의 기록지는 열지 않는다", () => {
    for (const bad of [null, undefined, {}, [], "x", { v: 1 }, { ...m.newNight("폰"), taps: null }, { ...m.newNight("폰"), v: 2 }]) expect(m.readNight(bad)).toBeNull();
    expect(m.readNight(m.newNight("폰"))).toMatchObject({ stage: "come", asks: [] });
  });
});

describe("레벨 질문", () => {
  const day = (rating: number) => ({ rating, played: 6, group: 4 });
  const [calm, good, bad] = [day(8), day(8.6), day(7.4)];
  const known = { days: [calm, calm, calm], own: 4 };
  /** 첫 번호는 승급전, 둘째는 지금 레벨을 지키는 날, 셋째는 세 번째 픽업, 넷째는 처음 온 사람 */
  const DAYS: Partial<m.Person>[] = [{ ...known, days: [...known.days, good, good] }, { ...known, days: [...known.days, bad, bad] }, { days: [day(8.3), day(8.3)], own: 4 }, { days: [], own: 4 }];
  const people = crowd(18).map((p, i) => ({ ...p, level: LEVEL_STEPS[i % 10], ...(DAYS[i] ?? known) }));

  it("레벨이 정해지는 날인 사람과, 세 번째 픽업에서 두 레벨 사이에 걸린 사람만 묻는다", () => {
    const n = evening(18, 4);
    // 세 번째로 뛰는 사람은 그날 평점이 나와야 물을지 안다. 경기 중에는 표시하지 않는다
    expect(m.watched(n, people).sort()).toEqual(["s0", "s1"]);
    const asks = m.asksOf(n, people);
    expect(asks.map((a) => a.id).sort()).toEqual(["s0", "s1", "s2"]);
    expect(asks.find((a) => a.id === "s0")).toEqual({ id: "s0", level: 5 });
    expect(asks.find((a) => a.id === "s1")).toEqual({ id: "s1", level: 4 });
    // 2부와 1부의 한가운데라서 위쪽인 1부를 묻는다
    expect(asks.find((a) => a.id === "s2")).toEqual({ id: "s2", level: 5 });
  });

  it("답한 것은 고칠 수 있고, 그날 기록에 함께 남는다", () => {
    let n = evening(18, 4);
    const at = (id: string) => m.asksOf(n, people).find((a) => a.id === id)!;
    n = m.reply(n, at("s0"), true);
    n = m.reply(n, at("s1"), false);
    n = m.reply(n, at("s2"), null);
    n = m.reply(n, at("s1"), true);
    expect(n.asks).toHaveLength(3);
    const of = (id: string) => m.report(n).results.find((r) => r.id === id);
    expect([of("s0"), of("s1"), of("s2"), of("s3")]).toMatchObject([{ asked: 5, ring: true }, { asked: 4, ring: true }, { ring: null }, { asked: null, ring: null }]);
    expect(at("s0").ring).toBe(true);
  });

  it("절반도 못 뛴 사람과 아무것도 적지 않은 날은 묻지 않는다", () => {
    let n = evening(18, 4);
    n = { ...n, here: n.here.map((p) => (p.id === "s0" ? { ...p, to: 2 } : p)) };
    expect(m.asksOf(n, people).map((a) => a.id)).not.toContain("s0");
    expect(m.asksOf(m.wrapUp(m.endGame(start(), T0)), people)).toEqual([]);
    // 기록이 오지 않는 예전 서버에서도 멈추지 않는다
    expect([m.asksOf(n, crowd(18)), m.watched(n, crowd(18))]).toEqual([[], []]);
  });

  it("같은 레벨에서 뛰는 사람을 알려 준다. 아직 레벨이 없는 사람은 빼고", () => {
    const n = { ...evening(18, 4), here: evening(18, 4).here.map((p) => ({ ...p, level: 5 })) };
    const same = m.sameLevel(n, { id: "s0", level: 5 }, people).map((p) => p.id);
    expect(same).toHaveLength(15);
    for (const id of ["s0", "s2", "s3"]) expect(same).not.toContain(id);
  });
});

describe("3대3", () => {
  const three = (count: number, seed = 3) => m.begin(m.deal(m.checkAll(m.newNight("폰", 12), crowd(count)), dice(seed)), T0);
  const play = (count: number, seed: number) => {
    let n = three(count, seed);
    const r = dice(seed + 100);
    while (true) {
      const g = n.games[n.now - 1];
      for (let k = 0; k < 8; k++) {
        const team = r() < 0.5 ? g.a : g.b;
        const squad = m.squad(n, team);
        n = m.press(n, { team, no: squad[Math.floor(r() * squad.length)].no, kind: r() < 0.7 ? 2 : r() < 0.5 ? 3 : "good" }, T0);
      }
      n = m.endGame(n, T0);
      if (n.games.length === (m.teamsOf(n) === 4 ? 12 : 9)) return m.wrapUp(n);
      n = m.startNext(n, T0);
    }
  };

  it("12명까지 모으는 픽업만 3대3이고, 한 경기에 7분이다", () => {
    expect(m.newNight("폰", 12)).toMatchObject({ three: true, clock: { left: 420 } });
    for (const n of [m.newNight("폰", 18), m.newNight("폰")]) {
      expect(n).toMatchObject({ clock: { left: 600 } });
      expect(n.three).toBeUndefined();
    }
    expect(three(12).clock.left).toBe(420);
  });

  it("열두 명은 네 팀이고, 열두 경기면 모두 여섯 경기를 뛰고 평점을 받는다", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const n = play(12, seed);
      expect(n.games).toHaveLength(12);
      expect([0, 1, 2, 3].map((t) => m.squad(n, t, 1).length)).toEqual([3, 3, 3, 3]);
      const out = m.report(n);
      expect(out.results).toHaveLength(12);
      out.results.forEach((r) => expect(r).toMatchObject({ played: 6, short: false }));
    }
  });

  it("네 팀은 똑같이 두 번씩 만나고, 한 번만 이어서 뛰고, 두 경기보다 오래 쉬지 않는다", () => {
    const { games } = play(12, 1);
    const met = games.map((g) => [g.a, g.b].sort().join()).sort();
    expect(new Set(met).size).toBe(6);
    expect(met.filter((x) => x === "0,1")).toHaveLength(2);
    for (let t = 0; t < 4; t++) {
      const at = games.flatMap((g, i) => (g.a === t || g.b === t ? [i] : []));
      const gaps = at.slice(1).map((x, i) => x - at[i]);
      expect(gaps.filter((x) => x === 1)).toHaveLength(1);
      expect(Math.max(at[0], 11 - at[5], ...gaps.map((x) => x - 1))).toBeLessThanOrEqual(2);
    }
  });

  it("아홉 명에서 열한 명이 오면 세 팀이 아홉 경기를 한다. 늦게 온 사람은 가장 적은 팀에 들어간다", () => {
    for (const count of [9, 10, 11]) {
      const n = play(count, count);
      expect(m.teamsOf(n)).toBe(3);
      expect(n.games).toHaveLength(9);
      expect(m.report(n).results.every((r) => r.played === 6)).toBe(true);
    }
    const late = m.arrive(m.endGame(three(11), T0), { id: "늦은", name: "늦은", level: null });
    expect(m.teamsOf(late)).toBe(3);
    expect([0, 1, 2].map((t) => m.squad(late, t, 2).length)).toEqual([4, 4, 4]);
  });
});
