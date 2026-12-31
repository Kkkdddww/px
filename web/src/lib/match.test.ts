import { expect, it } from "vitest";
import { managerText, noticeText, resultText, smsLink, type Signup } from "./admin";
import { averageLevel, bySeason, canRefund, cityOf, clock, dayKey, dayName, gameText, holdText, isNear, lengthText, longDay, phoneText, playText, recordText, seasonOf, shortDay, teamCount, teamSizes, threeTeams, timesText, timeText, whoText, type Match, type PastMatch } from "./match";

const at = (s: string) => Date.parse(`${s}+09:00`);
const match = { id: "abc", starts_at: "2027-01-23T18:00:00+09:00", fee: 10000, area: "영등포구", venue: null, note: "", status: "open" } as Match;

it("시각은 어느 나라에서 봐도 한국 시간으로 적는다", () => {
  expect([clock("2027-01-23T09:00:00Z"), dayKey("2027-01-22T15:00:00Z"), shortDay(match.starts_at), longDay(match.starts_at)]).toEqual(["18:00", "2027-01-23", "1월 23일 토", "1월 23일 토요일"]);
  expect([timeText(at("2027-01-23T18:00:00")), timeText(at("2027-01-23T10:30:00")), timeText(at("2027-01-23T12:00:00"))]).toEqual(["저녁 6시", "오전 10시 30분", "오후 12시"]);
  expect([lengthText(120), lengthText(90), lengthText(30)]).toEqual(["2시간", "1시간 30분", "30분"]);
});

it("공휴일은 요일 대신 이름으로 부른다", () => {
  expect(["2027-02-22", "2027-03-01", "2027-05-03"].map(dayName)).toEqual(["월요일", "삼일절", "대체공휴일"]);
});

it("입금 기한을 오늘, 내일로 적는다", () => {
  const now = at("2027-01-20T15:00:00");
  expect(holdText("2027-01-21T00:00:00+09:00", now)).toBe("오늘 밤 12시까지");
  expect(holdText("2027-01-21T12:00:00+09:00", at("2027-01-20T22:00:00"))).toBe("내일 오후 12시까지");
  expect(holdText("2027-01-20T18:00:00+09:00", now)).toBe("오늘 저녁 6시까지");
});

it("환불은 2일 전까지", () => {
  expect(canRefund(match, at("2027-01-21T18:00:00"))).toBe(true);
  expect(canRefund(match, at("2027-01-21T18:00:01"))).toBe(false);
});

it("전화번호에 줄을 넣는다", () => {
  expect(["010", "0101234", "01012345678", "0101234567", "010-1234-56789"].map(phoneText)).toEqual(["010", "010-1234", "010-1234-5678", "010-123-4567", "010-1234-5678"]);
});

it("팀은 여섯 명쯤씩 두 팀에서 네 팀까지", () => {
  expect([6, 10, 12, 14, 15, 18, 21, 23, 24, 30].map(teamCount)).toEqual([2, 2, 2, 2, 3, 3, 3, 3, 4, 4]);
  // 세 팀이나 네 팀이면 어느 팀도 다섯 명보다 적지 않다
  for (let people = 15; people <= 40; people++) expect(Math.floor(people / teamCount(people))).toBeGreaterThanOrEqual(5);
  expect([18, 16, 14, 12, 10, 6, 4].map((n) => teamSizes(n).join(" "))).toEqual(["6 6 6", "6 5 5", "7 7", "3 3 3 3", "4 3 3", "3 3", "2 2"]);
  for (let people = 4; people <= 40; people++) expect(teamSizes(people).reduce((a, b) => a + b)).toBe(people);
  expect([6, 8, 9, 11, 12, 13, 16].map(threeTeams)).toEqual([2, 2, 3, 3, 4, 4, 4]);
});

it("안내 문자는 매치 상태에 맞춘다", () => {
  expect(noticeText({ ...match, status: "canceled" }, "https://x")).toContain("전액 돌려드려요");
  expect(noticeText({ ...match, status: "canceled", fee: 0 }, "https://x")).not.toContain("돌려");
  expect(noticeText({ ...match, status: "confirmed" }, "https://x")).toContain("확정됐어요");
  expect(managerText(match, "https://x/manager/1")).toContain("1월 23일 토 18:00 픽업 기록지예요");
  expect(resultText(match, { name: "예시", token: "t1" } as Signup, "https://x")).toMatch(/^\[탭인\] 예시님.*\nhttps:\/\/x\/match\/abc\/after\?t=t1$/);
  expect(smsLink("01012345678", "안녕 & 또")).toBe("sms:01012345678?&body=%EC%95%88%EB%85%95%20%26%20%EB%98%90");
});

it("신청한 사람의 평균 레벨", () => {
  expect(averageLevel([])).toBeNull();
  expect(averageLevel([{ level: "rookie", division: 1, count: 1 }, { level: "starter", division: 2, count: 2 }, { level: "ace", division: 3, count: 1 }])).toEqual({ level: "starter", division: 2 });
  expect(averageLevel([{ level: "elite", division: 1, count: 3 }])).toEqual({ level: "elite", division: 1 });
});

it("픽업 한 줄에 적는 말", () => {
  expect([gameText({ area: "영등포구", capacity: 18 }), gameText({ area: "광명시", capacity: 12 })]).toEqual(["영등포구 5대5", "광명시 3대3"]);
  expect([playText({ capacity: 18, minutes: 120 }), playText({ capacity: 12, minutes: 120 }), playText({ capacity: 14, minutes: 90 })]).toEqual(["세 팀이 돌아가며 2시간", "네 팀이 돌아가며 2시간", "두 팀이 1시간 30분"]);
  expect([whoText({ level: "any", gender: "all" }), whoText({ level: "any", gender: "female" }), whoText({ level: "rookie", gender: "male" })]).toEqual(["누구나", "여자 누구나", "남자 루키"]);
});

it("픽업이 어느 지역에서 열리는지는 주소로 알고, 없으면 동네 이름으로 안다", () => {
  const city = (area: string, address?: string) => cityOf({ area, venue: address === undefined ? null : ({ address } as Match["venue"]) });
  expect([city("영등포구", "서울 영등포구 선유로 1"), city("중구", "인천 중구 예시로 1"), city("수원시", "경기도 수원시 예시로 1")]).toEqual(["서울", "인천", "경기"]);
  expect([city("영등포구"), city("송파구", ""), city("광명시"), city("수원시 권선구"), city("인천 연수구"), city("서울 중구")]).toEqual(["서울", "서울", "경기", "경기", "인천", "서울"]);
  expect([city("해운대구"), city("중구", "부산 중구 예시로 1"), city("부산 강서구"), city("춘천시", "강원특별자치도 춘천시")]).toEqual(["그 외", "그 외", "그 외", "그 외"]);
});

it("내 동네는 알림을 켤 때 고른 곳이다", () => {
  const near = (area: string, address: string, places?: string[]) => isNear({ area, venue: { address } as Match["venue"] }, { places, areas: ["southwest"] });
  const mine = ["서울 영등포구", "경기 용인시 수지구"];
  expect([near("영등포구", "서울 영등포구 예시로", mine), near("송파구", "서울 송파구 예시로", mine), near("용인시", "경기 용인시 예시로", mine), near("수지구", "경기 용인시 수지구 예시로", mine)]).toEqual([true, false, true, true]);
  expect(near("중구", "인천 중구 예시로", ["서울 중구"])).toBe(false);
  // 지도로 고르기 전에 켠 사람은 권역으로 본다
  expect([near("영등포구", "서울 영등포구 예시로"), near("송파구", "서울 송파구 예시로")]).toEqual([true, false]);
});

it("12월부터 2월까지는 한 겨울 시즌", () => {
  const winter = { name: "2026 겨울 시즌", range: "2026.12.01 – 2027.02.28" };
  for (const d of ["2026-12-01T00:00:00", "2027-01-15T12:00:00", "2027-02-28T23:59:00"]) expect(seasonOf(at(d))).toMatchObject(winter);
  expect(seasonOf(at("2027-03-01T00:00:00")).name).toBe("2027 봄 시즌");
  expect(seasonOf(at("2026-11-30T23:59:00")).range).toBe("2026.09.01 – 2026.11.30");
});

it("지난 매치를 시즌별로 묶는다", () => {
  const p = (d: string): PastMatch => ({ id: d, starts_at: `${d}T18:00:00+09:00`, place: "", wins: 0, losses: 0, mvp: false, praises: {} });
  expect(bySeason([p("2027-01-10"), p("2026-12-20"), p("2026-10-01")]).map((s) => [s.name, s.past.length])).toEqual([["2026 겨울 시즌", 2], ["2026 가을 시즌", 1]]);
  expect(bySeason([])).toEqual([]);
});

it("횟수와 승패를 말로 적는다", () => {
  expect([timesText(4), timesText(10), timesText(12)]).toEqual(["네 번", "열 번", "12번"]);
  expect([recordText(3, 1), recordText(2, 0), recordText(0, 2), recordText(0, 0)]).toEqual(["세 번 이기고 한 번 졌어요", "두 번 모두 이겼어요", "두 번 졌지만 잘 뛰었어요", "잘 뛰었어요"]);
});
