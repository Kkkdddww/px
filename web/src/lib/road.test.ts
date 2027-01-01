import { expect, it } from "vitest";
import type { PastMatch } from "./match";
import { myRoad, type DayRow } from "./records";
import { dayText, goesUp, headline, leftText, moveText, newsText, openText } from "./road";

const row = (rating: number, more: Partial<DayRow> = {}): DayRow => ({ own: 4, points: 10, good: 2, win: 3, lose: 3, played: 6, rating, diff: 0, on: 5, one: 3, mean: 2.7, group: 4, asked: null, ring: null, short: false, hold: false, ...more });
const ask = (ring: boolean | null, asked = 5): Partial<DayRow> => ({ asked, ring });
const [calm, good, bad] = [8, 8.6, 7.4].map((r) => row(r));
/** 3월 1일부터 하루에 한 번씩 뛴 사람. tonight이면 마지막 픽업이 방금 끝났다 */
const road = (rows: DayRow[], tonight = false) =>
  myRoad(rows.map((day, i): PastMatch => ({ id: `m${i}`, starts_at: new Date(Date.UTC(2027, 2, i + 1)).toISOString(), place: "예시 체육관", wins: 0, losses: 0, mvp: false, praises: {}, day, can_vote: tonight && i === rows.length - 1 })), null);
const say = (rows: DayRow[], tonight = false) => {
  const r = road(rows, tonight);
  return { head: headline(r, null), day: dayText(r, rows.length - 1), open: openText(r), news: newsText(r, false)?.text ?? null, fresh: newsText(r, true) };
};
const three = [calm, calm, calm];
const WAY = "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요";
const SOON = "결과는 끝나고 하루 뒤에 나와요";
const FIRST = "첫 레벨은 끝나고 하루 뒤에 나와요";
const AGAIN = "잘한 날 한 번이면 다시 승급전이에요";

it("세 번 뛰기 전에는 남은 횟수와 내가 고른 레벨을 말한다", () => {
  expect(headline(road([]), { level: "starter", division: 3 })).toEqual(["세 번 뛰면 내 레벨이 나와요", "그때까지는 내가 고른 스타터 3부로 뛰어요"]);
  expect(headline(road([calm, calm]), null)).toEqual(["한 번 더 뛰면 내 레벨이 나와요", WAY]);
  expect([openText(road([calm])), openText(road([calm, calm]))]).toEqual([["첫 기록이 생겼어요", "두 번 더 뛰면 내 레벨이 나와요"], ["두 번째 기록이에요", "한 번 더 뛰면 내 레벨이 나와요"]]);
  expect([0, 1, 2, 3, 4].map(leftText).slice(2)).toEqual(["한 번 더 뛰면 내 레벨이 나와요", "곧 첫 배너가 걸려요", "곧 첫 배너가 걸려요"]);
  expect(newsText(road([]), true)).toBeNull();
});

it("첫 레벨은 세 번을 뛰고 하루 뒤에 나온다", () => {
  expect(say(three, true)).toMatchObject({ head: ["곧 첫 배너가 걸려요", FIRST], day: { title: "세 번을 다 뛰었어요", lines: [FIRST] }, open: ["세 번을 다 뛰었어요", FIRST], fresh: null });
  expect(say(three)).toMatchObject({ head: ["스타터 2부에서 시작해요", WAY], day: { title: "첫 레벨이 나왔어요", lines: ["내가 고른 레벨과", "세 번의 평점으로 정했어요"] }, open: ["스타터 2부에서 시작해요", "세 번 뛰고 나온 첫 레벨이에요"], news: null, fresh: { text: "첫 배너가 걸렸어요", big: true } });
  // 두 레벨 사이에 걸려서 매니저에게 물었으면 그렇게 말한다
  expect(say([calm, calm, row(8, ask(true, 4))]).day.lines).toEqual(["내가 고른 레벨, 세 번의 평점,", "매니저의 답으로 정했어요"]);
});

it("잘한 날, 보통인 날, 아쉬운 날", () => {
  expect(say([...three, good])).toMatchObject({ head: ["스타터 1부까지 두 칸", WAY], day: { title: "잘한 날이라 한 칸 올랐어요", lines: ["평점 8.6, 잘한 날은 8.5부터"] }, open: ["한 칸 올랐어요", "잘한 날은 8.5부터예요"], fresh: null });
  expect(say([...three, row(8.2)])).toMatchObject({ head: ["스타터 1부까지 세 칸", WAY], day: { title: "보통인 날이라 그대로예요", lines: ["평점 8.2, 잘한 날은 8.5부터"] }, open: ["3월 4일 기록이에요", "잘한 날은 8.5부터예요"] });
  expect(say([...three, bad])).toMatchObject({ head: ["스타터 1부까지 네 칸", WAY], day: { title: "아쉬운 날이라 한 칸 내려갔어요", lines: ["평점 7.4, 보통인 날은 7.6부터"] }, open: ["3월 4일 기록이에요", "한 칸 내려갔어요. 보통인 날은 7.6부터예요"], fresh: null });
  expect(say([...three, { ...good, short: true }])).toMatchObject({ day: { title: "조금만 뛴 날이라 그대로예요", lines: ["평점 8.6, 잘한 날은 8.5부터", "절반도 못 뛴 날은 레벨에 넣지 않아요"] }, open: ["3월 4일 기록이에요", "절반도 못 뛴 날이라 레벨은 그대로예요"] });
  // 레벨이 다른 사람들과 뛴 날은 기준이 움직이고, 그 까닭을 말해 준다
  expect(say([...three, row(8, { group: 6 })])).toMatchObject({ day: { title: "잘한 날이라 한 칸 올랐어요", lines: ["평점 8.0, 잘한 날은 7.9부터", "센 사람들과 뛰어서 기준이 낮았어요"] }, open: ["한 칸 올랐어요", "잘한 날은 7.9부터예요"] });
  expect(say([...three, row(8.5, { group: 2 })]).day).toEqual({ title: "보통인 날이라 그대로예요", lines: ["평점 8.5, 잘한 날은 9.1부터", "레벨이 낮은 사람이 많아서 기준이 높았어요"] });
  // 적게 뛴 날은 조금 더 높이 넘어야 한다
  expect(say([...three, row(8.5, { played: 4 })]).day).toEqual({ title: "보통인 날이라 그대로예요", lines: ["평점 8.5, 잘한 날은 8.6부터"] });
});

it("두 칸 오르면 그날 바로 승급전을 알린다", () => {
  const ready = [...three, good, good];
  expect(goesUp(road(ready).steps.at(-1))).toBe(true);
  expect(say(ready, true)).toMatchObject({
    head: ["다음 픽업은 승급전이에요", "스타터 1부에 도전해요. 평소처럼 뛰면 돼요"],
    day: { title: "잘한 날이라 한 칸 올랐어요", lines: ["평점 8.6, 잘한 날은 8.5부터", "다음 픽업은 승급전이에요"] },
    open: ["다음 픽업은 승급전이에요", "잘한 날은 8.5부터예요"],
    fresh: { text: "다음 픽업은 승급전이에요", big: true },
  });
  expect(say(ready).news).toBe("다음 픽업은 승급전이에요");
});

it("승급전 결과는 하루 뒤에 나온다. 기다리는 동안에는 붙었는지 떨어졌는지 알 수 없다", () => {
  const ready = [...three, good, good];
  const night = [true, false, null].map((ring) => say([...ready, row(9, ask(ring))], true));
  expect(night[0]).toMatchObject({ head: ["승급전을 마쳤어요", SOON], day: { title: "승급전을 뛴 날이에요", lines: ["평점은 보지 않고", "매니저의 답으로 정해요"] }, open: ["승급전을 마쳤어요", SOON], news: "승급전 결과를 기다리고 있어요", fresh: { big: false } });
  expect(night[1]).toEqual(night[0]);
  expect(night[2]).toEqual(night[0]);
  // 하루가 지났는데 운영진이 아직 확인하지 않았다
  expect(say([...ready, row(9, { ...ask(true), hold: null })])).toMatchObject({ head: ["승급전을 마쳤어요", "운영진이 확인하고 있어요"], news: "승급전 결과를 기다리고 있어요" });

  expect(say([...ready, row(7.2, ask(true))])).toMatchObject({
    head: ["스타터 1부가 됐어요", "다음은 에이스 3부, 세 칸 남았어요"], day: { title: "승급전에서 스타터 1부로 올라갔어요", lines: ["매니저 동그라미를 받았어요"] },
    open: ["스타터 1부가 됐어요", "승급전에서 매니저 동그라미를 받았어요"], news: null, fresh: { text: "새 배너가 걸렸어요", big: true },
  });
  expect(say([...ready, row(9, ask(false))])).toMatchObject({
    head: ["이번에는 그대로예요", AGAIN], day: { title: "승급전에서 그대로예요", lines: ["매니저 동그라미는 없었어요", "한 칸 아래에서 다시 올라가요"] },
    open: ["3월 6일 기록이에요", "승급전에서 그대로예요"], news: AGAIN, fresh: { text: AGAIN, big: false },
  });
  expect(say([...ready, row(9, ask(null))])).toMatchObject({ head: ["다음 픽업은 승급전이에요", "이번에는 매니저가 다 보지 못했어요"], day: { title: "승급전은 다음 픽업에 다시 해요", lines: ["매니저가 다 보지 못한 날이에요"] }, open: ["3월 6일 기록이에요", "승급전은 다음 픽업에 다시 해요"], news: "다음 픽업은 승급전이에요" });
  expect(say([...ready, row(9, { ...ask(true), short: true })]).day.lines).toEqual(["절반도 못 뛴 날이에요"]);
  expect(say([...ready, row(9, { ...ask(true), hold: true })])).toMatchObject({ head: ["이번에는 그대로예요", AGAIN], day: { title: "승급전에서 그대로예요", lines: ["운영진이 그대로 두기로 했어요", "한 칸 아래에서 다시 올라가요"] } });
});

it("내려갈 수 있다는 것은 미리 알리지 않는다. 지키면 다음 날 알리고, 내려가면 나에게만 말한다", () => {
  const low = [...three, bad, bad];
  expect(say(low)).toMatchObject({ head: ["스타터 1부까지 다섯 칸", WAY], day: { title: "아쉬운 날이라 한 칸 내려갔어요", lines: ["평점 7.4, 보통인 날은 7.6부터"] }, news: null, fresh: null });
  const night = [true, false].map((ring) => say([...low, row(7, ask(ring, 4))], true));
  expect(night[0]).toMatchObject({ head: ["레벨을 다시 보는 날이었어요", SOON], day: { title: "레벨을 다시 본 날이에요" }, open: ["3월 6일 기록이에요", "레벨은 끝나고 하루 뒤에 나와요"], news: null, fresh: null });
  expect(night[1]).toEqual(night[0]);
  expect(say([...low, row(7, ask(true, 4))])).toMatchObject({ head: ["스타터 2부를 지켰어요", "스타터 1부까지 세 칸 남았어요"], day: { title: "스타터 2부를 지켰어요", lines: ["매니저 동그라미를 받았어요", "가운데에서 다시 시작해요"] }, open: ["스타터 2부를 지켰어요", "매니저 동그라미를 받았어요"], news: null });
  expect(say([...low, row(7, { ...ask(false, 4), hold: true })]).day).toEqual({ title: "스타터 2부를 지켰어요", lines: ["운영진이 그대로 두기로 했어요", "가운데에서 다시 시작해요"] });
  expect(say([...low, row(9, ask(false, 4))])).toMatchObject({ head: ["스타터 3부에서 다시 뛰어요", "내려간 건 나에게만 보여요"], day: { title: "스타터 3부로 내려갔어요", lines: ["매니저 동그라미는 없었어요", "가운데에서 다시 시작해요"] }, open: ["3월 6일 기록이에요", "스타터 3부로 내려갔어요"], news: null, fresh: { text: "내려간 건 나에게만 보여요", big: false } });
});

it("가장 높은 레벨과 가장 낮은 레벨에서도 말이 이어진다", () => {
  const level = (n: number, days: DayRow[]) => days.map((r) => ({ ...r, own: n, group: n }));
  const climb = level(9, [row(10), row(10), row(10), ...Array(4).fill(row(8.6))]);
  expect(road(climb).level).toBe(9);
  expect(say(climb)).toMatchObject({ head: ["가장 높은 레벨이에요", WAY], day: { title: "잘한 날이에요", lines: ["평점 8.6, 잘한 날은 8.5부터", "가장 높은 자리라 그대로예요"] }, open: ["3월 7일 기록이에요", "잘한 날은 8.5부터예요"], news: null });
  const base = level(0, [row(7), row(7), row(7), ...Array(4).fill(row(7))]);
  expect(road(base).level).toBe(0);
  expect(say(base)).toMatchObject({ head: ["루키 1부까지 다섯 칸", WAY], day: { title: "아쉬운 날이에요", lines: ["평점 7.0, 보통인 날은 7.6부터", "가장 낮은 자리라 그대로예요"] }, news: null });
});

it("계단을 하나씩 읽어 준다", () => {
  const all = road([...three, good, good, row(8, ask(true)), bad, calm]);
  expect(all.steps.slice(2).map((_, i) => moveText(all, i + 2))).toEqual(["첫 레벨", "한 칸 올라감", "한 칸 올라감", "승급전, 레벨이 올라감", "한 칸 내려감", "그대로"]);
  const night = road([...three, good, good, row(8, ask(true))], true);
  expect(moveText(night, 5)).toBe("결과를 기다리는 날");
});
