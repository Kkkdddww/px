import { expect, it } from "vitest";
import { bannersOf, citiesFor, firstDay, inCity, nextDay, ofDay, weekCount, weekOf, type Item } from "./week";

const NOW = Date.parse("2027-02-17T12:00:00+09:00"); // 수요일
const pickup = (day: string, time: string, left: number, area = "영등포구", joined = false) =>
  ({ id: `${day} ${time} ${area}`, starts_at: `2027-${day}T${time}:00+09:00`, area, venue: null, capacity: 18, left, joined }) as Item;
const LIST = [pickup("02-19", "21:00", 0), pickup("02-20", "10:00", 0), pickup("02-20", "14:00", 11, "수원시"), pickup("02-20", "19:00", 2), pickup("02-23", "21:00", 5, "광명시"), pickup("03-01", "14:00", 9)];

it("일주일 막대는 오늘부터 이레이고, 갈 수 있는 픽업 수를 센다", () => {
  const week = bannersOf(LIST, NOW, 0);
  expect(week.map((b) => b.name)).toEqual(["오늘", "목", "금", "토", "일", "월", "화"]);
  expect(week.map((b) => b.state)).toEqual(["none", "none", "full", "open", "none", "none", "open"]);
  expect(week[3]).toMatchObject({ key: "2027-02-20", open: 2 });
  // 달이 바뀌는 날은 달을 적는다
  expect(bannersOf(LIST, NOW, 1).map((b) => b.name)).toEqual(["수", "목", "금", "토", "일", "3월", "화"]);
  expect(bannersOf([pickup("02-18", "20:00", 0, "영등포구", true)], NOW, 0)[1].state).toBe("mine");
});

it("자정이 지나기 전후로 오늘이 바뀐다", () => {
  expect(bannersOf([], Date.parse("2027-02-17T23:59:00+09:00"), 0)[0].key).toBe("2027-02-17");
  expect(bannersOf([], Date.parse("2027-02-18T00:01:00+09:00"), 0)[0].key).toBe("2027-02-18");
  expect([weekOf("2027-02-23", NOW), weekOf("2027-02-24", NOW)]).toEqual([0, 1]);
});

it("갈 수 있는 첫날을 먼저 보여 주고, 픽업이 없어도 다음 주까지 넘겨 본다", () => {
  expect([firstDay(LIST, NOW), firstDay(LIST, NOW, 1), firstDay([], NOW), firstDay([], NOW, 1)]).toEqual(["2027-02-20", "2027-03-01", "2027-02-17", "2027-02-24"]);
  // 모두 찼으면 픽업이 있는 첫날
  expect(firstDay(LIST.slice(0, 2), NOW)).toBe("2027-02-19");
  expect([weekCount([], NOW), weekCount(LIST, NOW), weekCount([pickup("03-20", "10:00", 3)], NOW)]).toEqual([2, 2, 5]);
  expect([nextDay(LIST, "2027-02-20"), nextDay(LIST, "2027-03-01"), nextDay([], "2027-02-20")]).toEqual(["2027-02-23", "2027-02-20", null]);
});

it("그날 목록은 내 픽업, 갈 수 있는 픽업, 마감 순서다", () => {
  const list = [...LIST, pickup("02-20", "21:00", 0, "마포구", true)];
  expect(ofDay(list, "2027-02-20").map((m) => m.id.slice(6))).toEqual(["21:00 마포구", "14:00 수원시", "19:00 영등포구", "10:00 영등포구"]);
});

it("지역은 서울, 경기, 인천이고 내 동네와 그 외는 있을 때만 나온다", () => {
  const mine = { places: ["서울 영등포구"], areas: [], phone: "", times: [] };
  expect(citiesFor(LIST, null)).toEqual(["", "서울", "경기", "인천"]);
  expect(citiesFor([...LIST, pickup("02-20", "10:00", 3, "춘천시")], mine)).toEqual(["", "내 동네", "서울", "경기", "인천", "그 외"]);
  expect([inCity(LIST, "", null), inCity(LIST, "경기", null), inCity(LIST, "내 동네", mine), inCity(LIST, "내 동네", null)].map((l) => l.length)).toEqual([6, 2, 4, 0]);
});
