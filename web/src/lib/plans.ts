// "갈게요" (오늘 갈 예정). 기준 문서: docs/tapin-screens.md 2-1(오늘 예정), 3(시간 선택).
import type { CourtWithLive } from "./courts";
import { ensureAnonymousSession, getSupabase } from "./supabase";

const TZ = "Asia/Seoul";

/** 서울 기준 시(0~23). */
export function seoulHour(d: Date): number {
  return Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: TZ }).format(d));
}

/** 서울 기준 날짜 문자열 (YYYY-MM-DD). */
export function seoulDate(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

/** 오늘(서울) h시 정각. 서울은 서머타임이 없어 +09:00 고정. */
export function seoulHourToDate(now: Date, hour: number): Date {
  return new Date(`${seoulDate(now)}T${String(hour).padStart(2, "0")}:00:00+09:00`);
}

/** "22:00" → 22. 자정(00:00)은 24로 본다. */
export function lightsOffHour(lightsOff: string | null): number | null {
  if (!lightsOff) return null;
  const h = Number(lightsOff.slice(0, 2));
  if (Number.isNaN(h)) return null;
  return h === 0 ? 24 : h;
}

export interface ChartBar {
  hour: number;
  count: number;
  now: boolean;
  /** 소등 이후 */
  off: boolean;
}

/**
 * 오늘 예정 막대 7개. 저녁(17~23시)을 기본으로 보여주되,
 * 이른 시간에 열면 지금 시각부터 보이게 앞으로 당긴다.
 */
export function planChart(plansByHour: Record<string, number>, now: Date, lightsOff: string | null): ChartBar[] {
  const hour = seoulHour(now);
  const start = Math.min(Math.max(hour - 1, 6), 17);
  const off = lightsOffHour(lightsOff);
  return Array.from({ length: 7 }, (_, i) => {
    const h = start + i;
    return { hour: h, count: plansByHour[String(h)] ?? 0, now: h === hour, off: off !== null && h >= off };
  });
}

export interface TimeOption {
  label: string;
  at: Date;
  disabled: boolean;
}

/**
 * 시간 칩: 지금 가는 중 · 30분 후 · 1시간 후 / 다음 정시 4개.
 * 오늘(서울) 안의 시각만, 소등 이후는 비활성.
 */
export function timeOptions(now: Date, lightsOff: string | null): TimeOption[] {
  const off = lightsOffHour(lightsOff);
  const today = seoulDate(now);
  const isOff = (d: Date) => off !== null && (seoulDate(d) !== today || seoulHour(d) >= off);
  const rel = [
    { label: "지금 가는 중", at: now },
    { label: "30분 후", at: new Date(now.getTime() + 30 * 60_000) },
    { label: "1시간 후", at: new Date(now.getTime() + 60 * 60_000) },
  ].filter((o) => seoulDate(o.at) === today);

  const hour = seoulHour(now);
  const fixed = [];
  for (let h = hour + 1; h <= 23 && fixed.length < 4; h++) {
    fixed.push({ label: `${h}시`, at: seoulHourToDate(now, h) });
  }
  return [...rel, ...fixed].map((o) => ({ ...o, disabled: isOff(o.at) }));
}

/** 토스트 문구용. "지금" 또는 "19시" / "19시 30분". */
export function planTimeText(at: Date, now: Date): string {
  if (at.getTime() - now.getTime() < 5 * 60_000) return "지금";
  const h = seoulHour(at);
  const m = Number(new Intl.DateTimeFormat("en-US", { minute: "numeric", timeZone: TZ }).format(at));
  return m === 0 ? `${h}시` : `${h}시 ${m}분`;
}

/* ---------------- 저장 ---------------- */

export interface MyPlan {
  id: string;
  courtId: string;
  plannedAt: Date;
}

export type PlanError = "auth_disabled" | "unknown";

// 샘플 모드(환경 변수 없음)에서는 기기 메모리에만 둔다.
const samplePlans: MyPlan[] = [];

/** 오늘 내가 등록한 예정 (지난 지 10분 넘은 건 뺀다). */
export async function loadMyPlans(now: Date): Promise<MyPlan[]> {
  const from = new Date(now.getTime() - 10 * 60_000);
  const supabase = getSupabase();
  if (!supabase) return samplePlans.filter((p) => p.plannedAt >= from);

  // 아직 익명 로그인을 안 했으면 내 예정도 없다. 홈을 열자마자 계정을 만들지 않는다.
  const { data: session } = await supabase.auth.getSession();
  if (!session.session) return [];
  const { data, error } = await supabase
    .from("plans")
    .select("id, court_id, planned_at")
    .gte("planned_at", from.toISOString());
  if (error) {
    console.warn("내 예정 불러오기 실패:", error.message);
    return [];
  }
  return data
    .filter((r) => seoulDate(new Date(r.planned_at)) === seoulDate(now))
    .map((r) => ({ id: r.id, courtId: r.court_id, plannedAt: new Date(r.planned_at) }));
}

/** 이 코트에 갈 예정 등록. 같은 코트의 기존 예정은 바꾼다 (하루 한 코트 한 번). */
export async function addPlan(courtId: string, at: Date, existing: MyPlan | null): Promise<MyPlan | PlanError> {
  const supabase = getSupabase();
  if (!supabase) {
    if (existing) samplePlans.splice(samplePlans.indexOf(existing), 1);
    const plan = { id: `sample-${Date.now()}`, courtId, plannedAt: at };
    samplePlans.push(plan);
    return plan;
  }
  try {
    await ensureAnonymousSession();
  } catch (e) {
    console.error("익명 로그인 실패:", e);
    return "auth_disabled";
  }
  if (existing) await supabase.from("plans").delete().eq("id", existing.id);
  const { data, error } = await supabase
    .from("plans")
    .insert({ court_id: courtId, planned_at: at.toISOString() })
    .select("id")
    .single();
  if (error) {
    console.error("예정 등록 실패:", error.message);
    return "unknown";
  }
  return { id: data.id, courtId, plannedAt: at };
}

export async function cancelPlan(plan: MyPlan): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) {
    const i = samplePlans.findIndex((p) => p.id === plan.id);
    if (i >= 0) samplePlans.splice(i, 1);
    return true;
  }
  const { error } = await supabase.from("plans").delete().eq("id", plan.id);
  if (error) console.error("예정 취소 실패:", error.message);
  return !error;
}

/** 내 예정을 바꿨을 때 지도·차트 숫자를 바로 고친다 (다음 새로고침 때 서버 값으로 맞춰진다). */
export function bumpPlan(c: CourtWithLive, at: Date, delta: 1 | -1, now: Date): CourtWithLive {
  if (seoulDate(at) !== seoulDate(now)) return c;
  const key = String(seoulHour(at));
  const live = c.live ?? {
    court_id: c.id,
    headcount: null,
    reported_at: null,
    confirmations: 0,
    confidence: 0,
    conditions: [],
    plans_by_hour: {},
    free_hoop: null,
  };
  const n = Math.max(0, (live.plans_by_hour[key] ?? 0) + delta);
  return { ...c, live: { ...live, plans_by_hour: { ...live.plans_by_hour, [key]: n } } };
}
