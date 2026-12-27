import { describe, expect, it } from "vitest";
import { fixLevels, LEVEL_STEPS, levelText, cardTheme, cardTitle, cardVersion, changeStat, EXAMPLE_CARDS, pointsLeft, serialText, topStat, type Stats } from "./card";
import { REGIONS } from "./regions.data";
import { nearestRegion } from "./regions";

describe("능력치", () => {
  it("합이 15를 넘지 않고 1~5 안에서만 바뀐다", () => {
    const full: Stats = [5, 3, 3, 2, 2];
    expect(pointsLeft(full)).toBe(0);
    expect(changeStat(full, 1, 1)).toBe(full);
    expect(changeStat([5, 1, 1, 1, 1], 0, 1)).toEqual([5, 1, 1, 1, 1]);
    expect(changeStat([5, 1, 1, 1, 1], 1, -1)).toEqual([5, 1, 1, 1, 1]);
    expect(changeStat([2, 2, 2, 2, 2], 3, 1)).toEqual([2, 2, 2, 3, 2]);
  });
  it("동점이면 포지션에 어울리는 능력을 고른다", () => {
    expect(topStat({ stats: [3, 3, 3, 3, 3], position: "PG" })).toBe(2);
    expect(topStat({ stats: [3, 3, 3, 3, 3], position: "C" })).toBe(3);
    expect(topStat({ stats: [5, 3, 3, 2, 2], position: "C" })).toBe(0);
  });
  it("수비가 높은 가드에게 골밑이라고 하지 않는다", () => {
    expect(cardTitle({ stats: [2, 2, 3, 5, 3], position: "PG" })).toBe("앞선 수비수");
    expect(cardTitle({ stats: [2, 2, 3, 5, 3], position: "C" })).toBe("골밑 수문장");
  });
});

describe("카드", () => {
  const c = EXAMPLE_CARDS[0];
  it("1기 번호는 1000번까지", () => {
    expect(serialText({ serial: 7 })).toBe("1기 0007번");
    expect(serialText({ serial: 1000 })).toBe("1기 1000번");
    expect(serialText({ serial: 1001 })).toBeNull();
    expect(serialText({ serial: 0 })).toBeNull();
  });
  it("흰 카드는 능력치와 상관없이 흰색", () => {
    expect(cardTheme({ ...c, white: true }).bg).toBe("#fff");
    expect(cardTheme(c).bg).toBe("#5CC596");
  });
  it("보이는 내용이 바뀌면 이미지 주소도 바뀐다", () => {
    expect(cardVersion(c)).not.toBe(cardVersion({ ...c, jersey: 9 }));
    expect(cardVersion(c)).toBe(cardVersion({ ...c }));
  });
  it("예시 카드도 합이 15", () => {
    for (const e of EXAMPLE_CARDS) expect(pointsLeft(e.stats)).toBe(0);
  });
});

describe("지역", () => {
  it("서울 25개 구, 전국 17개 시도", () => {
    expect(Object.keys(REGIONS)).toHaveLength(17);
    expect(REGIONS["서울"]).toHaveLength(25);
    expect(REGIONS["부산"]).toHaveLength(16);
  });
  it("이름 길이가 DB 제한 안에 있고 겹치지 않는다", () => {
    for (const list of Object.values(REGIONS)) {
      const names = list.map((r) => r[0]);
      expect(new Set(names).size).toBe(names.length);
      for (const n of names) expect(n.length >= 2 && n.length <= 8).toBe(true);
    }
  });
  it("좌표로 가까운 시도를 찾는다", () => {
    expect(nearestRegion(37.58, 127.05).sigungu).toBe("동대문구");
    expect(nearestRegion(35.16, 129.05).sido).toBe("부산");
  });
});

it("레벨은 10단계이고 예전 이름도 읽는다", () => {
  expect(LEVEL_STEPS.map(levelText)).toEqual(["루키 2부", "루키 1부", "스타터 4부", "스타터 3부", "스타터 2부", "스타터 1부", "에이스 3부", "에이스 2부", "에이스 1부", "엘리트"]);
  expect(fixLevels({ level: { level: "player", division: 2 }, list: [{ level: "amateur", division: 1, count: 2 }], me: null })).toEqual({
    level: { level: "ace", division: 1 }, list: [{ level: "starter", division: 2, count: 2 }], me: null,
  });
  expect(fixLevels({ level: "beginner", fee: 0 })).toEqual({ level: "rookie", fee: 0 }); // 매치의 레벨에는 부가 없다
  expect(fixLevels({ level: "any" })).toEqual({ level: "any" });
  expect(fixLevels({ level: null, division: null })).toEqual({ level: null, division: null });
});
