import { one } from "@/lib/my";
import { CONFIRM, type Review } from "@/lib/records";
import { stepName } from "@/lib/road";
import { sub } from "../MatchUi";

/** 이 픽업에서 레벨이 바뀔 차례인 사람. 운영진이 맞다고 해야 바뀌고, 답은 나중에 바꿀 수 있다. */
export function LevelCheck({ reviews, busy, onAnswer }: { reviews: Review[]; busy: boolean; onAnswer: (r: Review, hold: boolean) => void }) {
  const turns = reviews.flatMap((r) => (r.turn ? [{ ...r, turn: r.turn }] : []));
  if (!CONFIRM || !turns.length) return null;
  return (
    <section className="mt-7">
      <h2 className="text-[15px] font-bold text-[#6B7684]">레벨이 바뀔 사람 {turns.length}</h2>
      <p className={`mt-1 ${sub}`}>코트에서 본 모습과 맞나요? 맞다고 해야 바뀌어요.</p>
      {turns.map((r) => (
        <div key={r.id} role="group" aria-label={r.name} className="py-3">
          <p className="text-[17px] font-bold">{r.name}</p>
          <p className="text-[15px] font-medium text-t2">
            {stepName(r.turn.from)}에서 {stepName(r.turn.to)}로 {r.turn.to > r.turn.from ? "올라가요" : "내려가요"}. 매니저 동그라미{r.turn.to > r.turn.from ? "를 받았고" : "가 없었고"} 오늘 평점은 {one(r.day.rating)}이에요
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Answer on={r.hold === false} busy={busy} onClick={() => onAnswer(r, false)}>
              맞아요
            </Answer>
            <Answer on={r.hold === true} busy={busy} onClick={() => onAnswer(r, true)}>
              이번에는 그대로
            </Answer>
          </div>
        </div>
      ))}
    </section>
  );
}

const Answer = ({ on, busy, onClick, children }: { on: boolean; busy: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-pressed={on} disabled={busy} onClick={() => !on && onClick()} className={`h-12 rounded-[14px] text-[16px] font-bold disabled:opacity-50 ${on ? "bg-t1 text-white" : "bg-fill text-t2"}`}>
    {children}
  </button>
);
