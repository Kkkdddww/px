import { getSupabase } from "./supabase";
import type { HeadcountBucket } from "./status";

export interface Court {
  id: string;
  slug: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  hoops: number;
  full_court: boolean;
  lights: boolean;
  lights_off: string | null;
  surface: string | null;
  open_hours: string | null;
  amenities: string[];
  vibe_tags: string[];
  is_sample: boolean;
}

export interface CourtLive {
  court_id: string;
  headcount: HeadcountBucket | null;
  reported_at: string | null;
  /** 최근 30분에 제보한 기기 수 */
  confirmations: number;
  /** 최근 30분 가중치 합 */
  confidence: number;
  conditions: string[];
  plans_by_hour: Record<string, number>;
  /** 빈 골대 다수 의견 (최근 30분). null = 답 없음 */
  free_hoop: boolean | null;
}

export interface CourtWithLive extends Court {
  live: CourtLive | null;
}

export type DataSource = "supabase" | "sample";

export async function loadCourts(): Promise<{ courts: CourtWithLive[]; source: DataSource }> {
  const supabase = getSupabase();
  if (!supabase) return { courts: sampleCourts(new Date()), source: "sample" };

  const [courtsRes, liveRes] = await Promise.all([
    supabase.from("courts").select("*"),
    supabase.rpc("court_live"),
  ]);
  if (courtsRes.error) throw new Error(`courts: ${courtsRes.error.message}`);
  // 현황 함수가 실패해도 코트 위치는 보여준다 (모두 "정보 없음").
  if (liveRes.error) console.warn("court_live 실패:", liveRes.error.message);

  const live = new Map<string, CourtLive>(((liveRes.data ?? []) as CourtLive[]).map((l) => [l.court_id, l]));
  return {
    courts: (courtsRes.data as Court[]).map((c) => ({ ...c, live: live.get(c.id) ?? null })),
    source: "supabase",
  };
}

/** Supabase를 연결하기 전 화면 확인용. 실제 코트가 아니다. */
export function sampleCourts(now: Date): CourtWithLive[] {
  const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();
  const base = {
    address: "동대문구 (샘플)",
    surface: "우레탄",
    open_hours: "24시간",
    amenities: [] as string[],
    vibe_tags: [] as string[],
    is_sample: true,
  };
  const live = (
    id: string,
    headcount: HeadcountBucket | null,
    minutesAgo: number | null,
    plans: Record<string, number> = {},
    confirmations = 1,
    confidence = 1,
  ): CourtLive => ({
    court_id: id,
    headcount,
    reported_at: minutesAgo === null ? null : ago(minutesAgo),
    confirmations: headcount ? confirmations : 0,
    confidence: headcount ? confidence : 0,
    conditions: [],
    plans_by_hour: plans,
    free_hoop: id === "s2" ? true : null,
  });

  return [
    { ...base, id: "s1", slug: "sample-1", name: "샘플 코트 1", lat: 37.5968, lng: 127.056, hoops: 2, full_court: false, lights: true, lights_off: "22:00", vibe_tags: ["즐겜"], live: live("s1", "4-5", 8, { 18: 2, 19: 4, 20: 3 }, 3, 2.4) },
    { ...base, id: "s2", slug: "sample-2", name: "샘플 코트 2", lat: 37.599, lng: 127.06, hoops: 4, full_court: true, lights: true, lights_off: "23:00", live: live("s2", "6-10", 3, {}, 2, 2) },
    { ...base, id: "s3", slug: "sample-3", name: "샘플 코트 3", lat: 37.5935, lng: 127.0525, hoops: 1, full_court: false, lights: false, lights_off: null, live: live("s3", "2-3", 50) },
    { ...base, id: "s4", slug: "sample-4", name: "샘플 코트 4", lat: 37.5995, lng: 127.0505, hoops: 1, full_court: false, lights: true, lights_off: "21:00", live: live("s4", "10+", 12) },
    { ...base, id: "s5", slug: "sample-5", name: "샘플 코트 5", lat: 37.5945, lng: 127.061, hoops: 2, full_court: true, lights: true, lights_off: "22:00", live: live("s5", null, null, { 19: 4 }) },
  ];
}
