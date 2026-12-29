// 조끼. 순서가 곧 팀 번호다 (DB의 team, 엔진의 team).

export interface Vest {
  name: string;
  bg: string;
  /** 숫자 */
  ink: string;
  /** 원픽 그림에서 뽑히지 않은 번호 */
  dim: string;
  /** 작은 글씨 */
  text: string;
  /** 로고의 tap과 in */
  tap: string;
  dot: string;
  /** 이 팀 사람이 원을 그릴 때 쓰는 펜 */
  pen: string;
  /** 이 조끼 위에 그리는 매니저의 빨간 펜. 어느 바탕에서도 보이게 조금씩 다르다 */
  red: string;
}
const INK = "#191F28";
const ORANGE = "#F08A4B";
export const VESTS: readonly Vest[] = [
  { name: "주황", bg: ORANGE, ink: INK, dim: "#E57F3E", text: INK, tap: INK, dot: "#FFFFFF", pen: ORANGE, red: "#B3231B" },
  { name: "검정", bg: INK, ink: "#FFFFFF", dim: "#2C3541", text: "#C5CCD4", tap: "#FFFFFF", dot: ORANGE, pen: INK, red: "#F0434B" },
  { name: "흰색", bg: "#FFFFFF", ink: INK, dim: "#E9EDF1", text: "#4E5968", tap: INK, dot: ORANGE, pen: "#FFFFFF", red: "#D6343C" },
  { name: "파랑", bg: "#2F6BDE", ink: "#FFFFFF", dim: "#295FC7", text: "#FFFFFF", tap: "#FFFFFF", dot: "#FFFFFF", pen: "#2F6BDE", red: "#FF7A85" },
];
/** "검정 4번" */
export const vestText = (team: number, no: number) => `${VESTS[team].name} ${no}번`;
