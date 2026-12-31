import { expect, it } from "vitest";
import { alarmUrl, areaOf, areasOf, askedOf, inviteUrl, AREAS, areasText, countBy, phaseOf, placeName, TIMES, timesText, topPlaces, whereText } from "./early";
import { PLACE_GROUPS, PLACES } from "./places.data";
import { REGIONS } from "./regions";

it("서울 25개 구와 경기 31개 시군이 한 번씩 들어 있다", () => {
  for (const [sido, count] of [["서울", 25], ["경기", 31]] as const) {
    const list = Object.values(AREAS).filter((a) => a.group === sido).flatMap((a) => a.places.split(", "));
    const all = new Set(REGIONS[sido].map(([name]) => name.split(" ")[0]));
    expect(new Set(list).size).toBe(count);
    expect(list).toHaveLength(count);
    for (const g of list) expect([g, `${g}구`, `${g}시`, `${g}군`].filter((n) => all.has(n))).toHaveLength(1);
  }
});
it("고른 순서와 상관없이 같은 차례로 적는다", () => {
  expect(timesText(["sun_day", "weeknight"])).toBe("평일 저녁, 일요일 낮");
  expect(areasText(["other", "gg_south", "west"])).toBe("서울 서북권, 경기 남부, 그 외 지역");
});
it("많이 고른 것부터 센다", () => {
  expect(countBy(TIMES, [["sat_day"], ["sat_day", "weeknight"]]).slice(0, 3).map((r) => [r.name, r.count])).toEqual([["토요일 낮", 2], ["평일 저녁", 1], ["평일 낮", 0]]);
});
it("1월은 사전등록, 2월은 테스트 픽업, 3월부터 정식 오픈", () => {
  const at = (t: string) => phaseOf(Date.parse(`${t}+09:00`));
  expect(["2026-12-28T12:00:00", "2027-01-31T23:59:00", "2027-02-01T00:00:00", "2027-02-28T23:59:00", "2027-03-01T00:00:00"].map(at)).toEqual(["early", "early", "test", "test", "open"]);
});

it("초대 링크에는 코드가 있을 때만 붙는다", () => {
  expect(inviteUrl("https://gotapin.kr", "0123456789")).toBe("https://gotapin.kr/season?i=0123456789");
  expect(inviteUrl("https://gotapin.kr", null)).toBe("https://gotapin.kr/season");
});

it("지도의 구와 시는 카드에서 고르는 시군구와 같고, 화성, 용인, 고양만 구로 나뉜다", () => {
  const cities = new Set(PLACES.map((p) => p.id.split(" ").slice(0, 2).join(" ")));
  const regions = Object.entries(REGIONS).flatMap(([sido, list]) => (["부산", "대구", "대전", "광주", "울산", "세종"].includes(sido) ? [`${sido} ${sido}`] : list.map(([name]) => `${sido} ${name.split(" ")[0]}`)));
  expect([...cities].sort()).toEqual([...new Set(regions)].sort());
  expect([...new Set(PLACES.filter((p) => p.city).map((p) => p.city))].sort()).toEqual(["고양", "용인", "화성"]);
  expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
});
it("옆 동네는 서로 옆이고, 모든 곳이 큰 지역에 들어 있다", () => {
  PLACES.forEach((p, i) => {
    expect(PLACE_GROUPS.some((g) => g.id === p.group)).toBe(true);
    for (const n of p.near) expect(PLACES[n].near).toContain(i);
  });
});
it("고른 곳에서 권역을 구한다", () => {
  expect(["서울 노원구", "서울 중구", "경기 광주시", "경기 화성시 동탄구", "경기 고양시 덕양구", "인천 강화군", "부산 부산"].map(areaOf)).toEqual(["northeast", "center", "gg_east", "gg_south", "gg_north", "incheon", "other"]);
  for (const p of PLACES) if (/^(서울|경기) /.test(p.id)) expect(areaOf(p.id)).not.toBe("other");
  expect(areasOf(["경기 의정부시", "서울 도봉구", "서울 노원구"])).toEqual(["northeast", "gg_north"]);
});
it("고른 곳이 많으면 줄여 적고, 지도로 고르기 전에 등록한 사람은 권역을 적는다", () => {
  expect(placeName("경기 용인시 수지구")).toBe("용인시 수지구");
  expect(whereText({ areas: ["northeast"], places: ["서울 노원구", "서울 도봉구", "경기 구리시"] }, 2)).toBe("노원구, 도봉구 외 1곳");
  expect(whereText({ areas: ["northeast"], places: [] })).toBe("서울 동북권");
  expect(whereText({ areas: ["northeast"] })).toBe("서울 동북권");
});
it("갈 수 있다는 사람이 많은 곳부터, 많이 고른 시간과 함께 센다", () => {
  const list = topPlaces([
    { times: ["sat_night"], places: ["서울 노원구", "서울 도봉구"] },
    { times: ["sat_night", "weeknight"], places: ["서울 노원구"] },
    { times: ["sun_day"], places: [] },
    { times: ["sun_day"] },
  ]);
  expect(list.map((p) => [p.id, p.count])).toEqual([["서울 노원구", 2], ["서울 도봉구", 1]]);
  expect(list[0].times.map((t) => [t.name, t.count])).toEqual([["토요일 저녁", 2], ["평일 저녁", 1]]);
});

it("첫 화면에서 고른 때와 지역을 알림 화면으로 가지고 간다", () => {
  expect([alarmUrl(""), alarmUrl("그 외"), alarmUrl("경기"), alarmUrl("서울", ["weeknight", "sat_day"])]).toEqual(["/season", "/season", "/season?g=ggs", "/season?t=weeknight,sat_day&g=seoul"]);
  expect(askedOf("?t=sat_day,weeknight,toString&g=seoul")).toEqual({ times: ["weeknight", "sat_day"], group: "seoul" });
  expect(askedOf("?i=0123456789")).toEqual({ times: [], group: undefined });
});
