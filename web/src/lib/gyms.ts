// 코트 관리: 빌릴 체육관을 찾고, 연락하고, 약속을 적는다. 목록은 DB에만 있다 (이 저장소는 공개라서 이름과 번호를 적지 않는다).
import { clock, feeText, shortDay } from "./match";

export const STAGES = { new: "연락 전", talk: "이야기 중", visit: "가 볼 곳", use: "쓰는 곳", no: "안 돼요" } as const;
export type Stage = keyof typeof STAGES;
export const HOWS = { call: "전화", text: "문자", mail: "메일", visit: "방문" } as const;
export type How = keyof typeof HOWS;
export const OWNERS = { private: "민간", public: "공공", school: "학교" } as const;
/** 직접 물어서 확인한 것 */
export type Sure = "paid" | "price" | "free" | "times";

export interface GymLog {
  id: string;
  how: How;
  said: string;
  at: string;
}
export interface Gym {
  id: string;
  name: string;
  region: string;
  area: string;
  address: string;
  owner: keyof typeof OWNERS;
  /** 5대5, 3대3을 할 수 있는지. 비었으면 모른다 */
  five: boolean | null;
  three: boolean | null;
  shape: string;
  /** 저녁이나 주말에 두 시간 빌리는 값 */
  price: number | null;
  price_text: string;
  /** 며칠 전까지 취소하면 모두 돌려받는지 */
  free_days: number | null;
  refund_text: string;
  book_text: string;
  /** 참가비를 받는 모임이 되는지 */
  paid: "ask" | "yes" | "no";
  paid_text: string;
  times: string;
  person: string;
  phone: string;
  url: string;
  checked_on: string | null;
  sure: Sure[];
  stage: Stage;
  next_on: string | null;
  venue_id: string | null;
  last: Omit<GymLog, "id"> | null;
}
export interface Costs {
  fee: number;
  manager: number;
}
/** 이 코트를 쓰는 다가오는 픽업. last_day는 무료로 취소할 수 있는 마지막 날 */
export interface Booking {
  match_id: string;
  gym_id: string;
  starts_at: string;
  capacity: number;
  paid: number;
  last_day: string | null;
}
export interface GymList {
  costs: Costs | null;
  courts: Gym[];
  bookings: Booking[];
}
export interface GymDetail {
  costs: Costs | null;
  court: Gym;
  bookings: Booking[];
  logs: GymLog[];
}
export type GymInput = Pick<Gym, "name" | "region" | "area" | "address" | "five" | "three" | "shape" | "phone" | "url">;
/** 연락 한 번. 비워 둔 조건은 고치지 않는다 */
export interface Contact {
  how: How;
  said: string;
  stage: Stage;
  next_on: string | null;
  person: string;
  paid: "yes" | "no" | null;
  price: number | null;
  free_days: number | null;
  times: string;
}

/** 대관료와 매니저비를 참가비로 내려면 몇 명이 와야 하는지 */
export const evenAt = (price: number | null, c: Costs | null) => (price === null || !c?.fee ? null : Math.ceil((price + c.manager) / c.fee));
/** 이 코트에서 여는 픽업의 정원. 5대5가 안 되면 12명이다 */
export const seats = (g: Pick<Gym, "five" | "three">) => (g.five === false || (g.five === null && g.three) ? 12 : 18);
/** 5대5도 안 되고, 열두 명이 3대3을 하기에도 좁은 곳 */
const small = (g: Pick<Gym, "five" | "three">) => g.five === false && g.three === false;
export function evenText(g: Gym, c: Costs | null): string | null {
  if (small(g)) return "12명은 좁아요";
  const n = evenAt(g.price, c);
  return n === null ? null : n > seats(g) ? `${seats(g)}명이 다 와도 손해` : `${n}명부터 본전`;
}
export const formText = (g: Pick<Gym, "five" | "three">) => [g.five && "5대5", g.three && "3대3"].filter(Boolean).join(", ") || (small(g) ? "작은 코트" : "농구 되는지 물어보기");

/** 먼저 연락할 순서: 민간, 공공, 손해 보는 곳, 참가비가 막혔거나 좁은 곳. 같은 줄에서는 자리가 많이 남는 곳부터이고, 농구가 되는지 모르면 뒤로 간다 */
export function rank(g: Gym, c: Costs | null): number {
  const n = evenAt(g.price, c);
  const left = n === null ? null : seats(g) - n;
  const group = g.paid === "no" || small(g) ? 4 : left !== null && left < 0 ? 3 : g.paid === "yes" ? 0 : g.owner === "private" ? 1 : 2;
  return group * 1000 + (left === null ? 500 : 100 - left) + (g.five || g.three ? 0 : 200) + (g.free_days === null ? 0.5 : 0);
}
export const inOrder = (gyms: Gym[], c: Costs | null) => [...gyms].sort((a, b) => rank(a, c) - rank(b, c) || a.name.localeCompare(b.name, "ko"));

export interface Filter {
  stage: Stage;
  form: "all" | "five" | "three";
  region: string;
  q: string;
}
/** 찾는 말이 있으면 단계와 상관없이 다 찾는다 */
export function pick(gyms: Gym[], f: Filter): Gym[] {
  const q = f.q.replace(/\s/g, "").toLowerCase();
  return gyms.filter(
    (g) =>
      (q ? `${g.name}${g.region}${g.area}${g.address}`.replace(/\s/g, "").toLowerCase().includes(q) : g.stage === f.stage) &&
      (f.form === "all" || g[f.form] === true) &&
      (!f.region || g.region === f.region),
  );
}

const DAY = 86400_000;
/** "2027-01-04"에서 며칠 뒤 */
export const plusDays = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
export const dayText = (day: string) => shortDay(`${day}T12:00:00+09:00`);
/** 날짜를 오늘과 견주어 읽는다: "오늘", "내일", "2일 지남", "1월 9일 토" */
export function whenDay(day: string, today: string): string {
  const n = Math.round((Date.parse(day) - Date.parse(today)) / DAY);
  return n < 0 ? `${-n}일 지남` : n === 0 ? "오늘" : n === 1 ? "내일" : dayText(day);
}
/** 연락하기로 한 날이 된 코트. 오래된 것부터 */
export const due = (gyms: Gym[], today: string) =>
  gyms.filter((g) => g.next_on && g.next_on <= today && g.stage !== "no").sort((a, b) => a.next_on!.localeCompare(b.next_on!));
/** 무료 취소가 사흘 안에 끝나는 픽업 */
export const closing = (bookings: Booking[], today: string) => bookings.filter((b) => b.last_day && b.last_day >= today && b.last_day <= plusDays(today, 2));
/** 무료 취소 마지막 날에 정원의 반이 입금하지 않았으면 취소한다 (18명이면 9명, 12명이면 6명) */
export const half = (capacity: number) => Math.ceil(capacity / 2);

/** 적힌 전화번호를 나눈다. 예약 사이트의 고객센터는 뒤로 보낸다 */
export function phones(text: string): { number: string; label: string; desk: boolean; mobile: boolean }[] {
  return text
    .split(/,\s*/)
    .map((t) => ({ number: t.match(/\d[\d-]{6,}\d/)?.[0] ?? "", label: t.trim() }))
    .filter((p) => p.number)
    .map((p) => ({ ...p, desk: p.label.includes("고객센터"), mobile: p.number.startsWith("010") }))
    .sort((a, b) => Number(a.desk) - Number(b.desk));
}

// ───────────── 연락할 때 쓰는 글 ─────────────

/** 전화로 물어볼 네 가지. 순서대로 묻고, 첫 번째가 안 되면 거기서 끝낸다 */
export const ASKS: Record<Sure, string> = {
  paid: "참가비를 받는 농구 모임도 대관할 수 있을까요?",
  price: "주말 저녁 2시간에 모두 얼마일까요?",
  free: "며칠 전까지 취소하면 전부 돌려받을 수 있을까요?",
  times: "매주 같은 시간에 비는 요일이 있을까요?",
};
export type Kind = "five" | "three";
const who = "안녕하세요. 농구 픽업게임을 여는 탭인이에요.";
export function firstText(kind: Kind, c: Costs | null): string {
  const people = kind === "five" ? "18명 (5대5, 세 팀이 번갈아 뛰어요)" : "12명 (3대3, 네 팀이 번갈아 뛰어요)";
  return [
    `${who} 대관을 여쭤보려고 연락드려요.`,
    "",
    `인원: ${people}`,
    "시간: 주말 저녁 2시간, 괜찮으면 매주",
    c?.fee ? `참가비: 한 사람에게 ${feeText(c.fee)}을 받아요` : "참가비를 받는 모임이에요",
    "진행: 매니저가 처음부터 끝까지 함께 있어요",
    "",
    ...Object.values(ASKS).map((q, i) => `${i + 1}. ${q}`),
    "",
    "편하실 때 답장 주시면 감사하겠습니다.",
    "www.gotapin.kr",
  ].join("\n");
}
export const nudgeText = () => `${who} 며칠 전에 대관을 여쭤봤어요. 참가비를 받는 농구 모임도 빌릴 수 있는지만 먼저 알려 주시면, 나머지는 전화로 여쭤볼게요. 감사합니다.`;
/** 확인한 것만 적어서 보내는 약속. 답장을 받아 두면 나중에 말이 달라지지 않는다 */
export function dealText(g: Gym): string {
  const lines = [
    g.sure.includes("paid") && g.paid === "yes" && "참가비를 받는 픽업게임으로 써요",
    g.sure.includes("times") && g.times && `시간: ${g.times}`,
    g.sure.includes("price") && g.price !== null && `대관료: 2시간 ${feeText(g.price)}`,
    g.sure.includes("free") && g.free_days !== null && `취소: ${g.free_days ? `${g.free_days}일 전까지` : "당일에도"} 모두 돌려받아요`,
  ].filter(Boolean);
  return [`${who} 말씀해 주신 내용을 정리했어요.`, "", ...lines.map((l) => `- ${l}`), "", "맞는지 확인하고 답장 부탁드려요. 다르면 편하게 고쳐 주세요. 감사합니다."].join("\n");
}
/** 약속을 정리해서 보낼 만큼 확인했는지 */
export const canDeal = (g: Gym) => g.paid === "yes" && (["paid", "price", "free"] as const).every((k) => g.sure.includes(k));
export const bookingText = (b: Booking) => `${shortDay(b.starts_at)} ${clock(b.starts_at)}`;
