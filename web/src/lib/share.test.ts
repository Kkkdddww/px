import { describe, expect, it } from "vitest";
import { shareMessage, statusLine } from "./share";

describe("shareMessage", () => {
  it("상태가 있으면 인원과 상태", () => {
    expect(shareMessage("이문 코트", "4-5", "one_more")).toBe("지금 이문 코트에 4~5명, 1명만 오면 3:3. 올 사람?");
    expect(shareMessage("이문 코트", "6-10", "game", true)).toBe("지금 이문 코트에 6~10명, 게임 중. 빈 골대도 있어요. 올 사람?");
    expect(shareMessage("이문 코트", "solo", "shoot")).toBe("지금 이문 코트에 1명, 슛 연습하는 중. 올 사람?");
  });

  it("정보가 없으면 같이 갈 사람 찾기", () => {
    expect(shareMessage("이문 코트", null, "unknown")).toBe("오늘 이문 코트 같이 갈 사람?");
  });
});

describe("statusLine", () => {
  it("인원 · 빈 골대 · 신선도", () => {
    expect(statusLine("6-10", { state: "game", freshness: "fresh", minutesAgo: 3, freeHoop: true })).toBe(
      "약 6~10명 · 빈 골대 있음 · 3분 전",
    );
    expect(statusLine(null, { state: "unknown", freshness: null, minutesAgo: null })).toBe("오늘 제보가 아직 없어요");
  });
});

describe("peopleText", () => {
  it("10명 넘게에는 '약'을 붙이지 않는다", () => {
    expect(statusLine("10+", { state: "wait", freshness: "fresh", minutesAgo: 12 })).toBe("10명 넘게 · 12분 전");
  });
});
