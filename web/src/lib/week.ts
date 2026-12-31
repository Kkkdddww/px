// 픽업 탭: 막대에 걸린 일주일과 고른 날의 픽업
import { CITIES, cityOf, dayKey, isNear, weekdayOf, type Match } from "./match";
import type { Early } from "./early";

export type Item = Match & { joined: boolean };
const DAY = 86400_000;

export const NEAR = "내 동네";
/** 지역을 고른다. ""는 모두 */
export const inCity = (list: Item[], city: string, mine: Early | null) => (city === "" ? list : list.filter((m) => (city === NEAR ? !!mine && isNear(m, mine) : cityOf(m) === city)));
/** 고를 수 있는 지역. 내 동네는 알림을 켠 사람에게만, 그 외는 픽업이 있을 때만 나온다 */
export const citiesFor = (list: Item[], mine: Early | null) => ["", ...(mine ? [NEAR] : []), ...CITIES, ...(list.some((m) => cityOf(m) === "그 외") ? ["그 외"] : [])];

/** 오늘부터 몇 번째 일주일인지. 오늘부터 이레가 0 */
export const weekOf = (key: string, now: number) => Math.floor(Math.round((Date.parse(key) - Date.parse(dayKey(now))) / DAY) / 7);
/** 넘겨 볼 수 있는 주. 픽업이 없어도 다음 주까지는 본다 */
export const weekCount = (list: Item[], now: number) => Math.max(2, ...list.map((m) => weekOf(dayKey(m.starts_at), now) + 1));

const canGo = (m: Item) => m.joined || m.left > 0;
/** 먼저 보여 줄 날: 갈 수 있는 첫날, 모두 찼으면 픽업이 있는 첫날. week를 주면 그 주 안에서 찾고, 없으면 그 주의 첫날 */
export function firstDay(list: Item[], now: number, week?: number): string {
  const here = week === undefined ? list : list.filter((m) => weekOf(dayKey(m.starts_at), now) === week);
  const first = here.find(canGo) ?? here[0];
  return dayKey(first ? first.starts_at : now + (week ?? 0) * 7 * DAY);
}
/** 고른 날의 다음으로 갈 수 있는 날 */
export const nextDay = (list: Item[], day: string): string | null => {
  const open = list.filter((m) => m.left > 0).map((m) => dayKey(m.starts_at));
  return open.find((key) => key > day) ?? open.find((key) => key !== day) ?? null;
};

/** 그날의 픽업. 내 픽업, 갈 수 있는 픽업, 마감된 픽업 순서이고 그 안에서는 시간 순서 */
export const ofDay = (list: Item[], day: string) =>
  list.filter((m) => dayKey(m.starts_at) === day).sort((a, b) => Number(b.joined) - Number(a.joined) || Number(!canGo(a)) - Number(!canGo(b)) || Date.parse(a.starts_at) - Date.parse(b.starts_at));

/** 막대에 거는 배너 하나. 갈 수 있는 픽업이 많은 날일수록 길고, 픽업이 없는 날은 걸지 않는다 */
export interface Banner {
  key: string;
  /** "오늘", "토". 달이 바뀌는 날은 "3월" */
  name: string;
  /** 자리가 있는 픽업 수 */
  open: number;
  state: "none" | "open" | "mine" | "full";
}
export function bannersOf(list: Item[], now: number, week: number): Banner[] {
  return Array.from({ length: 7 }, (_, i) => {
    const at = now + (week * 7 + i) * DAY;
    const key = dayKey(at);
    const day = ofDay(list, key);
    const open = day.filter((m) => m.left > 0).length;
    return {
      key,
      name: week === 0 && i === 0 ? "오늘" : key.endsWith("-01") ? `${Number(key.slice(5, 7))}월` : weekdayOf(at),
      open,
      state: day.some((m) => m.joined) ? "mine" : open ? "open" : day.length ? "full" : "none",
    };
  });
}
