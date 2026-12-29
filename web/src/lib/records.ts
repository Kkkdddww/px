// 저장된 하루 기록을 엔진에 넣어 레벨을 구한다. 모양은 DB의 day_json과 같다 (20270114000000_records.sql).
import type { LevelStep } from "./card";
import { LEVEL_STEPS, levelIndex } from "./card";
import { readShape } from "./draw";
import { RULE, walk, type Day } from "./engine";
import type { PastMatch } from "./match";
import type { OnePick } from "./poster";

/** 처음 열 번의 픽업에서는 운영진이 확인해야 레벨이 바뀐다. 열 번이 지나면 false로 바꾼다 (docs/tapin-level-system.md 7장). */
export const CONFIRM: boolean = true;
/** 레벨을 고르지 않은 사람은 가운데쯤(스타터 2부)으로 본다 */
export const NO_LEVEL = 4;

export interface DayRow {
  /** 그날의 레벨. 세 번 뛰기 전에는 본인이 고른 레벨 */
  own: number;
  points: number;
  good: number;
  win: number;
  lose: number;
  played: number;
  rating: number;
  group: number;
  /** 매니저가 나와 견준 사람의 레벨. 견주지 않은 날은 null */
  peer: number | null;
  /** 매니저 동그라미. 견줬는데 null이면 "잘 모르겠어요" */
  ring: boolean | null;
  short: boolean;
  /** 레벨이 바뀔 차례일 때 운영진의 답. null 아직, false 바꾼다, true 그대로 둔다 */
  hold: boolean | null;
}

const toDay = (r: DayRow): Day => ({ rating: r.rating, group: r.group, short: r.short, hold: r.hold ?? CONFIRM, ...(r.peer !== null && { peer: r.peer, ring: r.ring }) });
/** 처음에 고른 레벨. 첫 레벨은 세 번째에 나오니까 그날까지 바꾼 것을 따른다 */
const ownOf = (rows: DayRow[], chosen: number) => (rows[RULE.open - 1] ?? rows.at(-1))?.own ?? chosen;

export type Played = PastMatch & { day: DayRow };
/** 내가 뛴 날들(오래된 날부터)과 레벨이 걸어온 길. chosen은 내가 고른 레벨 */
export function myRoad(past: PastMatch[], chosen: LevelStep | null) {
  const days = past.filter((m): m is Played => !!m.day).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const rows = days.map((d) => d.day);
  const own = ownOf(rows, chosen ? levelIndex(chosen) : NO_LEVEL);
  return { days, own, ...walk(rows.map(toDay), own) };
}
export type Road = ReturnType<typeof myRoad>;

/** 원픽이었던 날의 그림 재료. 번호가 없으면 그릴 수 없다 */
export function pickOf(m: PastMatch): OnePick | null {
  if (!m.mvp || m.team == null || m.no == null || !m.circles?.length) return null;
  return { team: m.team, no: m.no, circles: m.circles.map((c) => ({ team: c.team, shape: readShape(c.shape) })) };
}

/** 운영자 화면이 받는 한 사람의 모든 날. id는 이 픽업의 신청 번호이고, days의 id 중 하나와 같다 */
export interface PersonDays {
  id: string;
  name: string;
  level: LevelStep | null;
  days: (DayRow & { id: string })[];
}
export interface Review {
  id: string;
  name: string;
  /** 이 픽업의 기록 */
  day: DayRow;
  /** 이 픽업에서 레벨이 바뀔 차례였다 */
  turn: { from: number; to: number } | null;
  /** 운영진의 답 */
  hold: boolean | null;
  /** 이 픽업에서 첫 레벨이 나왔다 */
  first: number | null;
  /** 지금 레벨. 세 번 뛰기 전에는 -1 */
  level: number;
  /** 저장된 레벨이 계산한 것과 다르다 */
  save: LevelStep | null;
}
/** 이 픽업에 온 사람마다 레벨이 어떻게 됐는지. 바뀔 차례인지는 운영진이 확인했다고 치고 한 번 더 계산해서 안다. */
export function reviewLevels(people: PersonDays[]): Review[] {
  return people.map(({ id, name, level: saved, days }) => {
    const at = days.findIndex((d) => d.id === id);
    const own = ownOf(days, NO_LEVEL);
    const now = walk(days.map(toDay), own);
    const step = walk(days.slice(0, at + 1).map((d, i) => ({ ...toDay(d), ...(i === at && { hold: false }) })), own).steps[at];
    const next = now.level >= 0 ? LEVEL_STEPS[now.level] : null;
    return {
      id,
      name,
      day: days[at],
      turn: step.before >= 0 && step.level !== step.before ? { from: step.before, to: step.level } : null,
      hold: days[at].hold,
      first: at === RULE.open - 1 ? step.level : null,
      level: now.level,
      save: next && (!saved || levelIndex(saved) !== now.level) ? { level: next.level, division: next.division } : null,
    };
  });
}
