import { expect, it } from "vitest";
import { canDeal, closing, dealText, due, evenAt, evenText, firstText, half, inOrder, phones, pick, plusDays, seats, whenDay, type Booking, type Gym } from "./gyms";

const gym = (p: Partial<Gym>): Gym => ({
  id: p.name ?? "가", name: "가", region: "서울", area: "영등포구", address: "", owner: "private", five: true, three: null, shape: "", price: 100000, price_text: "", free_days: 7,
  refund_text: "", book_text: "", paid: "ask", paid_text: "", times: "", person: "", phone: "", url: "", checked_on: null, sure: [], stage: "new", next_on: null, venue_id: null, last: null, ...p,
});
const costs = { fee: 10000, manager: 20000 };

it("대관료와 매니저비를 참가비로 나눠 본전이 되는 인원을 셈한다", () => {
  expect([evenAt(100000, costs), evenAt(100001, costs), evenAt(null, costs), evenAt(1, null), evenAt(1, { fee: 0, manager: 1 })]).toEqual([12, 13, null, null, null]);
  expect([seats(gym({})), seats(gym({ five: false, three: true })), seats(gym({ five: null, three: true })), seats(gym({ three: true })), seats(gym({ five: null }))]).toEqual([18, 12, 12, 18, 18]);
  expect(evenText(gym({ price: 160000 }), costs)).toBe("18명부터 본전");
  expect(evenText(gym({ price: 160001 }), costs)).toBe("18명이 다 와도 손해");
  expect(evenText(gym({ price: 110000, five: false, three: true }), costs)).toBe("12명이 다 와도 손해");
});

it("남는 자리가 많은 민간 코트부터, 참가비가 막힌 곳은 맨 뒤에 둔다", () => {
  const list = [
    gym({ name: "막힌 곳", paid: "no", price: 0 }), gym({ name: "손해", price: 300000 }), gym({ name: "공공", owner: "public", price: 10000 }),
    gym({ name: "값 모름", price: null }), gym({ name: "비싼 민간" }), gym({ name: "싼 민간", price: 60000 }), gym({ name: "된다고 한 곳", paid: "yes", price: 120000 }),
  ];
  list.push(gym({ name: "좁은 곳", five: false, three: false, price: 10000 }), gym({ name: "농구 모름", five: null, price: 10000 }));
  expect(inOrder(list, costs).map((g) => g.name)).toEqual(["된다고 한 곳", "싼 민간", "비싼 민간", "농구 모름", "값 모름", "공공", "손해", "막힌 곳", "좁은 곳"]);
});

it("단계와 방식, 지역으로 고르고, 찾는 말이 있으면 모든 단계에서 찾는다", () => {
  const list = [gym({ name: "한강 체육관" }), gym({ name: "나", stage: "talk", three: true }), gym({ name: "다", region: "경기", area: "수원시", five: null })];
  const names = (f: Partial<Parameters<typeof pick>[1]>) => pick(list, { stage: "new", form: "all", region: "", q: "", ...f }).map((g) => g.name);
  expect(names({})).toEqual(["한강 체육관", "다"]);
  expect(names({ form: "five" })).toEqual(["한강 체육관"]);
  expect(names({ stage: "talk", form: "three" })).toEqual(["나"]);
  expect(names({ q: "한강체육" })).toEqual(["한강 체육관"]);
  expect(names({ q: "영등포" })).toEqual(["한강 체육관", "나"]);
  expect(names({ q: "수원", region: "서울" })).toEqual([]);
});

it("연락하기로 한 날이 되면 오늘 할 일에 나온다", () => {
  const today = "2027-01-04";
  const list = [gym({ name: "오늘", next_on: today }), gym({ name: "내일", next_on: "2027-01-05" }), gym({ name: "지남", next_on: "2026-12-31" }), gym({ name: "안 됨", next_on: today, stage: "no" }), gym({})];
  expect(due(list, today).map((g) => g.name)).toEqual(["지남", "오늘"]);
  expect(["2026-12-31", today, "2027-01-05", "2027-01-09"].map((d) => whenDay(d, today))).toEqual(["4일 지남", "오늘", "내일", "1월 9일 토"]);
  expect(plusDays("2026-12-30", 3)).toBe("2027-01-02");
});

it("무료 취소가 끝나기 사흘 전부터 정하라고 알려 준다", () => {
  const b = (last_day: string | null) => ({ match_id: "m", gym_id: "g", starts_at: "2027-01-20T10:00:00Z", capacity: 18, paid: 3, last_day }) as Booking;
  expect(closing(["2027-01-03", "2027-01-04", "2027-01-06", "2027-01-07", null].map(b), "2027-01-04").map((x) => x.last_day)).toEqual(["2027-01-04", "2027-01-06"]);
  expect([half(18), half(12), half(15)]).toEqual([9, 6, 8]);
});

it("전화번호를 나누고 예약 사이트의 고객센터는 뒤로 보낸다", () => {
  const list = phones("1599-0000 (예약 사이트 고객센터), 02-123-4567~9, 010-1234-5678");
  expect(list.map((p) => [p.number, p.desk, p.mobile])).toEqual([["02-123-4567", false, false], ["010-1234-5678", false, true], ["1599-0000", true, false]]);
  expect(phones("")).toEqual([]);
});

it("처음 보내는 글에 참가비를 받는다고 먼저 말한다", () => {
  expect(firstText("five", costs)).toContain("18명 (5대5");
  expect(firstText("three", costs)).toContain("한 사람에게 10,000원을 받아요");
  expect(firstText("three", null)).toContain("참가비를 받는 모임이에요");
});

it("약속 글에는 직접 확인한 것만 적는다", () => {
  const g = gym({ paid: "yes", times: "토 저녁", sure: ["paid", "price"] });
  expect(canDeal(g)).toBe(false);
  expect(dealText(g)).not.toMatch(/취소|토 저녁/);
  const all = gym({ ...g, free_days: 0, sure: ["paid", "price", "free", "times"] });
  expect(canDeal(all)).toBe(true);
  expect(dealText(all)).toMatch(/토 저녁[\s\S]*2시간 100,000원[\s\S]*당일에도/);
});
