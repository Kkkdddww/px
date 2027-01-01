// 레벨 화면의 말: 다음 레벨까지 몇 칸인지, 다음 픽업이 승급전인지, 그날 왜 올랐고 왜 그대로인지. 계산은 engine.ts, 그리는 것은 components/my에 있다.
import { LEVEL_STEPS, levelText, type LevelStep } from "./card";
import { doorOf, RULE, type Lines, type Step } from "./engine";
import { countText, monthDay } from "./match";
import { one } from "./my";
import type { Played, Road } from "./records";

/** 엔진의 레벨 번호를 이름으로: 4 → "스타터 2부" */
export const stepName = (level: number) => levelText(LEVEL_STEPS[level]);
/** 첫 레벨이 나오기까지. 뛴 횟수 0, 1, 2, 그리고 세 번을 다 뛰고 기다리는 동안 */
const LEFT = ["세 번 뛰면 내 레벨이 나와요", "두 번 더 뛰면 내 레벨이 나와요", "한 번 더 뛰면 내 레벨이 나와요", "곧 첫 배너가 걸려요"];
export const leftText = (played: number) => LEFT[Math.min(played, RULE.open)];
export const WAY = "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요";
const DOOR = "다음 픽업은 승급전이에요";
const AGAIN = "잘한 날 한 번이면 다시 승급전이에요";

/** 결과를 기다리는 날의 말. 매니저의 답이 무엇이었는지는 드러내지 않는다 */
const WAITED = { first: LEFT[RULE.open], up: "승급전을 마쳤어요", keep: "레벨을 다시 보는 날이었어요" };
const waitText = (m: Played, what = "결과는") => (m.can_vote ? `${what} 끝나고 하루 뒤에 나와요` : "운영진이 확인하고 있어요");
/** 다음 픽업이 승급전인지. 결과를 기다리는 동안에는 아직 모른다 */
export const goesUp = (last?: Step) => !!last && !last.wait && doorOf(last.level, last.at) === "up";

/**
 * MY에서 레벨 이름 아래에 나오는 한마디. fresh는 아직 못 본 결과가 있는지.
 * 승급전과 올라간 것은 크게 알린다. 내려갈 수 있다는 것은 미리 알리지 않는다. 마음이 쓰여 안 오거나 매니저에게 부탁하게 되기 때문이다.
 */
export function newsText({ steps }: Road, fresh: boolean): { text: string; big: boolean } | null {
  const last = steps.at(-1);
  if (!last) return null;
  const { kind, before, level, wait } = last;
  if (wait) return kind === "up" ? { text: "승급전 결과를 기다리고 있어요", big: false } : null;
  if (kind === "first") return fresh ? { text: "첫 배너가 걸렸어요", big: true } : null;
  if (fresh && level !== before && before >= 0) return level > before ? { text: "새 배너가 걸렸어요", big: true } : { text: "내려간 건 나에게만 보여요", big: false };
  if (goesUp(last)) return { text: DOOR, big: true };
  return kind === "up" && level === before ? { text: AGAIN, big: false } : null;
}

/** 레벨 화면의 큰 글자와 그 아래 한 줄. chosen은 지금 내가 고른 레벨 */
export function headline({ days, steps, level, at }: Road, chosen: LevelStep | null): [title: string, text: string] {
  const n = steps.length;
  const last = steps[n - 1];
  if (n < RULE.open) return [LEFT[n], chosen ? `그때까지는 내가 고른 ${levelText(chosen)}로 뛰어요` : WAY];
  if (last.wait) return [WAITED[last.kind ?? "first"], waitText(days[n - 1], level < 0 ? "첫 레벨은" : "결과는")];
  if (n === RULE.open) return [`${stepName(level)}에서 시작해요`, WAY];
  const next = level < RULE.top ? stepName(level + 1) : "";
  const left = countText(RULE.need - at, "칸");
  if (last.level > last.before) return [`${stepName(level)}가 됐어요`, next ? `다음은 ${next}, ${left} 남았어요` : LEVEL_STEPS[RULE.top].text];
  if (last.level < last.before) return [`${stepName(level)}에서 다시 뛰어요`, "내려간 건 나에게만 보여요"];
  if (goesUp(last)) return [DOOR, last.kind ? "이번에는 매니저가 다 보지 못했어요" : `${next}에 도전해요. 평소처럼 뛰면 돼요`];
  if (last.kind === "up") return ["이번에는 그대로예요", AGAIN];
  if (last.kind === "keep" && at === 0) return [`${stepName(level)}를 지켰어요`, `${next}까지 ${left} 남았어요`];
  return [next ? `${next}까지 ${left}` : "가장 높은 레벨이에요", WAY];
}

/** 나와 레벨이 다른 사람들과 뛰어서 기준이 움직인 날의 까닭. 비슷한 사람들과 뛴 날은 빈 글 */
export const whyLine = ({ usual }: Lines) => (Math.abs(usual - RULE.mid) < 0.25 ? "" : usual < RULE.mid ? "센 사람들과 뛰어서 기준이 낮았어요" : "레벨이 낮은 사람이 많아서 기준이 높았어요");

/** 그날 왜 올랐는지, 왜 내렸는지. 제목과 한두 줄 */
export function dayText({ days, steps }: Road, i: number): { title: string; lines: string[] } {
  const { day } = days[i];
  const s = steps[i];
  if (s.wait) {
    if (s.kind === "up" || s.kind === "keep") return { title: s.kind === "up" ? "승급전을 뛴 날이에요" : "레벨을 다시 본 날이에요", lines: ["평점은 보지 않고", "매니저의 답으로 정해요"] };
    return { title: "세 번을 다 뛰었어요", lines: [waitText(days[i], "첫 레벨은")] };
  }
  if (s.kind === "first") {
    const asked = day.asked !== null && day.ring !== null;
    return { title: "첫 레벨이 나왔어요", lines: asked ? ["내가 고른 레벨, 세 번의 평점,", "매니저의 답으로 정했어요"] : ["내가 고른 레벨과", "세 번의 평점으로 정했어요"] };
  }
  if (s.kind) {
    const up = s.kind === "up";
    if (day.ring === null || day.short) return { title: up ? "승급전은 다음 픽업에 다시 해요" : "레벨은 다음 픽업에 다시 봐요", lines: [day.short ? "절반도 못 뛴 날이에요" : "매니저가 다 보지 못한 날이에요"] };
    const ring = day.hold && day.ring === up ? "운영진이 그대로 두기로 했어요" : `매니저 동그라미${day.ring ? "를 받았어요" : "는 없었어요"}`;
    if (up) return s.level > s.before ? { title: `승급전에서 ${stepName(s.level)}로 올라갔어요`, lines: [ring] } : { title: "승급전에서 그대로예요", lines: [ring, "한 칸 아래에서 다시 올라가요"] };
    return { title: s.level < s.before ? `${stepName(s.level)}로 내려갔어요` : `${stepName(s.level)}를 지켰어요`, lines: [ring, "가운데에서 다시 시작해요"] };
  }
  const { good, low } = s.lines!;
  const dir = day.rating >= good ? 1 : day.rating <= low ? -1 : 0;
  const rating = `평점 ${one(day.rating)}, ${dir < 0 ? `보통인 날은 ${one(low + 0.1)}` : `잘한 날은 ${one(good)}`}부터`;
  if (day.short) return { title: "조금만 뛴 날이라 그대로예요", lines: [rating, "절반도 못 뛴 날은 레벨에 넣지 않아요"] };
  const why = [whyLine(s.lines!)].filter(Boolean);
  if (!dir) return { title: "보통인 날이라 그대로예요", lines: [rating, ...why] };
  const name = dir > 0 ? "잘한 날" : "아쉬운 날";
  // 가장 높은 레벨의 맨 위와 가장 낮은 레벨의 맨 아래에서는 더 갈 칸이 없다
  if (!s.move) return { title: `${name}이에요`, lines: [rating, `${dir > 0 ? "가장 높은" : "가장 낮은"} 자리라 그대로예요`] };
  return { title: `${name}이라 한 칸 ${dir > 0 ? "올랐어요" : "내려갔어요"}`, lines: [rating, ...(goesUp(s) ? [DOOR] : why)] };
}

/** 경기가 끝나고 열린 기록의 큰 글자와 그 아래 한 줄. road의 마지막 날이 그날이다. 좋은 소식만 크게 말한다 */
export function openText(road: Road): [title: string, text: string] {
  const i = road.steps.length - 1;
  const s = road.steps[i];
  const m = road.days[i];
  const plain = `${monthDay(m.starts_at)} 기록이에요`;
  if (s.wait) {
    if (s.kind === "keep") return [plain, waitText(m, "레벨은")];
    return s.kind === "up" ? [WAITED.up, waitText(m)] : ["세 번을 다 뛰었어요", waitText(m, "첫 레벨은")];
  }
  if (i < RULE.open - 1) return [i ? "두 번째 기록이에요" : "첫 기록이 생겼어요", LEFT[i + 1]];
  if (s.kind === "first") return [`${stepName(s.level)}에서 시작해요`, "세 번 뛰고 나온 첫 레벨이에요"];
  if (s.kind) {
    const { title, lines } = dayText(road, i);
    if (s.level > s.before) return [`${stepName(s.level)}가 됐어요`, "승급전에서 매니저 동그라미를 받았어요"];
    return s.kind === "keep" && s.move > 0 ? [title, lines[0]] : [plain, title];
  }
  if (m.day.short) return [plain, "절반도 못 뛴 날이라 레벨은 그대로예요"];
  const { good, low } = s.lines!;
  if (m.day.rating <= low) return [plain, `${s.move ? "한 칸 내려갔어요. " : ""}보통인 날은 ${one(low + 0.1)}부터예요`];
  return [goesUp(s) && s.move ? DOOR : s.move ? "한 칸 올랐어요" : plain, `잘한 날은 ${one(good)}부터예요`];
}

/** 계단 하나를 읽어 주는 말 */
export function moveText({ steps }: Road, i: number): string {
  const { kind, before, level, move, wait } = steps[i];
  if (wait) return "결과를 기다리는 날";
  if (kind === "first") return "첫 레벨";
  const how = level > before ? "레벨이 올라감" : level < before ? "레벨이 내려감" : move > 0 ? "한 칸 올라감" : move < 0 ? "한 칸 내려감" : "그대로";
  return kind === "up" ? `승급전, ${how}` : how;
}
