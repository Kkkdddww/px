import { describe, expect, it } from "vitest";
import { asksFreeHoop, courtStatus, freshness, freshnessText, gameState, sortPriority } from "./status";

const now = new Date("2027-04-10T19:00:00+09:00");
const ago = (min: number) => new Date(now.getTime() - min * 60_000);

describe("gameState", () => {
  it("인원 구간별 상태", () => {
    expect(gameState(0, 2)).toBe("empty");
    expect(gameState(1, 2)).toBe("shoot");
    expect(gameState(3, 2)).toBe("shoot");
    expect(gameState(4, 2)).toBe("one_more");
    expect(gameState(5, 4)).toBe("one_more");
    expect(gameState(8, 1)).toBe("game");
  });

  it("대기는 골대 수에 따라 달라진다", () => {
    expect(gameState(11, 1)).toBe("wait");
    expect(gameState(11, 2)).toBe("game");
    expect(gameState(21, 2)).toBe("wait");
  });

  it("골대 수가 0이어도 1개로 본다", () => {
    expect(gameState(11, 0)).toBe("wait");
  });
});

describe("freshness", () => {
  it("30분까지 fresh, 90분까지 stale, 그 뒤 expired", () => {
    expect(freshness(ago(30), now)).toBe("fresh");
    expect(freshness(ago(31), now)).toBe("stale");
    expect(freshness(ago(90), now)).toBe("stale");
    expect(freshness(ago(91), now)).toBe("expired");
  });
});

describe("courtStatus", () => {
  it("제보가 없으면 정보 없음", () => {
    expect(courtStatus(null, 2, now)).toEqual({ state: "unknown", freshness: null, minutesAgo: null });
  });

  it("만료된 제보는 정보 없음", () => {
    expect(courtStatus({ headcount: "4-5", reportedAt: ago(120) }, 2, now).state).toBe("unknown");
  });

  it("최근 제보로 상태를 낸다", () => {
    const s = courtStatus({ headcount: "4-5", reportedAt: ago(8) }, 2, now);
    expect(s).toEqual({ state: "one_more", freshness: "fresh", minutesAgo: 8 });
    expect(freshnessText(s)).toBe("8분 전");
  });

  it("10명 넘게는 골대 1개면 대기, 2개면 게임 중", () => {
    expect(courtStatus({ headcount: "10+", reportedAt: ago(5) }, 1, now).state).toBe("wait");
    expect(courtStatus({ headcount: "10+", reportedAt: ago(5) }, 2, now).state).toBe("game");
  });
});

describe("confidence", () => {
  it("약한 확인 제보뿐이면 흐리게(확인 중)", () => {
    const s = courtStatus({ headcount: "4-5", reportedAt: ago(5), confidence: 0.3 }, 2, now);
    expect(s.state).toBe("one_more");
    expect(s.freshness).toBe("stale");
    expect(s.tentative).toBe(true);
  });

  it("가중치 합이 충분하면 그대로", () => {
    const s = courtStatus({ headcount: "4-5", reportedAt: ago(5), confidence: 1.4 }, 2, now);
    expect(s.freshness).toBe("fresh");
    expect(s.tentative).toBeUndefined();
  });
});

describe("sortPriority", () => {
  it("신선한 1명 더가 가장 먼저", () => {
    const one = courtStatus({ headcount: "4-5", reportedAt: ago(5) }, 2, now);
    const game = courtStatus({ headcount: "6-10", reportedAt: ago(5) }, 2, now);
    const none = courtStatus(null, 2, now);
    expect(sortPriority(one)).toBeLessThan(sortPriority(game));
    expect(sortPriority(game)).toBeLessThan(sortPriority(none));
  });
});

describe("빈 골대", () => {
  it("6명 이상 + 빈 골대 있음 → 게임 중(빈 골대 있음)", () => {
    expect(gameState(11, 4, true)).toBe("game");
    const s = courtStatus({ headcount: "10+", reportedAt: new Date(), freeHoop: true }, 4, new Date());
    expect(s).toMatchObject({ state: "game", freeHoop: true });
  });

  it("다 쓰는 중이면 10명 넘을 때 대기 (골대가 많아도)", () => {
    expect(gameState(11, 4, false)).toBe("wait");
    expect(gameState(8, 4, false)).toBe("game");
  });

  it("답이 없으면 기존 규칙: 골대 여러 개면 대기가 안 뜬다", () => {
    expect(gameState(11, 4)).toBe("game");
    expect(gameState(11, 1)).toBe("wait");
  });

  it("5명 이하는 빈 골대와 관계없다", () => {
    expect(gameState(5, 4, false)).toBe("one_more");
    expect(gameState(3, 4, true)).toBe("shoot");
  });

  it("골대 2개 이상 + 6명 이상일 때만 묻는다", () => {
    expect(asksFreeHoop(2, "6-10")).toBe(true);
    expect(asksFreeHoop(4, "4-5")).toBe(false);
    expect(asksFreeHoop(1, "10+")).toBe(false);
  });
});
