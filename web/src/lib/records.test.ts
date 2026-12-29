import { expect, it } from "vitest";
import type { PastMatch } from "./match";
import { myRoad, pickOf, reviewLevels, type DayRow, type PersonDays } from "./records";

const row = (rating: number, ring: boolean | null, more: Partial<DayRow> = {}): DayRow => ({ own: 4, points: 10, good: 2, win: 4, lose: 4, played: 8, rating, group: 4, peer: 4, ring, short: false, hold: null, ...more });
const calm = row(6.5, null);
const good = row(7.9, true);
const past = (rows: (DayRow | null)[]): PastMatch[] =>
  rows.map((day, i) => ({ id: `m${i}`, starts_at: `2027-03-${String(i + 1).padStart(2, "0")}T10:00:00Z`, place: "예시 체육관", wins: 4, losses: 4, mvp: false, praises: {}, day })).reverse();
const person = (rows: DayRow[], at = rows.length - 1, level: PersonDays["level"] = null): PersonDays => ({ id: `s${at}`, name: "예시", level, days: rows.map((r, i) => ({ ...r, id: `s${i}` })) });

it("오래된 날부터 걷고, 기록이 없는 픽업은 뺀다", () => {
  const road = myRoad(past([calm, null, calm, calm]), null);
  expect(road.days.map((d) => d.id)).toEqual(["m0", "m2", "m3"]);
  expect(road.level).toBe(4);
  expect(myRoad([], { level: "ace", division: 3 })).toMatchObject({ days: [], own: 6, level: -1 });
});

it("첫 레벨에는 세 번째 픽업 때 골라 둔 레벨을 쓴다", () => {
  expect(myRoad(past([calm, row(6.5, null, { own: 2 })]), null).own).toBe(2);
  expect(myRoad(past([calm, calm, row(6.5, null, { own: 6 }), row(6.5, null, { own: 5 })]), null).own).toBe(6);
});

it("운영진이 확인하기 전에는 레벨이 바뀌지 않는다", () => {
  const six = [calm, calm, calm, good, good, good];
  expect(myRoad(past(six), null)).toMatchObject({ level: 4, at: 2 });
  expect(myRoad(past(six), null).steps.at(-1)!.wait).toBe("hold");
  expect(myRoad(past([...six.slice(0, 5), { ...good, hold: false }]), null)).toMatchObject({ level: 5, at: 0 });
  expect(myRoad(past([...six.slice(0, 5), { ...good, hold: true }]), null)).toMatchObject({ level: 4, at: 2 });
});

it("운영자에게는 바뀔 차례인 사람과 새로 저장할 레벨을 알려 준다", () => {
  const six = [calm, calm, calm, good, good, good];
  const base = { level: "starter", division: 2 } as const;
  expect(reviewLevels([person(six, 5, base)])[0]).toMatchObject({ turn: { from: 4, to: 5 }, hold: null, first: null, level: 4, save: null });
  // 확인하면 새 레벨을 저장하고, 그대로 두면 저장할 것이 없다
  expect(reviewLevels([person([...six.slice(0, 5), { ...good, hold: false }], 5, base)])[0]).toMatchObject({ turn: { from: 4, to: 5 }, level: 5, save: { level: "starter", division: 1 } });
  expect(reviewLevels([person([...six.slice(0, 5), { ...good, hold: true }], 5, base)])[0]).toMatchObject({ turn: { from: 4, to: 5 }, level: 4, save: null });
  // 첫 레벨은 묻지 않고 저장한다
  expect(reviewLevels([person([calm, calm, calm])])[0]).toMatchObject({ turn: null, first: 4, level: 4, save: base });
  expect(reviewLevels([person([calm, calm])])[0]).toMatchObject({ turn: null, first: null, level: -1, save: null });
  // 지난 픽업을 다시 열면 그날의 일만 묻는다
  expect(reviewLevels([person([...six.slice(0, 5), { ...good, hold: false }, calm], 6, base)])[0]).toMatchObject({ turn: null, level: 5 });
});

it("원픽 그림은 번호와 받은 원이 있을 때만 만든다. 이상한 원은 손으로 그린 원으로 바꾼다", () => {
  const [m] = past([good]);
  const shape = Array.from({ length: 8 }, (_, i) => [Math.cos(i), Math.sin(i)]);
  expect(pickOf(m)).toBeNull();
  expect(pickOf({ ...m, mvp: true, team: 1, no: null, circles: [{ team: 0, shape }] })).toBeNull();
  const pick = pickOf({ ...m, mvp: true, team: 1, no: 4, circles: [{ team: 0, shape }, { team: 2, shape: [["1", 2]] }, { team: null, shape: null }] });
  expect(pick).toMatchObject({ team: 1, no: 4, circles: [{ team: 0, shape }, { team: 2, shape: null }, { team: null, shape: null }] });
});
