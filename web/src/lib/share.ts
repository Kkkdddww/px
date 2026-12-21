// 공유 문구. 카톡 메시지·공유 랜딩·OG 이미지·메타 태그가 같은 말을 하게 한다.
// 화면 기준: docs/tapin-screens.md 6장(랜딩), 7장(OG·카톡 메시지)
import { BUCKET_LABEL, freshnessText, type CourtStatus, type GameState, type HeadcountBucket } from "./status";

/** 공유 화면의 큰 문구 */
export const SHARE_HEADLINE: Record<GameState, string> = {
  one_more: "1명만 오면 3:3",
  game: "게임 중",
  shoot: "슛 연습하는 중",
  empty: "지금 비어 있어요",
  wait: "대기가 길어요",
  unknown: "오늘 같이 갈 사람?",
};

/** OG 이미지의 아주 큰 글씨 (짧게) */
export const OG_BIG: Record<GameState, string> = {
  one_more: "1명 더!",
  game: "게임 중",
  shoot: "슛 하는 중",
  empty: "비어 있어요",
  wait: "대기 중",
  unknown: "같이 갈 사람?",
};

/** 상태 색 (진한 글자색) */
export const STATE_INK: Record<GameState, string> = {
  one_more: "#C9652C",
  game: "#1E8E58",
  shoot: "#4A78C4",
  empty: "#4E5968",
  wait: "#D04545",
  unknown: "#4E5968",
};

/** 상태 색 (연한 배경) */
export const STATE_TINT: Record<GameState, string> = {
  one_more: "#FFF3EB",
  game: "#E8F7EF",
  shoot: "#EDF3FD",
  empty: "#F2F4F6",
  wait: "#FDEDED",
  unknown: "#F2F4F6",
};

export function peopleText(headcount: HeadcountBucket | null): string | null {
  if (!headcount) return null;
  if (headcount === "solo") return "1명";
  return headcount === "10+" ? BUCKET_LABEL[headcount] : `약 ${BUCKET_LABEL[headcount]}`;
}

/** 카톡으로 보낼 한 줄. 예: "지금 이문체육공원 코트에 약 4~5명, 1명만 오면 3:3. 올 사람?" */
export function shareMessage(
  courtName: string,
  headcount: HeadcountBucket | null,
  state: GameState,
  freeHoop?: boolean | null,
): string {
  if (state === "unknown" || !headcount) return `오늘 ${courtName} 같이 갈 사람?`;
  const who = headcount === "solo" ? "1명" : BUCKET_LABEL[headcount];
  return `지금 ${courtName}에 ${who}, ${SHARE_HEADLINE[state]}.${freeHoop ? " 빈 골대도 있어요." : ""} 올 사람?`;
}

/** 이름 아래 한 줄. 예: "약 4~5명 · 3분 전" / "오늘 제보가 아직 없어요" */
export function statusLine(headcount: HeadcountBucket | null, status: CourtStatus): string {
  if (status.state === "unknown") return "오늘 제보가 아직 없어요";
  return [peopleText(headcount), status.freeHoop ? "빈 골대 있음" : null, freshnessText(status)]
    .filter(Boolean)
    .join(" · ");
}
