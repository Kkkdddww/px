import { expect, it } from "vitest";
import { dateText, firstDay, timeText, type MatchSlot } from "./match";

const slot = (weekday: number, waiting = 0, date?: string): MatchSlot => ({
  id: `d${weekday}`, weekday, starts: "21:00", ends: "23:00", area: "서울", capacity: 15, waiting, joined: false, cards: [],
  open: date ? { date, venue: "코트", fee: 10000, url: "https://example.com" } : null,
});

it("시간과 날짜를 우리말로 적는다", () => {
  expect([timeText("21:00"), timeText("10:30"), timeText("12:00"), timeText("00:00")]).toEqual(["저녁 9시", "오전 10시 30분", "오후 12시", "오전 12시"]);
  expect(dateText("2027-02-03")).toBe("2월 3일");
});

it("열린 매치, 많이 모인 요일, 오늘 순서로 먼저 보여 준다", () => {
  expect(firstDay([slot(1), slot(3, 9), slot(6, 2, "2027-02-06")], 1)).toBe(6);
  expect(firstDay([slot(1, 2), slot(3, 9), slot(6, 9)], 1)).toBe(3);
  expect(firstDay([slot(1), slot(3)], 3)).toBe(3);
  expect(firstDay([slot(1), slot(3)], 5)).toBe(1);
  expect(firstDay([], 5)).toBe(5);
});
