// 매치: 목록, 신청, 끝난 뒤 투표, 프로필. SQL: 20270105000000_matches.sql
import { LEVEL_INFO, type Division, type Level } from "./card";
import { ensureAnonymousSession, getSupabase } from "./supabase";

export type MatchStatus = "open" | "confirmed" | "done" | "canceled";
export type MatchLevel = "any" | "beginner" | "amateur" | "semipro";
export type Gender = "all" | "female" | "male";

export interface Match {
  id: string;
  /** ISO 시각 */
  starts_at: string;
  minutes: number;
  fee: number;
  capacity: number;
  min_paid: number;
  level: MatchLevel;
  gender: Gender;
  note: string;
  status: MatchStatus;
  /** 영등포구 */
  area: string;
  left: number;
  /** 아직 장소를 정하지 않았으면 null */
  venue: { id: string; name: string; address: string; photo_url: string | null } | null;
}

export interface MyMatch extends Match {
  me: {
    name: string;
    status: "waiting" | "sent" | "paid" | "refund";
    hold_until: string | null;
    attended: boolean;
    account: { bank: string; number: string; holder: string } | null;
  } | null;
}

export interface AfterMatch {
  match: Match;
  /** 투표가 끝났는지 (매치가 끝나고 24시간) */
  closed: boolean;
  wins: number;
  losses: number;
  people: { id: string; name: string }[];
  vote: { mvp: string | null; likes: string[] } | null;
  nth: number;
  likes: number | null;
  mvp: string[] | null;
}

export interface Profile {
  name: string | null;
  level: { level: Level; division: Division } | null;
  played: number;
  /** 5번 뛰기 전에는 null */
  win_rate: number | null;
  mvps: number;
  likes: number;
  upcoming: (Match & { my_status: "waiting" | "sent" | "paid" })[];
  past: { id: string; starts_at: string; place: string; wins: number; losses: number; mvp: boolean }[];
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase()!.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** 연습 모드(Supabase 없음)에서는 매치를 지어내지 않고 비워 둔다. */
export async function loadMatches(): Promise<(Match & { joined: boolean })[]> {
  return getSupabase() ? rpc("match_list") : [];
}
export async function loadMatch(id: string): Promise<MyMatch | null> {
  return getSupabase() ? rpc("match_detail", { p_id: id }) : null;
}
export async function applyMatch(id: string, name: string, phone: string): Promise<MyMatch> {
  await ensureAnonymousSession();
  return rpc("match_apply", { p_id: id, p_name: name, p_phone: phone });
}
export const markSent = (id: string) => rpc<MyMatch>("match_sent", { p_id: id });
export const leaveMatch = (id: string) => rpc<MyMatch>("match_leave", { p_id: id });

/** 문자로 받은 개인 링크(?t=)로 들어오면 그 기록을 이 브라우저로 옮긴다. */
export async function claimMatch(token: string): Promise<string> {
  await ensureAnonymousSession();
  return rpc("match_claim", { p_token: token });
}
export async function loadAfter(id: string): Promise<AfterMatch> {
  const supabase = getSupabase();
  if (!supabase || !(await supabase.auth.getSession()).data.session) throw new Error("not_attended");
  return rpc("match_after", { p_id: id });
}
export const sendVote = (id: string, mvp: string | null, likes: string[]) =>
  rpc<null>("match_vote", { p_id: id, p_mvp: mvp, p_likes: likes });

/** 처음 온 사람에게 계정을 만들지 않도록, 이미 기록이 있을 수 있는 브라우저에서만 묻는다. */
export async function loadProfile(): Promise<Profile | null> {
  const supabase = getSupabase();
  if (!supabase || !(await supabase.auth.getSession()).data.session) return null;
  return rpc("my_profile");
}

// ───────────── 글자로 바꾸기 (시각은 모두 한국 시간) ─────────────

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
/** 한국 시간으로 읽으려고 9시간 옮긴 날짜. getUTC*로만 읽는다. */
const kst = (at: string | number) => new Date(new Date(at).getTime() + 9 * 3600_000);

/** "2027-01-23" */
export const dayKey = (at: string | number) => kst(at).toISOString().slice(0, 10);
/** "18:00" */
export const clock = (at: string | number) => kst(at).toISOString().slice(11, 16);
/** "1월 23일 토" */
export function shortDay(at: string | number): string {
  const d = kst(at);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${WEEK[d.getUTCDay()]}`;
}
export const longDay = (at: string | number) => `${shortDay(at)}요일`;
export const weekdayOf = (at: string | number) => WEEK[kst(at).getUTCDay()];

/** "18:00" → "저녁 6시", "10:30" → "오전 10시 30분" */
export function timeText(at: string | number): string {
  const [h, m] = clock(at).split(":").map(Number);
  const part = h < 12 ? "오전" : h < 18 ? "오후" : "저녁";
  return `${part} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`;
}

/** 자리를 맡아 두는 시각: "오늘 밤 12시까지", "내일 오후 12시까지" */
export function holdText(until: string, now: number): string {
  const last = new Date(until).getTime();
  const diff = Math.round((Date.parse(dayKey(last - 1)) - Date.parse(dayKey(now))) / 86400_000);
  const day = diff <= 0 ? "오늘" : diff === 1 ? "내일" : shortDay(last - 1);
  return `${day} ${clock(last) === "00:00" ? "밤 12시" : timeText(last)}까지`;
}

/** 120 → "2시간", 90 → "1시간 30분" */
export function lengthText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  return [h && `${h}시간`, minutes % 60 && `${minutes % 60}분`].filter(Boolean).join(" ");
}
export const feeText = (fee: number) => (fee ? `${fee.toLocaleString("ko-KR")}원` : "무료");
export const placeText = (m: Pick<Match, "venue" | "area">) => m.venue?.name ?? `${m.area} 근처`;
export const MATCH_LEVELS: Record<MatchLevel, string> = {
  any: "누구나",
  beginner: LEVEL_INFO.beginner.label,
  amateur: LEVEL_INFO.amateur.label,
  semipro: LEVEL_INFO.semipro.label,
};
export const GENDERS: Record<Gender, string> = { all: "남녀 모두", female: "여자", male: "남자" };

/** 온 사람 수로 나눌 팀 수 (한 팀 5명쯤, 2~4팀) */
export const teamCount = (people: number) => Math.min(4, Math.max(2, Math.round(people / 5)));
const KOREAN_COUNT = ["", "한", "두", "세", "네"];
export const teamsText = (capacity: number) => `5대5, ${KOREAN_COUNT[teamCount(capacity)]} 팀`;

/** 전액 돌려받을 수 있는 때인지 (매치 2일 전까지) */
export const canRefund = (m: Pick<Match, "starts_at">, now: number) => now <= Date.parse(m.starts_at) - 2 * 86400_000;

/** 매치 목록 위에 놓을 날짜들 */
export const nextDays = (now: number, count = 14) => Array.from({ length: count }, (_, i) => now + i * 86400_000);

export const phoneDigits = (v: string) => v.replace(/\D/g, "").slice(0, 11);
/** "01012345678" → "010-1234-5678" */
export function phoneText(v: string): string {
  const d = phoneDigits(v);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, d.length - 4)}-${d.slice(-4)}`;
}

const ERRORS: Record<string, string> = {
  invalid_name: "이름을 확인해 주세요",
  invalid_phone: "휴대폰 번호를 확인해 주세요",
  match_not_found: "없는 매치예요",
  match_closed: "신청이 끝난 매치예요",
  match_full: "자리가 다 찼어요",
  already_joined: "이미 신청한 번호예요",
  no_account: "아직 입금받을 계좌가 없어요",
  hold_expired: "입금 기한이 지났어요. 다시 신청해 주세요.",
  vote_closed: "투표가 끝났어요",
  venue_required: "먼저 체육관을 정해 주세요",
  past_time: "이미 지난 시간이에요",
  too_small: "이미 신청한 사람보다 인원이 적어요",
  fee_locked: "신청한 사람이 있어서 참가비는 바꿀 수 없어요",
  too_early: "매치가 시작한 뒤에 끝낼 수 있어요",
  nobody_attended: "온 사람을 먼저 체크해 주세요",
  not_enough_matches: "3번 뛴 뒤부터 맞출 수 있어요",
  no_profile: "사이트로 신청한 적이 없는 사람이에요",
};
export function errorText(e: unknown): string {
  const code = e instanceof Error ? e.message : "";
  return ERRORS[code] ?? "저장하지 못했어요. 다시 시도해 주세요.";
}
