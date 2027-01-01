import { expect, it } from "vitest";
import type { PastMatch } from "./match";
import { average, bannerLength, one, pointsPer, seenAs, totals, trendText, waitingText, winText } from "./my";
import type { DayRow } from "./records";

const day = (points: number) => ({ points }) as DayRow;
const past = (more: Partial<PastMatch> = {}): PastMatch => ({ id: "m", starts_at: "2027-03-06T10:00:00Z", place: "예시 체육관", wins: 0, losses: 0, mvp: false, praises: {}, ...more });

it("쌓인 수와 한 번에 넣은 점수를 센다. 기록이 없는 픽업은 평균에서 뺀다", () => {
  const list = [past({ day: day(9), praises: { pass: 2, manner: 1 } }), past({ day: day(16), mvp: true }), past({ praises: { pass: 1 } })];
  expect(totals(list)).toEqual([3, 25, 4, 1]);
  expect(pointsPer(list)).toBe("12.5");
  expect([totals([]), pointsPer([]), pointsPer([past()])]).toEqual([[0, 0, 0, 0], "", ""]);
});

it("떨어졌다는 말은 하지 않는다", () => {
  expect([[], [7], [6.1, 7.4], [7, 7, 6, 6], [6, 6, 7, 7], [8, 8.1, 8.1]].map(trendText)).toEqual(["", "", "요즘 오르는 중이에요", "꾸준히 뛰고 있어요", "요즘 오르는 중이에요", "꾸준히 뛰고 있어요"]);
  expect(one(average([6.1, 6.8, 7.4]))).toBe("6.8");
});

it("많이 받은 한마디가 나를 부르는 말이 된다", () => {
  expect(seenAs([past({ praises: { defense: 2, mood: 1 } }), past({ praises: { pass: 3, defense: 0 } })])).toEqual({ who: "패스가 좋은 사람", list: "패스 3, 수비 2, 분위기 1" });
  expect([seenAs([]), seenAs([past({ praises: { pass: 0 } })])]).toEqual([null, null]);
});

it("첫 픽업까지 남은 날은 한국 날짜로 센다. 기록 없이 뛴 적이 있으면 첫 픽업이라고 하지 않는다", () => {
  const now = Date.parse("2027-03-03T20:00:00+09:00");
  const days = ["2027-03-06T19:00:00+09:00", "2027-03-04T00:30:00+09:00", "2027-03-03T23:00:00+09:00", undefined];
  expect(days.map((at) => waitingText(at, now, false))).toEqual(["첫 픽업까지 3일", "내일이 첫 픽업이에요", "오늘이 첫 픽업이에요", "첫 픽업을 기다려요"]);
  expect(days.map((at) => waitingText(at, now, true))).toEqual(["다음 픽업까지 3일", "내일 픽업이 있어요", "오늘 픽업이 있어요", "다음 픽업을 기다려요"]);
});

it("비긴 경기가 있을 때만 무승부를 적고, 가장 낮은 평점도 배너는 보인다", () => {
  expect([winText({ win: 6, lose: 2, played: 8 }), winText({ win: 5, lose: 2, played: 8 })]).toEqual(["6승 2패", "5승 1무 2패"]);
  expect([7, 8, 8.5, 10].map(bannerLength)).toEqual([48, 88, 108, 168]);
});
