// 농구인 지도: 동네 모양과 인원, 포지션 빈자리
import { POSITION_LABEL, POSITIONS, type Position } from "./card";
import { SIDO } from "./regions";

export const ALL = "전국";
/** 전국과 시도 17곳 */
export const VIEWS = [ALL, ...SIDO];

export interface Area {
  n: string;
  d: string;
  /** 이름을 적을 자리와, 거기 들어가는 가장 큰 원의 반지름 */
  x: number;
  y: number;
  r: number;
}
/** 너비 360, 높이 h 안에 그린 모양. scripts/make-map.py가 만든다. */
export interface Shapes {
  h: number;
  areas: Area[];
}

const loaded = new Map<string, Promise<Shapes>>();
export function loadShapes(view: string): Promise<Shapes> {
  const old = loaded.get(view);
  if (old) return old;
  const next = fetch(`/map/${VIEWS.indexOf(view)}.json`).then((r) => {
    if (!r.ok) throw new Error(`지도 모양 ${r.status}`);
    return r.json() as Promise<Shapes>;
  });
  next.catch(() => loaded.delete(view)); // 실패하면 다음에 다시 받는다
  loaded.set(view, next);
  return next;
}

export type Counts = Record<Position, number>;

const NEAR = [1, 5, 10, 15]; // 15명이면 매치 한 판
const FAR = [1, 10, 30, 60]; // 전국 지도의 시도
/** 색의 진하기 0~4 */
export const shade = (count: number, view: string) => (view === ALL ? FAR : NEAR).filter((n) => count >= n).length;

/** 지도에는 짧게: 노원구 → 노원, 중구 → 중구 */
export const shortName = (name: string) => (name.length > 2 ? name.replace(/[시군구]$/, "") : name);

const TIMES = ["", "첫", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉", "열"];
/** 첫 번째, 두 번째, …, 11번째 */
export const ordinal = (n: number) => (TIMES[n] ? `${TIMES[n]} 번째` : `${n}번째`);

/** 가장 필요한 포지션을 한마디로. 할 말이 없으면 null */
export function gapText(counts: Counts): string | null {
  const least = Math.min(...POSITIONS.map((p) => counts[p]));
  const few = POSITIONS.filter((p) => counts[p] === least);
  if (few.length === POSITIONS.length) return null;
  if (least === 0) return few.length === 1 ? `${POSITION_LABEL[few[0]]}가 아직 없어요` : `빈자리가 ${TIMES[few.length]} 곳 있어요`;
  return few.length === 1 ? `${POSITION_LABEL[few[0]]}가 가장 적어요` : null;
}

export const areaUrl = (sido: string, sigungu: string) => `/map/area?${new URLSearchParams({ sido, sigungu })}`;
