// 레벨 화면의 말: 다음 레벨까지 몇 칸인지, 그날 왜 올랐고 왜 그대로인지. 계산은 engine.ts, 그리는 것은 components/my에 있다.
import { LEVEL_STEPS, levelText, type LevelStep } from "./card";
import { RULE } from "./engine";
import { countText } from "./match";
import { one } from "./my";
import type { Road } from "./records";

/** 엔진의 레벨 번호를 이름으로: 4 → "스타터 2부" */
export const stepName = (level: number) => levelText(LEVEL_STEPS[level]);
/** 첫 레벨이 나오기까지. 뛴 횟수 0, 1, 2 */
export const LEFT = ["세 번 뛰면 내 레벨이 나와요", "두 번 더 뛰면 내 레벨이 나와요", "한 번 더 뛰면 내 레벨이 나와요"];
export const WAY = "잘한 날은 한 칸 오르고, 아쉬운 날은 한 칸 내려가요";

/** 레벨 화면의 큰 글자와 그 아래 한 줄. chosen은 지금 내가 고른 레벨 */
export function headline({ days, steps, level, at }: Road, chosen: LevelStep | null): [title: string, text: string] {
  const n = steps.length;
  if (n < RULE.open) return [LEFT[n], chosen ? `그때까지는 내가 고른 ${levelText(chosen)}로 뛰어요` : WAY];
  if (n === RULE.open) return [`${stepName(level)}에서 시작해요`, WAY];
  const last = steps[n - 1];
  const next = level < RULE.top ? stepName(level + 1) : "";
  if (last.level > last.before) return [`${stepName(level)}가 됐어요`, next ? `다음은 ${next}, ${countText(RULE.need, "칸")} 남았어요` : LEVEL_STEPS[RULE.top].text];
  if (last.level < last.before) return [`${stepName(level)}부터 다시 올라가요`, "내려간 건 나에게만 보여요"];
  const wait = waitText(last, days[n - 1].day.hold);
  if (last.wait === "hold" && days[n - 1].day.hold === null) return ["레벨이 바뀔 차례예요", "운영진이 확인하고 있어요"];
  return [next ? `${next}까지 ${countText(RULE.need - at, "칸")}` : "가장 높은 레벨이에요", wait ?? (at === 1 - RULE.need && level ? `한 칸 더 내려가면 ${stepName(level - 1)}예요` : WAY)];
}

/** 세 칸을 채웠는데 레벨이 그대로인 까닭 */
function waitText({ wait, move, level }: Road["steps"][number], hold: boolean | null): string | null {
  if (!wait) return null;
  if (wait === "hold") return hold === null ? "레벨이 바뀔 차례라 확인하고 있어요" : `이번에는 ${stepName(level)}에 머물러요`;
  return move > 0 ? "최근 다섯 번이 조금 더 쌓이면 올라가요" : `최근 다섯 번도 함께 봐서 아직 ${stepName(level)}예요`;
}

/** 그날 왜 올랐는지, 왜 내렸는지. 제목과 두 줄 */
export function dayText({ days, steps }: Road, i: number): { title: string; lines: [string, string] } {
  const { day } = days[i];
  const s = steps[i];
  if (i === RULE.open - 1) return { title: "첫 레벨이 나왔어요", lines: ["내가 고른 레벨, 세 번의 평점,", "매니저 동그라미로 정했어요"] };
  const rating = `평점 ${one(day.rating)}, ${stepName(s.before)}는 보통 ${one(s.usual!)}`;
  if (day.short) return { title: "조금만 뛴 날이라 그대로예요", lines: [rating, "절반도 못 뛴 날은 레벨에 넣지 않아요"] };
  const good = s.move > 0 ? "잘한 날" : s.move < 0 ? "아쉬운 날" : "보통인 날";
  const stuck = s.move !== 0 && s.level === s.before && steps[i - 1].at === s.at;
  const how = s.level > s.before ? `${stepName(s.level)}로 올라갔어요` : s.level < s.before ? `${stepName(s.level)}로 내려갔어요` : s.move > 0 ? "한 칸 올랐어요" : s.move < 0 ? "한 칸 내려갔어요" : "그대로예요";
  const kept = s.move === 0 && day.rating < s.usual!;
  const ring = day.ring ? `매니저 동그라미를 받${kept ? "아서 지켰어요" : "았어요"}` : day.ring === false ? "매니저 동그라미는 없었어요" : "매니저가 고르지 못한 날이에요";
  return { title: stuck ? `${good}이에요` : `${good}이라 ${how}`, lines: [rating, waitText(s, day.hold) ?? ring] };
}

/** 계단 하나를 읽어 주는 말 */
export const moveText = ({ steps }: Road, i: number) => (i === RULE.open - 1 ? "첫 레벨" : steps[i].move > 0 ? "한 칸 올라감" : steps[i].move < 0 ? "한 칸 내려감" : "그대로");
