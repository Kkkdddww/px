// 이번 주 매치: 요일별 후보와 "열리면 갈래요" 줄. SQL: 20270105000000_match_week.sql
import type { Card } from "./card";
import { getSupabase } from "./supabase";

export const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;

export interface MatchSlot {
  id: string;
  /** 1 월요일 ~ 7 일요일 */
  weekday: number;
  /** "21:00" */
  starts: string;
  ends: string;
  area: string;
  capacity: number;
  /** 매치가 정해졌을 때만 */
  open: { date: string; venue: string; fee: number; url: string } | null;
  /** 나를 포함한 인원 */
  waiting: number;
  joined: boolean;
  /** 카드를 공개한 다른 사람 */
  cards: Card[];
}

const LOCAL_KEY = "tapin.match";
const readLocal = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
};

export async function loadWeek(): Promise<MatchSlot[]> {
  const supabase = getSupabase();
  if (!supabase) {
    // 연습 모드: 사람을 지어내지 않고 내가 누른 것만 보여 준다.
    const mine = readLocal();
    return ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((id, i) => ({
      id,
      weekday: i + 1,
      starts: i < 5 ? "21:00" : "18:00",
      ends: i < 5 ? "23:00" : "20:00",
      area: "서울",
      capacity: 15,
      open: null,
      waiting: mine.includes(id) ? 1 : 0,
      joined: mine.includes(id),
      cards: [],
    }));
  }
  const { data, error } = await supabase.rpc("match_week");
  if (error) throw new Error(error.message);
  return data as MatchSlot[];
}

export async function setWaiting(slot: string, on: boolean): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) {
    const rest = readLocal().filter((id) => id !== slot);
    return localStorage.setItem(LOCAL_KEY, JSON.stringify(on ? [...rest, slot] : rest));
  }
  const { error } = await supabase.rpc("match_wait", { p_slot: slot, p_on: on });
  if (error) throw new Error(error.message);
}

/** "21:00" → "저녁 9시", "10:30" → "오전 10시 30분" */
export function timeText(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const part = h < 12 ? "오전" : h < 18 ? "오후" : "저녁";
  return `${part} ${h % 12 || 12}시${m ? ` ${m}분` : ""}`;
}

/** "2027-02-03" → "2월 3일" */
export const dateText = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;

/** 처음 보여 줄 요일: 열린 매치 → 가장 많이 모인 요일 → 오늘 */
export function firstDay(slots: MatchSlot[], today: number): number {
  const opened = slots.filter((s) => s.open).sort((a, b) => a.open!.date.localeCompare(b.open!.date))[0];
  if (opened) return opened.weekday;
  const most = slots.reduce<MatchSlot | null>((a, s) => (s.waiting > (a?.waiting ?? 0) ? s : a), null);
  if (most) return most.weekday;
  return slots.some((s) => s.weekday === today) ? today : (slots[0]?.weekday ?? today);
}

/** 카드가 없어서 만들러 갈 때 고른 요일을 기억해 두었다가, 만든 뒤에 돌아온다. */
const WANT_KEY = "tapin.match.want";
export const rememberDay = (day: number) => sessionStorage.setItem(WANT_KEY, String(day));
export function takeDay(): string | null {
  const day = sessionStorage.getItem(WANT_KEY);
  sessionStorage.removeItem(WANT_KEY);
  return day;
}
