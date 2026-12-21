import { describe, expect, it } from "vitest";
import { lightsOffHour, planChart, planTimeText, seoulHour, timeOptions } from "./plans";

// 서울 시각으로 만든다.
const kst = (hm: string) => new Date(`2027-03-10T${hm}:00+09:00`);

describe("seoulHour", () => {
  it("UTC가 아니라 서울 기준", () => {
    expect(seoulHour(kst("19:10"))).toBe(19);
    expect(seoulHour(kst("00:30"))).toBe(0);
  });
});

describe("lightsOffHour", () => {
  it("자정은 24시로 본다", () => {
    expect(lightsOffHour("22:00:00")).toBe(22);
    expect(lightsOffHour("00:00")).toBe(24);
    expect(lightsOffHour(null)).toBeNull();
  });
});

describe("planChart", () => {
  it("저녁에는 17~23시, 지금 시각과 소등 이후 표시", () => {
    const bars = planChart({ "19": 4, "20": 3 }, kst("19:10"), "22:00");
    expect(bars.map((b) => b.hour)).toEqual([17, 18, 19, 20, 21, 22, 23]);
    expect(bars.find((b) => b.now)?.hour).toBe(19);
    expect(bars.find((b) => b.hour === 19)?.count).toBe(4);
    expect(bars.filter((b) => b.off).map((b) => b.hour)).toEqual([22, 23]);
  });

  it("낮에 열면 지금 시각 한 시간 전부터", () => {
    const bars = planChart({}, kst("13:20"), null);
    expect(bars[0].hour).toBe(12);
    expect(bars.some((b) => b.off)).toBe(false);
  });
});

describe("timeOptions", () => {
  it("상대 시간 3개 + 다음 정시 4개", () => {
    const opts = timeOptions(kst("17:20"), "22:00");
    expect(opts.map((o) => o.label)).toEqual(["지금 가는 중", "30분 후", "1시간 후", "18시", "19시", "20시", "21시"]);
    expect(opts.every((o) => !o.disabled)).toBe(true);
  });

  it("소등 이후는 비활성", () => {
    const opts = timeOptions(kst("20:40"), "22:00");
    const byLabel = Object.fromEntries(opts.map((o) => [o.label, o.disabled]));
    expect(byLabel["21시"]).toBe(false);
    expect(byLabel["22시"]).toBe(true);
    expect(byLabel["1시간 후"]).toBe(false); // 21:40
  });

  it("자정을 넘는 시각은 내지 않는다", () => {
    const opts = timeOptions(kst("23:40"), null);
    expect(opts.map((o) => o.label)).toEqual(["지금 가는 중"]);
  });
});

describe("planTimeText", () => {
  it("정시·분·지금", () => {
    const now = kst("17:20");
    expect(planTimeText(now, now)).toBe("지금");
    expect(planTimeText(kst("19:00"), now)).toBe("19시");
    expect(planTimeText(kst("17:50"), now)).toBe("17시 50분");
  });
});
