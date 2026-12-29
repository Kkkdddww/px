import { expect, it } from "vitest";
import type { PastMatch } from "./match";
import { myRoad, type DayRow } from "./records";
import { dayText, headline, moveText } from "./road";

const row = (rating: number, ring: boolean | null, more: Partial<DayRow> = {}): DayRow => ({ own: 4, points: 10, good: 2, win: 4, lose: 4, played: 8, rating, group: 4, peer: 4, ring, short: false, hold: false, ...more });
const calm = row(6.5, null);
const good = row(7.9, true);
const bad = row(5, false);
const road = (rows: DayRow[]) => myRoad(rows.map((day, i): PastMatch => ({ id: `m${i}`, starts_at: new Date(Date.UTC(2027, 2, i + 1)).toISOString(), place: "예시 체육관", wins: 0, losses: 0, mvp: false, praises: {}, day })), null);
const say = (rows: DayRow[]) => ({ head: headline(road(rows), null), day: dayText(road(rows), rows.length - 1) });
const three = [calm, calm, calm];

it("세 번 뛰기 전에는 남은 횟수와 내가 고른 레벨을 말한다", () => {
  expect(headline(road([]), { level: "starter", division: 3 })).toEqual(["세 번 뛰면 내 레벨이 나와요", "그때까지는 내가 고른 스타터 3부로 뛰어요"]);
  expect(headline(road([calm, calm]), null)).toEqual(["한 번 더 뛰면 내 레벨이 나와요", "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요"]);
  expect(say(three)).toEqual({ head: ["스타터 2부에서 시작해요", "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요"], day: { title: "첫 레벨이 나왔어요", lines: ["내가 고른 레벨, 세 번의 평점,", "매니저 동그라미로 정했어요"] } });
});

it("한 칸씩 움직이고, 세 칸이면 레벨이 바뀐다", () => {
  expect(say([...three, good])).toEqual({ head: ["스타터 1부까지 두 칸", "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요"], day: { title: "잘한 날이라 한 칸 올랐어요", lines: ["평점 7.9, 스타터 2부는 보통 6.5", "매니저 동그라미를 받았어요"] } });
  expect(say([...three, bad, bad]).head).toEqual(["스타터 1부까지 다섯 칸", "한 칸 더 내려가면 스타터 3부예요"]);
  expect(say([...three, good, good, good])).toMatchObject({ head: ["스타터 1부가 됐어요", "다음은 에이스 3부, 세 칸 남았어요"], day: { title: "잘한 날이라 스타터 1부로 올라갔어요" } });
  expect(say([...three, bad, bad, bad])).toMatchObject({ head: ["스타터 3부부터 다시 올라가요", "내려간 건 나에게만 보여요"], day: { title: "아쉬운 날이라 스타터 3부로 내려갔어요", lines: ["평점 5.0, 스타터 2부는 보통 6.5", "매니저 동그라미는 없었어요"] } });
});

it("하나만 좋으면 그대로이고, 까닭을 말한다", () => {
  expect(say([...three, row(5.9, true)]).day).toEqual({ title: "보통인 날이라 그대로예요", lines: ["평점 5.9, 스타터 2부는 보통 6.5", "매니저 동그라미를 받아서 지켰어요"] });
  expect(say([...three, row(7.9, null, { peer: null })]).day.lines[1]).toBe("매니저가 고르지 못한 날이에요");
  expect(say([...three, { ...good, short: true }]).day).toEqual({ title: "조금만 뛴 날이라 그대로예요", lines: ["평점 7.9, 스타터 2부는 보통 6.5", "절반도 못 뛴 날은 레벨에 넣지 않아요"] });
});

it("세 칸을 채웠는데 기다리는 날에는 왜 기다리는지 말한다", () => {
  const near = row(6.6, true); // 보통보다 조금 좋은 날이 이어지면 누적이 모자란다
  expect(say([...three, near, near, near])).toMatchObject({ head: ["스타터 1부까지 한 칸", "최근 다섯 번이 조금 더 쌓이면 올라가요"], day: { title: "잘한 날이에요", lines: ["평점 6.6, 스타터 2부는 보통 6.5", "최근 다섯 번이 조금 더 쌓이면 올라가요"] } });
  const less = row(6.4, false);
  expect(say([...three, less, less, less]).head).toEqual(["스타터 1부까지 다섯 칸", "최근 다섯 번도 함께 봐서 아직 스타터 2부예요"]);
  expect(say([...three, good, good, { ...good, hold: null }])).toMatchObject({ head: ["레벨이 바뀔 차례예요", "운영진이 확인하고 있어요"], day: { title: "잘한 날이에요", lines: ["평점 7.9, 스타터 2부는 보통 6.5", "레벨이 바뀔 차례라 확인하고 있어요"] } });
  expect(say([...three, good, good, { ...good, hold: true }]).head).toEqual(["스타터 1부까지 한 칸", "이번에는 스타터 2부에 머물러요"]);
});

it("가장 높은 레벨과 가장 낮은 레벨에서도 말이 이어진다", () => {
  const top = { own: 9, group: 9, peer: 9 };
  const high = [calm, calm, calm, good, good, good].map((r) => ({ ...r, ...top }));
  expect(say(high)).toMatchObject({ head: ["가장 높은 레벨이에요", "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요"], day: { title: "잘한 날이에요", lines: ["평점 7.9, 엘리트는 보통 6.5", "매니저 동그라미를 받았어요"] } });
  const low = { own: 0, group: 0, peer: 0 };
  expect(say([calm, calm, calm, bad, bad, bad].map((r) => ({ ...r, ...low }))).head).toEqual(["루키 1부까지 다섯 칸", "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요"]);
  expect([2, 3].map((i) => moveText(road([...three, good]), i))).toEqual(["첫 레벨", "한 칸 올라감"]);
});
