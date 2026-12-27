import { expect, it } from "vitest";
import { inviteUrl, AREAS, areasText, countBy, phaseOf, TIMES, timesText } from "./early";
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
it("1월은 사전등록, 2월은 테스트 매치, 3월부터 정식 오픈", () => {
  const at = (t: string) => phaseOf(Date.parse(`${t}+09:00`));
  expect(["2026-12-28T12:00:00", "2027-01-31T23:59:00", "2027-02-01T00:00:00", "2027-02-28T23:59:00", "2027-03-01T00:00:00"].map(at)).toEqual(["early", "early", "test", "test", "open"]);
});

it("초대 링크에는 코드가 있을 때만 붙는다", () => {
  expect(inviteUrl("https://gotapin.kr", "0123456789")).toBe("https://gotapin.kr/season?i=0123456789");
  expect(inviteUrl("https://gotapin.kr", null)).toBe("https://gotapin.kr/season");
});
