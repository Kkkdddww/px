// MY 화면에 나오는 숫자와 말. 그리는 것은 components/my에 있다.
import { dayKey, PRAISE_WHO, type PastMatch, type PraiseKey } from "./match";

/** 7.25 → "7.3" */
export const one = (x: number) => (Math.round(x * 10 + 1e-6) / 10).toFixed(1);
/** 평점의 평균. 0.1씩 쌓이는 오차가 없게 열 배로 더한다 */
export const average = (ratings: number[]) => ratings.reduce((a, r) => a + r * 10, 0) / ratings.length / 10;

const words = (m: PastMatch) => Object.values(m.praises).reduce((a, n) => a + n, 0);
/** 배너 양옆에 쌓이는 수: 픽업, 득점, 칭찬, 원픽 */
export const totals = (past: PastMatch[]) =>
  past.reduce(([played, points, praises, picks], m) => [played + 1, points + (m.day?.points ?? 0), praises + words(m), picks + (m.mvp ? 1 : 0)], [0, 0, 0, 0]);
/** 한 번 뛸 때 넣은 점수. 기록이 없는 픽업은 빼고 센다 */
export function pointsPer(past: PastMatch[]): string {
  const points = past.flatMap((m) => (m.day ? [m.day.points] : []));
  return points.length ? one(points.reduce((a, p) => a + p, 0) / points.length) : "";
}

/** 최근 두 번이 그전보다 좋을 때만 오른다고 말한다. 떨어졌다는 말은 하지 않는다 */
export function trendText(ratings: number[]): string {
  const n = ratings.length;
  if (n < 2) return "";
  return average(ratings.slice(-2)) - average(ratings.slice(0, Math.max(1, n - 2))) > 0.15 ? "요즘 오르는 중이에요" : "꾸준히 뛰고 있어요";
}

/** "우리 팀이 본 나는" 다음에 오는 말과 받은 한마디들. 받은 것이 없으면 null */
export function seenAs(past: PastMatch[]) {
  const sum = new Map<PraiseKey, number>();
  for (const m of past) for (const [k, n] of Object.entries(m.praises) as [PraiseKey, number][]) if (n > 0) sum.set(k, (sum.get(k) ?? 0) + n);
  const best = [...sum].sort((a, b) => b[1] - a[1]);
  return best.length ? { who: PRAISE_WHO[best[0][0]][0], list: best.map(([k, n]) => `${PRAISE_WHO[k][1]} ${n}`).join(", ") } : null;
}

/** 이번 시즌의 평점이 아직 없을 때. played는 뛰었는데 매니저가 적은 기록이 없는 때 */
export function waitingText(at: string | undefined, now: number, played: boolean): string {
  if (!at) return played ? "다음 픽업을 기다려요" : "첫 픽업을 기다려요";
  const days = Math.round((Date.parse(dayKey(at)) - Date.parse(dayKey(now))) / 86400_000);
  if (days > 1) return `${played ? "다음" : "첫"} 픽업까지 ${days}일`;
  return `${days === 1 ? "내일" : "오늘"}${played ? " 픽업이 있어요" : "이 첫 픽업이에요"}`;
}

/** "6승 2패", 비긴 경기가 있으면 "5승 1무 2패" */
export const winText = ({ win, lose, played }: { win: number; lose: number; played: number }) => {
  const draw = played - win - lose;
  return `${win}승 ${draw > 0 ? `${draw}무 ` : ""}${lose}패`;
};

/** 평점 배너의 길이(px). 1점에 24px이고 48보다 짧지 않다 */
export const bannerLength = (rating: number) => Math.max(48, 48 + (rating - 5) * 24);
