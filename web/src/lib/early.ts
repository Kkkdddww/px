// 시즌 1 사전등록. 매치가 열리면 운영자가 문자로 알린다.
import type { LevelStep } from "./card";
import { ensureAnonymousSession, getSupabase } from "./supabase";

export const TIMES = { weekday: "평일 낮", weeknight: "평일 저녁", sat_day: "토요일 낮", sat_night: "토요일 저녁", sun_day: "일요일 낮", sun_night: "일요일 저녁" } as const;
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
export interface Early {
  phone: string;
  times: TimeKey[];
  /** places에서 구한 권역. 지도로 고르기 전에 등록한 사람은 이것만 있다. */
  areas: AreaKey[];
  /** 뛰러 갈 수 있는 구와 시 (places.data.ts의 id) */
  places?: string[];
}

/** "서울 노원구" → "노원구", "경기 용인시 수지구" → "용인시 수지구" */
export const placeName = (id: string) => id.slice(id.indexOf(" ") + 1);
/** 구나 시가 들어 있는 권역. 서울, 경기, 인천이 아니면 그 외 지역 */
export function areaOf(id: string): AreaKey {
  const [sido, name] = id.split(" ");
  if (sido === "인천") return "incheon";
  return AREA_KEYS.find((k) => AREAS[k].group === sido && AREAS[k].places.split(", ").some((p) => [p, `${p}구`, `${p}시`, `${p}군`].includes(name))) ?? "other";
}
export const areasOf = (places: string[]): AreaKey[] => AREA_KEYS.filter((k) => places.some((id) => areaOf(id) === k));
/** 갈 수 있는 곳을 짧게. 많으면 앞의 몇 곳만 적는다. */
export function whereText({ areas, places = [] }: Pick<Early, "areas" | "places">, max = 4): string {
  if (!places.length) return areasText(areas);
  const names = places.slice(0, max).map(placeName).join(", ");
  return places.length > max ? `${names} 외 ${places.length - max}곳` : names;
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
  /** 첫 매치를 올린 적이 있는지. 그 뒤에는 사전등록이 아니라 매치 알림이라고 부른다. */
  opened?: boolean;
}

/** 금액과 장수, 기한은 20270110000000_early.sql과 같아야 한다. */
export const COUPON = { amount: "2,000원", max: 5, until: "3월 31일" } as const;
export const COUPON_RULE = `최대 ${COUPON.max}장, 픽업마다 한 장씩, ${COUPON.until}까지`;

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

/** 지역을 고르고 알림을 켜러 갈 때 먼저 펼칠 지도 (places.data.ts의 PLACE_GROUPS) */
const MAP_OF: Partial<Record<string, string>> = { 서울: "seoul", 경기: "ggs", 인천: "incheon" };
/** 알림을 켜는 화면의 주소. 앞에서 고른 때와 지역을 가지고 간다. */
export function alarmUrl(city: string, times: TimeKey[] = []): string {
  const query = [times.length > 0 && `t=${times.join(",")}`, MAP_OF[city] && `g=${MAP_OF[city]}`].filter(Boolean).join("&");
  return `/season${query && `?${query}`}`;
}
/** alarmUrl이 가지고 온 것 */
export function askedOf(search: string): { times: TimeKey[]; group?: string } {
  const query = new URLSearchParams(search);
  const times = (query.get("t") ?? "").split(",");
  return { times: (Object.keys(TIMES) as TimeKey[]).filter((k) => times.includes(k)), group: query.get("g") ?? undefined };
}

export const inviteUrl = (origin: string, code?: string | null) => `${origin}/season${code ? `?i=${code}` : ""}`;

/** 시즌 1 일정. 바꾸면 invite_open()(20270112000000_schedule.sql)과 자주 묻는 질문도 함께 고친다. */
export type Phase = "early" | "test" | "open";
export const phaseOf = (now: number): Phase =>
  now < Date.parse("2027-02-01T00:00:00+09:00") ? "early" : now < Date.parse("2027-03-01T00:00:00+09:00") ? "test" : "open";
/** 첫 픽업을 올리기 전 첫 화면에 적는 말 */
export const PHASE_TEXT: Record<Phase, string> = {
  early: "2월 테스트, 3월 정식 오픈",
  test: "2월은 테스트, 3월에 정식으로 열어요",
  open: "첫 픽업을 준비하고 있어요",
};

const inOrder = <K extends string>(names: Record<K, string>, keys: K[]) => (Object.keys(names) as K[]).filter((k) => keys.includes(k));
export const timesText = (keys: TimeKey[]) => inOrder(TIMES, keys).map((k) => TIMES[k]).join(", ");
export const areasText = (keys: AreaKey[]) => inOrder(AREA_NAMES, keys).map((k) => AREA_NAMES[k]).join(", ");

export function countBy<K extends string>(names: Record<K, string>, rows: K[][]): { key: K; name: string; count: number }[] {
  return (Object.keys(names) as K[])
    .map((key) => ({ key, name: names[key], count: rows.filter((r) => r.includes(key)).length }))
    .sort((a, b) => b.count - a.count);
}

/** 갈 수 있다는 사람이 많은 구와 시부터. 그 사람들이 많이 고른 시간도 둘까지 함께 센다. */
export function topPlaces(rows: Pick<Early, "times" | "places">[]) {
  const here = new Map<string, TimeKey[][]>();
  for (const r of rows) for (const id of new Set(r.places)) here.set(id, [...(here.get(id) ?? []), r.times]);
  return [...here]
    .map(([id, times]) => ({ id, count: times.length, times: countBy(TIMES, times).filter((t) => t.count > 0).slice(0, 2) }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id, "ko"));
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("no_supabase");
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
export const loadEarly = (): Promise<EarlyHome> => (getSupabase() ? rpc("early_home") : Promise.resolve({ count: null, mine: null }));
export async function saveEarly(e: Pick<Early, "phone" | "times"> & { places: string[] }): Promise<void> {
  await ensureAnonymousSession();
  const code = takeInvite();
  await rpc<null>("save_early", { p_phone: e.phone, p_times: e.times, p_areas: areasOf(e.places), p_places: e.places, ...(code && { p_code: code }) });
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
