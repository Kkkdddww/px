// 코트 상태 규칙. 기준 문서: docs/tapin-mvp-core.md 4장.

export const HEADCOUNT_BUCKETS = ["solo", "2-3", "4-5", "6-10", "10+"] as const;
export type HeadcountBucket = (typeof HEADCOUNT_BUCKETS)[number];

/** 제보 구간을 상태 계산에 쓰는 대표 인원으로 바꾼다. */
export const BUCKET_VALUE: Record<HeadcountBucket, number> = {
  solo: 1,
  "2-3": 3,
  "4-5": 5,
  "6-10": 8,
  "10+": 11,
};

export const BUCKET_LABEL: Record<HeadcountBucket, string> = {
  solo: "나 혼자",
  "2-3": "2~3명",
  "4-5": "4~5명",
  "6-10": "6~10명",
  "10+": "10명 넘게",
};

export type GameState = "empty" | "shoot" | "one_more" | "game" | "wait" | "unknown";
export type Freshness = "fresh" | "stale" | "expired";

export const FRESH_MINUTES = 30;
export const EXPIRE_MINUTES = 90;
/** 골대 하나에서 3:3 한 게임(6명)과 대기 4명까지는 "게임 중"으로 본다. */
export const PLAYERS_PER_HOOP_BEFORE_WAIT = 10;

export function freshness(reportedAt: Date, now: Date): Freshness {
  const minutes = (now.getTime() - reportedAt.getTime()) / 60_000;
  if (minutes <= FRESH_MINUTES) return "fresh";
  if (minutes <= EXPIRE_MINUTES) return "stale";
  return "expired";
}

/**
 * 인원과 골대 수로 게임 상태를 정한다.
 * 4~5명은 골대 수와 관계없이 "1명 더": 한 골대에서 3:3이 바로 되기 직전이기 때문.
 */
export function gameState(count: number, hoops: number): Exclude<GameState, "unknown"> {
  if (count <= 0) return "empty";
  if (count <= 3) return "shoot";
  if (count <= 5) return "one_more";
  if (count <= PLAYERS_PER_HOOP_BEFORE_WAIT * Math.max(1, hoops)) return "game";
  return "wait";
}

export interface LatestReport {
  headcount: HeadcountBucket;
  reportedAt: Date;
  /** 최근 30분 가중치 합. 없으면 1로 본다 (샘플 등). */
  confidence?: number;
}

/** 최근 30분 가중치 합이 이보다 작으면 "확인 중"으로 흐리게 보여준다. */
export const MIN_CONFIDENCE = 0.5;

export interface CourtStatus {
  state: GameState;
  freshness: Freshness | null;
  minutesAgo: number | null;
  /** 위치 확인이 약한 제보뿐이라 아직 확신할 수 없음 */
  tentative?: boolean;
}

export function courtStatus(latest: LatestReport | null, hoops: number, now: Date): CourtStatus {
  if (!latest) return { state: "unknown", freshness: null, minutesAgo: null };
  const f = freshness(latest.reportedAt, now);
  const minutesAgo = Math.max(0, Math.floor((now.getTime() - latest.reportedAt.getTime()) / 60_000));
  if (f === "expired") return { state: "unknown", freshness: f, minutesAgo };
  const tentative = (latest.confidence ?? 1) < MIN_CONFIDENCE;
  return {
    state: gameState(BUCKET_VALUE[latest.headcount], hoops),
    // 확신이 낮으면 30분 안이어도 흐리게 보여준다.
    freshness: tentative && f === "fresh" ? "stale" : f,
    minutesAgo,
    ...(tentative ? { tentative } : {}),
  };
}

export const STATE_LABEL: Record<GameState, string> = {
  empty: "비어 있음",
  shoot: "슛",
  one_more: "1명 더!",
  game: "게임 중",
  wait: "대기",
  unknown: "정보 없음",
};

export const STATE_SUMMARY: Record<GameState, string> = {
  empty: "지금 비어 있어요",
  shoot: "슛 연습하는 중",
  one_more: "1명 더 오면 3:3",
  game: "게임 중",
  wait: "대기가 길어요",
  unknown: "오늘 제보가 없어요",
};

export function freshnessText(s: CourtStatus): string {
  if (s.minutesAgo === null) return "제보 없음";
  if (s.minutesAgo < 1) return "방금 전";
  if (s.minutesAgo < 60) return `${s.minutesAgo}분 전`;
  return `${Math.floor(s.minutesAgo / 60)}시간 전`;
}

/** 하단 카드 정렬: "1명 더"가 먼저, 그다음 신선한 정보, 그다음 거리. */
export function sortPriority(s: CourtStatus): number {
  if (s.state === "one_more" && s.freshness === "fresh") return 0;
  if (s.state === "one_more") return 1;
  if (s.freshness === "fresh") return 2;
  if (s.freshness === "stale") return 3;
  return 4;
}
