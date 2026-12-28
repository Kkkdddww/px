import { expect, it } from "vitest";
import { nextGame, noticeText, pairs, record, shuffleTeams, smsLink, type Game } from "./admin";
import { bySeason, canRefund, clock, dayKey, holdText, lengthText, levelShare, longDay, nextDays, phoneText, playStyle, recordText, seasonOf, shortDay, sumUp, teamCount, teamsText, timesText, timeText, topMatch, whenText, type Match, type PastMatch } from "./match";

const at = (s: string) => Date.parse(`${s}+09:00`);
const match = { id: "abc", starts_at: "2027-01-23T18:00:00+09:00", fee: 10000, area: "영등포구", venue: null, note: "", status: "open" } as Match;

it("시각은 어느 나라에서 봐도 한국 시간으로 적는다", () => {
  expect([clock("2027-01-23T09:00:00Z"), dayKey("2027-01-22T15:00:00Z"), shortDay(match.starts_at), longDay(match.starts_at)]).toEqual(["18:00", "2027-01-23", "1월 23일 토", "1월 23일 토요일"]);
  expect([timeText(at("2027-01-23T18:00:00")), timeText(at("2027-01-23T10:30:00")), timeText(at("2027-01-23T12:00:00"))]).toEqual(["저녁 6시", "오전 10시 30분", "오후 12시"]);
  expect([lengthText(120), lengthText(90), lengthText(30)]).toEqual(["2시간", "1시간 30분", "30분"]);
});

it("목록의 날짜는 일주일 안이면 요일만, 그 뒤는 날짜까지 적는다", () => {
  const now = at("2027-01-30T23:50:00");
  const text = ["2027-01-30T23:55:00", "2027-01-31T00:10:00", "2027-02-05T20:00:00", "2027-02-06T14:00:00"].map((s) => whenText(at(s), now));
  expect(text).toEqual(["오늘 23:55", "내일 00:10", "금 20:00", "2월 6일 토 14:00"]);
});

it("첫 화면에는 신청한 매치를 먼저, 없으면 자리가 있는 가장 가까운 매치를 크게 보여 준다", () => {
  const m = (id: string, left: number, joined = false) => ({ id, left, joined });
  const pick = (list: ReturnType<typeof m>[]) => topMatch(list)?.id ?? null;
  expect(pick([m("a", 0), m("b", 3), m("c", 5)])).toBe("b");
  expect(pick([m("a", 2), m("b", 0, true)])).toBe("b");
  expect(pick([m("a", 0)])).toBeNull();
  expect(pick([])).toBeNull();
  expect(nextDays(at("2027-01-30T23:50:00"), 3).map(dayKey)).toEqual(["2027-01-30", "2027-01-31", "2027-02-01"]);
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

it("온 사람만 비슷한 인원으로 나눈다", () => {
  expect([6, 10, 12, 13, 15, 18, 21, 23, 24, 30].map(teamCount)).toEqual([2, 2, 2, 3, 3, 3, 3, 3, 4, 4]);
  expect(teamsText(15)).toBe("5대5, 세 팀");
  const people = Array.from({ length: 15 }, (_, i) => ({ id: i, attended: i !== 3, team: null as number | null }));
  const out = shuffleTeams(people);
  expect(out[3].team).toBeNull();
  expect([0, 1, 2].map((t) => out.filter((p) => p.team === t).length).sort()).toEqual([4, 5, 5]);
  expect(out.map((p) => p.id)).toEqual(people.map((p) => p.id));
});

it("경기는 돌아가며 붙고, 비긴 경기는 세지 않는다", () => {
  expect(pairs(2)).toEqual([[0, 1]]);
  expect(pairs(4)).toHaveLength(6);
  let games: Game[] = [];
  for (const winner of [0, 2, 0, 1, 2, 0]) games = [...games, { ...nextGame(games, 3), winner }];
  expect([0, 1, 2].map((t) => record(games, t))).toEqual([{ wins: 3, losses: 1 }, { wins: 1, losses: 3 }, { wins: 2, losses: 2 }]);
  expect(record([{ a: 0, b: 1, winner: null }], 0)).toEqual({ wins: 0, losses: 0 });
});

it("안내 문자는 매치 상태에 맞춘다", () => {
  expect(noticeText({ ...match, status: "canceled" }, "https://x")).toContain("전액 돌려드려요");
  expect(noticeText({ ...match, status: "canceled", fee: 0 }, "https://x")).not.toContain("돌려");
  expect(noticeText({ ...match, status: "confirmed" }, "https://x")).toContain("확정됐어요");
  expect(smsLink("01012345678", "안녕 & 또")).toBe("sms:01012345678?&body=%EC%95%88%EB%85%95%20%26%20%EB%98%90");
});

it("신청한 사람의 레벨을 비율과 평균으로 보여 준다", () => {
  expect(levelShare([])).toBeNull();
  const r = levelShare([{ level: "rookie", division: 1, count: 1 }, { level: "starter", division: 2, count: 2 }, { level: "ace", division: 3, count: 1 }])!;
  expect(r.share.map((s) => s.percent)).toEqual([25, 50, 25, 0]);
  expect(r.average).toEqual({ level: "starter", division: 2 });
  expect(levelShare([{ level: "elite", division: 1, count: 3 }])!.average).toEqual({ level: "elite", division: 1 });
});

it("칭찬과 승패를 쌓는다", () => {
  const past = (praises: PastMatch["praises"], mvp = false) => ({ id: "a", starts_at: match.starts_at, place: "", wins: 2, losses: 1, mvp, praises }) as PastMatch;
  const four = [past({ shot: 2, again: 3 }, true), past({ pass: 3, shot: 1, manner: 4 }), past({}), past({})];
  const r = sumUp(four);
  expect([r.played, r.mvps, r.winRate, r.praises, r.stats]).toEqual([4, 1, null, 13, [3, 0, 3, 0, 0]]);
  expect(r.hearts[0]).toEqual({ key: "manner", count: 4 });
  expect(sumUp([...four, past({})]).winRate).toBe(67);
  expect([playStyle(r.stats), playStyle([1, 1, 1, 1, 0])]).toEqual(["외곽 슈터", null]);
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
