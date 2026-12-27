// 시즌 1 사전등록. 매치가 열리면 운영자가 문자로 알린다.
import type { LevelStep } from "./card";
import { ensureAnonymousSession, getSupabase } from "./supabase";

export const TIMES = { weeknight: "평일 저녁", sat_day: "토요일 낮", sat_night: "토요일 저녁", sun_day: "일요일 낮", sun_night: "일요일 저녁" } as const;
/** 서울 25개 구를 가까운 곳끼리 묶었다. */
export const AREAS = {
  southeast: "강남, 서초, 송파, 강동",
  southwest: "영등포, 양천, 강서, 구로, 금천, 동작, 관악",
  west: "마포, 서대문, 은평",
  center: "종로, 중구, 용산",
  east: "성동, 광진, 동대문, 중랑",
  north: "성북, 강북, 도봉, 노원",
} as const;
export type TimeKey = keyof typeof TIMES;
export type AreaKey = keyof typeof AREAS;
export interface Early {
  phone: string;
  times: TimeKey[];
  areas: AreaKey[];
}
/** friends: 부른 친구 수, by: 부른 사람의 번호 */
export type EarlyRow = Early & { id: string; created_at: string; level: LevelStep | null; friends?: number; by?: string | null };
export interface EarlyHome {
  /** 20명이 되기 전에는 null */
  count: number | null;
  mine: Early | null;
  /** 친구 초대 이벤트가 열려 있는지 */
  event?: boolean;
  /** 내 초대 링크에 붙는 코드 */
  code?: string | null;
  /** 친구를 불러서 받은 쿠폰 수 (쓴 것까지) */
  friends?: number;
  /** 지금 쓸 수 있는 쿠폰 수 */
  coupons?: number;
}

/** 금액과 장수, 기한은 20270110000000_early.sql과 같아야 한다. */
export const COUPON = { amount: "2,000원", max: 5, until: "3월 31일" } as const;
export const COUPON_RULE = `최대 ${COUPON.max}장, 매치마다 한 장씩, ${COUPON.until}까지`;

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

/** 첫 매치를 열기로 한 때가 지나면 날짜를 말하지 않는다. */
export const seasonText = (now: number) =>
  now < Date.parse("2027-01-21T00:00:00+09:00") ? "1월 중순, 서울 체육관에서 첫 매치가 열려요" : "서울 체육관에서 5대5로 뛰어요";

const inOrder = <K extends string>(names: Record<K, string>, keys: K[]) => (Object.keys(names) as K[]).filter((k) => keys.includes(k));
export const timesText = (keys: TimeKey[]) => inOrder(TIMES, keys).map((k) => TIMES[k]).join(", ");
/** 줄여서: "마포 쪽, 성동 쪽" */
export const areasText = (keys: AreaKey[]) => inOrder(AREAS, keys).map((k) => `${AREAS[k].split(",")[0]} 쪽`).join(", ");

export function countBy<K extends string>(names: Record<K, string>, rows: K[][]): { key: K; name: string; count: number }[] {
  return (Object.keys(names) as K[])
    .map((key) => ({ key, name: names[key], count: rows.filter((r) => r.includes(key)).length }))
    .sort((a, b) => b.count - a.count);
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
  await rpc<null>("save_early", { p_phone: e.phone, p_times: e.times, p_areas: e.areas, ...(code && { p_code: code }) });
  try {
    localStorage.removeItem(INVITE_KEY);
  } catch {}
}
export const leaveEarly = () => rpc<null>("leave_early");
