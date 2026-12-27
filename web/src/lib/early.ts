// 시즌 1 사전등록. 매치가 열리면 운영자가 문자로 알린다.
import type { LevelStep } from "./card";
import { ensureAnonymousSession, getSupabase } from "./supabase";

export const TIMES = { weeknight: "평일 저녁", sat_day: "토요일 낮", sat_night: "토요일 저녁", sun_day: "일요일 낮", sun_night: "일요일 저녁" } as const;
/** 서울 5권역, 경기 4권역, 인천, 그 외. 키는 20270110000000_early.sql과 같아야 한다. */
export const AREAS = {
  center: { group: "서울", name: "도심권", places: "종로, 중구, 용산" },
  northeast: { group: "서울", name: "동북권", places: "성동, 광진, 동대문, 중랑, 성북, 강북, 도봉, 노원" },
  west: { group: "서울", name: "서북권", places: "마포, 서대문, 은평" },
  southwest: { group: "서울", name: "서남권", places: "영등포, 양천, 강서, 구로, 금천, 동작, 관악" },
  southeast: { group: "서울", name: "동남권", places: "강남, 서초, 송파, 강동" },
  gg_north: { group: "경기", name: "북부", places: "고양, 파주, 의정부, 양주, 동두천, 포천, 연천" },
  gg_west: { group: "경기", name: "서부", places: "부천, 광명, 시흥, 안산, 김포" },
  gg_east: { group: "경기", name: "동부", places: "구리, 남양주, 하남, 광주, 이천, 여주, 양평, 가평" },
  gg_south: { group: "경기", name: "남부", places: "수원, 성남, 용인, 안양, 과천, 군포, 의왕, 화성, 오산, 평택, 안성" },
  incheon: { group: "인천과 그 외", name: "인천", places: "" },
  other: { group: "인천과 그 외", name: "그 외 지역", places: "" },
} as const;
export type TimeKey = keyof typeof TIMES;
export type AreaKey = keyof typeof AREAS;
export const AREA_KEYS = Object.keys(AREAS) as AreaKey[];
export const AREA_GROUPS = [...new Set(AREA_KEYS.map((k) => AREAS[k].group))];
/** "서울 서북권", "경기 남부", "인천" */
export const AREA_NAMES = Object.fromEntries(AREA_KEYS.map((k) => [k, AREAS[k].places ? `${AREAS[k].group} ${AREAS[k].name}` : AREAS[k].name])) as Record<AreaKey, string>;
/** 시군구가 들어 있는 권역. 서울, 경기, 인천이 아니면 그 외 지역 */
export function areaOf(sido: string, sigungu: string): AreaKey {
  if (sido === "인천") return "incheon";
  return AREA_KEYS.find((k) => AREAS[k].group === sido && AREAS[k].places.split(", ").some((p) => [p, `${p}구`, `${p}시`, `${p}군`].includes(sigungu))) ?? "other";
}
export interface Early {
  phone: string;
  times: TimeKey[];
  areas: AreaKey[];
  /** 주로 뛰는 동네. 동네를 묻기 전에 등록한 사람은 null */
  sido: string | null;
  sigungu: string | null;
  /** 테스트 경기를 열면 먼저 연락받기 */
  test: boolean;
}
/** friends: 부른 친구 수, by: 부른 사람의 번호 */
export type EarlyRow = Early & { id: string; created_at: string; level: LevelStep | null; friends?: number; by?: string | null };
export interface EarlyHome {
  /** 20명이 되기 전에는 null */
  count: number | null;
  mine: Early | null;
  /** 선수 등록(농구 카드)을 했는지 */
  player?: boolean;
  /** 내 동네에 등록한 선수 수 */
  near?: number;
  /** 친구 초대 이벤트가 열려 있는지 */
  event?: boolean;
  /** 내 초대 링크에 붙는 코드 */
  code?: string | null;
  /** 친구를 불러서 받은 쿠폰 수 (쓴 것까지) */
  friends?: number;
  /** 지금 쓸 수 있는 쿠폰 수 */
  coupons?: number;
}

/** 선수 등록 화면. 사전등록 때 고른 동네를 미리 채운다. */
export const playerUrl = ({ sido, sigungu }: Pick<Early, "sido" | "sigungu">) => (sido && sigungu ? `/card/new?${new URLSearchParams({ sido, sigungu })}` : "/card/new");

/** 내 동네에 등록한 선수가 몇 명인지. 못 불러왔으면 수를 말하지 않는다. */
export const nearText = (sigungu: string, near?: number) =>
  near === undefined ? "선수로도 등록해 볼까요?" : near > 0 ? `${sigungu}에 선수 ${near}명이 있어요` : `${sigungu}의 첫 번째 선수가 되어 보세요`;

/** 금액과 장수, 기한은 20270110000000_early.sql과 같아야 한다. */
export const COUPON = { amount: "2,000원", max: 5, until: "3월 31일" } as const;
export const COUPON_RULE = `최대 ${COUPON.max}장, 매치마다 한 장씩, ${COUPON.until}까지`;

export interface Coupon {
  id: string;
  amount: number;
  expires_at: string;
  state: "free" | "used" | "expired";
  /** 이 쿠폰을 쓴 매치 */
  match_id: string | null;
  match_at: string | null;
}

const INVITE_KEY = "tapin.invite";
/** 친구 링크(/season?i=)로 들어왔으면 등록할 때까지 기억한다. */
export function keepInvite(search: string) {
  const code = new URLSearchParams(search).get("i");
  if (!code || !/^[0-9a-f]{10}$/.test(code)) return;
  try {
    localStorage.setItem(INVITE_KEY, code);
  } catch {}
}
function takeInvite(): string | null {
  try {
    return localStorage.getItem(INVITE_KEY);
  } catch {
    return null;
  }
}
export const inviteUrl = (origin: string, code?: string | null) => `${origin}/season${code ? `?i=${code}` : ""}`;

/** 시작하기로 한 달이 지나면 날짜를 말하지 않는다. */
export const seasonText = (now: number) =>
  now < Date.parse("2027-04-01T00:00:00+09:00") ? "3월, 많이 모인 동네부터 열려요" : "많이 모인 동네부터 열려요";
/** 2월 초 테스트 경기 전까지만 참가 여부를 묻는다. */
export const testOpen = (now: number) => now < Date.parse("2027-02-01T00:00:00+09:00");

const inOrder = <K extends string>(names: Record<K, string>, keys: K[]) => (Object.keys(names) as K[]).filter((k) => keys.includes(k));
export const timesText = (keys: TimeKey[]) => inOrder(TIMES, keys).map((k) => TIMES[k]).join(", ");
export const areasText = (keys: AreaKey[]) => inOrder(AREA_NAMES, keys).map((k) => AREA_NAMES[k]).join(", ");

export function countBy<K extends string>(names: Record<K, string>, rows: K[][]): { key: K; name: string; count: number }[] {
  return (Object.keys(names) as K[])
    .map((key) => ({ key, name: names[key], count: rows.filter((r) => r.includes(key)).length }))
    .sort((a, b) => b.count - a.count);
}

/** 동네별로 많이 고른 시간. 아무도 고르지 않은 시간은 뺀다. */
export function topTimes(rows: Pick<Early, "times" | "sido" | "sigungu">[], sido: string, sigungu: string, max = 2) {
  const here = rows.filter((r) => r.sido === sido && r.sigungu === sigungu).map((r) => r.times);
  return countBy(TIMES, here).filter((t) => t.count > 0).slice(0, max);
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("no_supabase");
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export const loadEarly = (): Promise<EarlyHome> => (getSupabase() ? rpc("early_home") : Promise.resolve({ count: null, mine: null }));
export async function saveEarly(e: Early): Promise<void> {
  await ensureAnonymousSession();
  const code = takeInvite();
  await rpc<null>("save_early", { p_phone: e.phone, p_times: e.times, p_areas: e.areas, p_sido: e.sido, p_sigungu: e.sigungu, p_test: e.test, ...(code && { p_code: code }) });
  try {
    localStorage.removeItem(INVITE_KEY);
  } catch {}
}
/** 처음 온 사람에게 계정을 만들지 않도록, 이미 기록이 있는 브라우저에서만 묻는다. */
export async function loadCoupons(): Promise<Coupon[]> {
  const supabase = getSupabase();
  if (!supabase || !(await supabase.auth.getSession()).data.session) return [];
  return rpc("my_coupons");
}
export const leaveEarly = () => rpc<null>("leave_early");
