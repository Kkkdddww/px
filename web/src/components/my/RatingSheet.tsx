import { madeBy, RULE, share, type Step } from "@/lib/engine";
import { one } from "@/lib/my";
import type { DayRow } from "@/lib/records";
import { stepName, whyLine } from "@/lib/road";
import { Digits } from "../Drawn";
import ui from "../screen.module.css";
import { Sheet } from "../Sheet";
import css from "./my.module.css";

/** 12 → "12", 2.4 → "2.4". 빼기 표시는 글자 크기에 맞는 것을 쓴다 */
const num = (x: number) => (Number.isInteger(x) ? String(x) : one(x)).replace("-", "−");
const round1 = (x: number) => Math.round(x * 10 + 1e-6) / 10;

/** 평점이 나온 계산. 보이는 숫자를 계산기로 눌러도 같은 평점이 나온다. step은 그날의 기준이 있는 계단이다. 레벨이 나오기 전과, 평점을 보지 않는 승급전 날에는 기준을 보여 주지 않는다 */
export function RatingSheet({ day, step, today, onClose }: { day: DayRow; step?: Step; today: boolean; onClose: () => void }) {
  const mine = share(day);
  const made = madeBy(day);
  const gap = round1(made - day.mean);
  const raw = RULE.mid + gap / day.one;
  const lines = step && !step.kind ? step.lines : null;
  return (
    <Sheet label="평점 계산" onClose={onClose}>
      <div className={css.sum}>
        <h2 className={ui.head}>한 경기에 만든 점수로 매겨요</h2>
        <p>
          평균이면 {RULE.mid}점, {num(day.one)}점을 더 만들면 {RULE.mid + 1}점이에요
        </p>
        <dl>
          <dt>득점</dt>
          <dd>{day.points}</dd>
          <dt>
            굿플레이 {day.good} × {RULE.good}
          </dt>
          <dd>{RULE.good * day.good}</dd>
          <dt>
            팀 점수 차 {day.diff > 0 && "+"}
            {num(day.diff)} ÷ {day.on}
          </dt>
          <dd>{num(mine)}</dd>
          <dt>
            <b>한 경기에 만든 점수</b> {num(round1(day.points + RULE.good * day.good + mine))} ÷ {day.played}
          </dt>
          <dd>
            <b>{one(made).replace("-", "−")}</b>
          </dd>
          <dt>{today ? "오늘" : "이날"} 모두의 평균</dt>
          <dd>{one(day.mean)}</dd>
          <dt>
            <b>평점</b> {RULE.mid} {gap < 0 ? "−" : "+"} {one(Math.abs(gap))} ÷ {num(day.one)}
            {raw < RULE.low ? `, ${RULE.low}점이 가장 낮아요` : raw > RULE.high && `, ${RULE.high}점이 가장 높아요`}
          </dt>
          <dd>
            <Digits text={one(day.rating)} height={24} />
          </dd>
        </dl>
        {step && lines && (
          <>
            <div className={css.ruler} style={{ "--low": lines.low + 0.05, "--good": lines.good - 0.05, "--me": day.rating } as React.CSSProperties}>
              <i />
              <b aria-hidden>{one(day.rating)}</b>
              <span>{one(lines.good)}부터 잘한 날</span>
            </div>
            <p>{whyLine(lines) || `${stepName(step.before)} 다섯 명 중 한 명쯤 넘는 점수예요`}</p>
          </>
        )}
      </div>
    </Sheet>
  );
}
