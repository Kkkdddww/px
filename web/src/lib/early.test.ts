import { expect, it } from "vitest";
import { areaOf, inviteUrl, AREAS, areasText, countBy, playerUrl, seasonText, testOpen, TIMES, timesText, topTimes } from "./early";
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
  expect(countBy(TIMES, [["sat_day"], ["sat_day", "weeknight"]]).slice(0, 3).map((r) => [r.name, r.count])).toEqual([["토요일 낮", 2], ["평일 저녁", 1], ["토요일 저녁", 0]]);
});
it("시작하는 달이 지나면 3월이라고 하지 않고, 2월에는 테스트 경기를 묻지 않는다", () => {
  expect(seasonText(Date.parse("2027-03-31T12:00:00+09:00"))).toContain("3월");
  expect(seasonText(Date.parse("2027-04-01T12:00:00+09:00"))).not.toContain("3월");
  expect(testOpen(Date.parse("2027-01-31T23:59:00+09:00"))).toBe(true);
  expect(testOpen(Date.parse("2027-02-01T00:00:00+09:00"))).toBe(false);
});
it("고른 동네의 권역을 찾는다", () => {
  expect([areaOf("서울", "노원구"), areaOf("서울", "중구"), areaOf("경기", "광주시"), areaOf("인천", "강화군"), areaOf("부산", "중구")]).toEqual(["northeast", "center", "gg_east", "incheon", "other"]);
  for (const sido of ["서울", "경기"]) for (const [name] of REGIONS[sido]) expect(areaOf(sido, name)).not.toBe("other");
});
it("그 동네 사람이 많이 고른 시간만 앞에 둔다", () => {
  const rows = [
    { sido: "서울", sigungu: "노원구", times: ["sat_night" as const] },
    { sido: "서울", sigungu: "노원구", times: ["sat_night" as const, "weeknight" as const] },
    { sido: "서울", sigungu: "중구", times: ["sun_day" as const] },
  ];
  expect(topTimes(rows, "서울", "노원구").map((t) => [t.name, t.count])).toEqual([["토요일 저녁", 2], ["평일 저녁", 1]]);
});
it("선수 등록 주소에는 동네를 골랐을 때만 붙는다", () => {
  expect(playerUrl({ sido: null, sigungu: null })).toBe("/card/new");
  expect(new URL(playerUrl({ sido: "서울", sigungu: "노원구" }), "https://gotapin.kr").searchParams.get("sigungu")).toBe("노원구");
});

it("초대 링크에는 코드가 있을 때만 붙는다", () => {
  expect(inviteUrl("https://gotapin.kr", "0123456789")).toBe("https://gotapin.kr/season?i=0123456789");
  expect(inviteUrl("https://gotapin.kr", null)).toBe("https://gotapin.kr/season");
});
