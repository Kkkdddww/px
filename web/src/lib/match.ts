// 매치: 목록, 신청, 끝난 뒤 투표, 프로필. SQL: 20270105000000_matches.sql
import { fixLevels, LEVEL_LABEL, LEVEL_STEPS, levelIndex, type Division, type Level, type LevelStep } from "./card";
import type { Shape } from "./draw";
import { areaOf, type Early } from "./early";
import { holidayOf } from "./holidays";
import type { DayRow } from "./records";
import { ensureAnonymousSession, getSupabase } from "./supabase";

export type MatchStatus = "open" | "confirmed" | "done" | "canceled";
export type MatchLevel = "any" | "rookie" | "starter" | "ace";
export type Gender = "all" | "female" | "male";

/** 사전등록과 매치 신청을 할 수 있는 나이. 만 19세 미만은 보호자 허락도 받는다. */
export const MIN_AGE = 16;

export interface Venue {
  id: string;
  name: string;
  /** 영등포구 */
  area: string;
  address: string;
  photo_url: string | null;
  /** 28m × 15m */
  size: string;
  facilities: Facility[];
  /** 가는 길, 주차 */
  guide: string;
}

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
  venue: Venue | null;
}

export interface LevelCount {
  level: Level;
  division: Division;
  count: number;
}
export interface MyMatch extends Match {
  /** 신청한 사람 중 레벨을 아는 사람들 */
  levels: LevelCount[];
  /** 지금 신청하면 쿠폰으로 깎이는 돈 */
  coupon?: number;
  me: {
    name: string;
    status: "waiting" | "sent" | "paid" | "refund";
    hold_until: string | null;
    attended: boolean;
    /** 신청할 때 쿠폰으로 깎은 돈 */
    discount?: number;
    account: { bank: string; number: string; holder: string } | null;
  } | null;
}

export interface AfterMatch {
  match: Match;
  /** 투표가 끝났는지 (매치가 끝나고 24시간) */
  closed: boolean;
  wins: number;
  losses: number;
  /** 뛴 경기 수. 비긴 경기도 센다 */
  played?: number;
  /** 내 팀과 조끼 번호. 번호를 나누지 않은 픽업에는 없다 */
  team?: number | null;
  no?: number | null;
  people: { id: string; name: string; team?: number | null; no?: number | null }[];
  vote: { mvp: string | null; shape?: unknown; praises: Record<string, PraiseKey[]> } | null;
  nth: number;
  /** 내가 받은 칭찬. 투표가 끝나야 나온다. */
  praises: Praises | null;
  mvp: string[] | null;
  /** 내가 원픽이다 */
  star?: boolean;
}

/** 아래쪽 여섯은 20270114000000_records.sql을 실행한 뒤에 나온다 */
export interface PastMatch {
  id: string;
  starts_at: string;
  place: string;
  wins: number;
  losses: number;
  /** 원픽 */
  mvp: boolean;
  praises: Praises;
  team?: number | null;
  no?: number | null;
  /** 그날 기록. 매니저가 적지 않은 픽업에는 없다 */
  day?: DayRow | null;
  can_vote?: boolean;
  voted?: boolean;
  /** 원픽일 때 받은 원 */
  circles?: { team: number | null; shape: unknown }[] | null;
}
export const INTRO_POSITIONS = { guard: "가드", forward: "포워드", center: "센터" } as const;
export type IntroPosition = keyof typeof INTRO_POSITIONS;
export interface Intro {
  name: string | null;
  position: IntroPosition | null;
  level: Level | null;
  division: Division | null;
}

export interface Profile {
  name: string | null;
  level: { level: Level; division: Division } | null;
  /** 처음 로그인할 때 답한 것 */
  intro?: Intro | null;
  upcoming: (Match & { my_status: "waiting" | "sent" | "paid" })[];
  past: PastMatch[];
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase()!.rpc(name, args);
  if (error) throw new Error(error.message);
  return fixLevels(data as T);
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
/** 돈을 보내기 전에 쿠폰을 쓰거나 뺀다. 낼 돈은 fee - me.discount */
export const setMatchCoupon = (id: string, use: boolean) => rpc<MyMatch>("match_coupon", { p_id: id, p_use: use });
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
/** 원픽으로 고른 상대 팀 사람과 손으로 그린 원, 우리 팀에게 남긴 한마디. 다시 보내면 통째로 바뀐다. */
export const sendPick = (id: string, target: string | null, shape: Shape | null, praises: Record<string, PraiseKey[]>) =>
  rpc<null>("match_pick", { p_id: id, p_target: target, p_shape: shape, p_praises: praises });

/** 처음 온 사람에게 계정을 만들지 않도록, 이미 기록이 있을 수 있는 브라우저에서만 묻는다. */
export async function loadProfile(): Promise<Profile | null> {
  const supabase = getSupabase();
  if (!supabase || !(await supabase.auth.getSession()).data.session) return null;
  return rpc("my_profile");
}

export const introNeeded = () => rpc<boolean>("intro_needed");
export const saveIntro = (i: Intro) => rpc<null>("save_intro", { p_name: i.name, p_position: i.position, p_level: i.level, p_division: i.division });

// ───────────── 체육관 정보 ─────────────

export const FACILITIES = {
  parking_free: "무료 주차",
  parking_paid: "유료 주차",
  no_parking: "주차 안 돼요",
  shower: "샤워실",
  toilet: "화장실",
  changing: "탈의실",
  locker: "사물함",
  water: "정수기",
  drinks: "음료 판매",
  shoes: "농구화 대여",
  ball: "농구공 있음",
  cooling: "냉난방",
} as const;
export type Facility = keyof typeof FACILITIES;

/** 신청한 사람들의 평균 레벨. 아는 사람이 없으면 null */
export function averageLevel(rows: LevelCount[]): LevelStep | null {
  const total = rows.reduce((a, r) => a + r.count, 0);
  if (!total) return null;
  const { level, division } = LEVEL_STEPS[Math.round(rows.reduce((a, r) => a + levelIndex(r) * r.count, 0) / total)];
  return { level, division };
}

// ───────────── 칭찬 ─────────────

/** 앞의 다섯은 능력치(슛, 드리블, 패스, 수비, 체력)로 쌓인다. 순서는 card.ts의 STATS와 같다. */
export const SKILL_PRAISES = ["shot", "dribble", "pass", "defense", "stamina"] as const;
export const HEART_PRAISES = ["again", "manner", "mood", "unselfish", "care"] as const;
export type PraiseKey = (typeof SKILL_PRAISES)[number] | (typeof HEART_PRAISES)[number];
export type Praises = Partial<Record<PraiseKey, number>>;
export const PRAISE_TEXT: Record<PraiseKey, string> = {
  shot: "슛이 좋아요",
  dribble: "드리블이 좋아요",
  pass: "패스를 잘 줘요",
  defense: "수비를 잘해요",
  stamina: "끝까지 뛰어요",
  again: "또 같이 뛰고 싶어요",
  manner: "매너가 좋아요",
  mood: "분위기를 좋게 만들어요",
  unselfish: "욕심내지 않아요",
  care: "처음 온 사람을 챙겨요",
};
/** "우리 팀이 본 나는" 다음에 오는 말과, 횟수 앞에 붙는 짧은 이름 */
export const PRAISE_WHO: Record<PraiseKey, [who: string, short: string]> = {
  shot: ["슛이 좋은 사람", "슛"],
  dribble: ["드리블이 좋은 사람", "드리블"],
  pass: ["패스가 좋은 사람", "패스"],
  defense: ["수비가 단단한 사람", "수비"],
  stamina: ["끝까지 뛰는 사람", "체력"],
  again: ["또 같이 뛰고 싶은 사람", "또 같이"],
  manner: ["매너가 좋은 사람", "매너"],
  mood: ["분위기를 살리는 사람", "분위기"],
  unselfish: ["욕심내지 않는 사람", "양보"],
  care: ["처음 온 사람을 챙기는 사람", "챙김"],
};

/** 지난 매치를 시즌별로 묶는다. 최근 시즌부터 */
export function bySeason(past: PastMatch[]) {
  const seasons = new Map<string, { name: string; from: number; past: PastMatch[] }>();
  for (const m of past) {
    const { name, from } = seasonOf(m.starts_at);
    if (!seasons.has(name)) seasons.set(name, { name, from, past: [] });
    seasons.get(name)!.past.push(m);
  }
  return [...seasons.values()].sort((a, b) => b.from - a.from);
}

const COUNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 4, "명" → "네 명", 12, "명" → "12명" */
export const countText = (n: number, unit: string) => (COUNT[n] ? `${COUNT[n]} ${unit}` : `${n}${unit}`);
/** 3 → "세 번", 12 → "12번" */
export const timesText = (n: number) => countText(n, "번");
/** "세 번 이기고 한 번 졌어요" */
export function recordText(wins: number, losses: number): string {
  if (!wins && !losses) return "잘 뛰었어요";
  if (!losses) return wins === 1 ? "이겼어요" : `${timesText(wins)} 모두 이겼어요`;
  if (!wins) return `${timesText(losses)} 졌지만 잘 뛰었어요`;
  return `${timesText(wins)} 이기고 ${timesText(losses)} 졌어요`;
}

/** 석 달짜리 시즌. 12~2월은 12월이 있는 해의 겨울 시즌 */
export function seasonOf(at: string | number) {
  const d = kst(at);
  const month = d.getUTCMonth();
  const q = Math.floor(((month + 1) % 12) / 3); // 겨울 0, 봄 1, 여름 2, 가을 3
  const year = d.getUTCFullYear() - (q === 0 && month < 2 ? 1 : 0);
  const first = q === 0 ? 11 : q * 3 - 1;
  const from = Date.UTC(year, first, 1) - 9 * 3600_000;
  const to = Date.UTC(year, first + 3, 1) - 9 * 3600_000;
  const dot = (t: number) => dayKey(t).replaceAll("-", ".");
  const word = ["겨울", "봄", "여름", "가을"][q];
  return { name: `${year} ${word} 시즌`, word, from, to, range: `${dot(from)} – ${dot(to - 1)}` };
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
/** 1월 9일 */
export const monthDay = (at: string | number) => shortDay(at).split(" ").slice(0, 2).join(" ");
export const longDay = (at: string | number) => `${shortDay(at)}요일`;
export const weekdayOf = (at: string | number) => WEEK[kst(at).getUTCDay()];

/** "2027-02-20" → "토요일", 공휴일은 이름으로 "삼일절" */
export const dayName = (key: string) => holidayOf(key) ?? `${weekdayOf(key)}요일`;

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
  rookie: LEVEL_LABEL.rookie,
  starter: LEVEL_LABEL.starter,
  ace: LEVEL_LABEL.ace,
};
export const GENDERS: Record<Gender, string> = { all: "남녀 모두", female: "여자", male: "남자" };

/** 온 사람 수로 나눌 팀 수. 18명이 여섯 명씩 세 팀이 기본이다. 한 팀이 다섯 명은 돼야 5대5를 해서 세 팀은 15명부터다. */
export const teamCount = (people: number) => (people < 15 ? 2 : people < 24 ? 3 : 4);
/** 12명까지 모으는 픽업은 반코트에서 3대3을 한다 */
export const isThree = (capacity: number) => capacity <= 12;
/** 3대3은 세 명이 한 팀이다. 12명이 네 팀이고, 9명에서 11명이면 세 팀이다. */
export const threeTeams = (people: number) => Math.min(4, Math.max(2, Math.floor(people / 3)));
/** 자리가 다 찼을 때 팀마다 몇 명인지. 18 → [6, 6, 6], 12 → [3, 3, 3, 3] */
export function teamSizes(capacity: number): number[] {
  const teams = isThree(capacity) ? threeTeams(capacity) : teamCount(capacity);
  return Array.from({ length: teams }, (_, i) => Math.floor(capacity / teams) + (i < capacity % teams ? 1 : 0));
}
/** "영등포구 5대5" */
export const gameText = (m: Pick<Match, "area" | "capacity">) => `${m.area} ${isThree(m.capacity) ? "3대3" : "5대5"}`;
/** "세 팀이 돌아가며 2시간". 두 팀이면 쉬는 팀이 없다 */
export function playText({ capacity, minutes }: Pick<Match, "capacity" | "minutes">): string {
  const teams = teamSizes(capacity).length;
  return `${countText(teams, "팀")}이 ${teams > 2 ? "돌아가며 " : ""}${lengthText(minutes)}`;
}
/** "누구나", "여자 누구나", "루키" */
export const whoText = (m: Pick<Match, "level" | "gender">) => `${m.gender === "all" ? "" : `${GENDERS[m.gender]} `}${MATCH_LEVELS[m.level]}`;

/** 이때까지 취소하면 전액 돌려받는다 (매치 2일 전) */
export const refundUntil = (m: Pick<Match, "starts_at">) => Date.parse(m.starts_at) - 2 * 86400_000;
export const canRefund = (m: Pick<Match, "starts_at">, now: number) => now <= refundUntil(m);

// ───────────── 지역 ─────────────

export const CITIES = ["서울", "경기", "인천"];
const FAR = /^(부산|대구|대전|울산|세종|강원|제주|광주광역|충[청북남]|전[라북남]|경[상북남])/;
/** 픽업이 열리는 큰 지역. 주소의 첫 낱말로 알고, 적혀 있지 않으면 구나 시 이름으로 찾는다 */
export function cityOf({ area, venue }: Pick<Match, "area" | "venue">): string {
  const said = [venue?.address ?? "", area].map((t) => t.trim());
  const city = said.map((t) => CITIES.find((c) => t.startsWith(c))).find(Boolean);
  if (city) return city;
  return (!said.some((t) => FAR.test(t)) && ["서울", "경기"].find((c) => areaOf(`${c} ${area}`) !== "other")) || "그 외";
}
/** 픽업 알림을 켤 때 고른 동네인지. 지도로 고르기 전에 켠 사람은 권역으로 본다 */
export function isNear(m: Pick<Match, "area" | "venue">, { places = [], areas }: Pick<Early, "places" | "areas">): boolean {
  const city = cityOf(m);
  if (!places.length) return areas.includes(areaOf(`${city} ${m.area}`));
  return places.some((id) => id.startsWith(`${city} `) && m.area.split(" ").some((word) => id.split(" ").includes(word)));
}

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
  match_not_found: "없는 픽업이에요",
  match_closed: "신청이 끝난 픽업이에요",
  match_full: "자리가 다 찼어요",
  already_joined: "이미 신청한 번호예요",
  no_account: "아직 입금받을 계좌가 없어요",
  hold_expired: "입금 기한이 지났어요. 다시 신청해 주세요.",
  no_coupon: "쓸 수 있는 쿠폰이 없어요",
  vote_closed: "투표가 끝났어요",
  invalid_vote: "명단이 바뀌었어요. 새로고침하고 다시 뽑아 주세요.",
  venue_required: "먼저 체육관을 정해 주세요",
  past_time: "이미 지난 시간이에요",
  too_small: "이미 신청한 사람보다 인원이 적어요",
  fee_locked: "신청한 사람이 있어서 참가비는 바꿀 수 없어요",
  too_early: "픽업이 시작한 뒤에 끝낼 수 있어요",
  nobody_attended: "온 사람을 먼저 체크해 주세요",
  not_enough_matches: "3번 뛴 뒤부터 맞출 수 있어요",
  no_profile: "사이트로 신청한 적이 없는 사람이에요",
  link_not_found: "열 수 없는 링크예요. 운영진에게 새 링크를 받아 주세요.",
  manager_closed: "기록할 수 있는 시간이 지났어요. 운영진에게 말해 주세요.",
  changed_elsewhere: "다른 폰에서 먼저 적었어요. 새로고침해 주세요.",
  invalid_record: "기록이 너무 커서 저장하지 못했어요",
};
export function errorText(e: unknown): string {
  const code = e instanceof Error ? e.message : "";
  return ERRORS[code] ?? "저장하지 못했어요. 다시 시도해 주세요.";
}
