import { expect, it } from "vitest";
import { dayColor, holidayOf } from "./holidays";

const YEAR = 2027;
const days = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(YEAR, 0, i + 1)).toISOString().slice(0, 10));

it("일요일과 공휴일은 빨강, 토요일은 파랑이다", () => {
  expect(["2027-02-19", "2027-02-20", "2027-02-21", "2027-03-01"].map(dayColor)).toEqual([null, "blue", "red", "red"]);
  // 토요일이 공휴일이면 빨강
  expect([dayColor("2027-05-01"), holidayOf("2027-05-01")]).toEqual(["red", "노동절"]);
  // 현충일은 대체공휴일이 없다
  expect([dayColor("2027-06-07"), holidayOf("2027-06-07")]).toEqual([null, null]);
});

it("발표된 2027년 공휴일 72일, 토요일까지 119일과 맞는다", () => {
  expect(days.filter((d) => dayColor(d) === "red")).toHaveLength(72);
  expect(days.filter((d) => dayColor(d))).toHaveLength(119);
  expect(days.filter((d) => holidayOf(d))).toHaveLength(24);
});
