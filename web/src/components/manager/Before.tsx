import { useState } from "react";
import { begin, check, checkAll, deal, dress, squad, swap, teamsOf } from "@/lib/manager";
import { clock, countText, shortDay } from "@/lib/match";
import { VESTS, vestText } from "@/lib/vest";
import { Digits, vestBox } from "../Drawn";
import { Notice } from "../MatchUi";
import ui from "../screen.module.css";
import css from "./manager.module.css";
import type { StepProps } from "./parts";

/** 출석. 온 사람을 누른다 */
export function Come({ night, set, match, people }: StepProps) {
  const here = new Set(night.here.map((p) => p.id));
  if (!people.length) return <Notice title="입금이 확인된 사람이 없어요" text="운영진에게 알려 주세요" />;
  return (
    <>
      <div className={ui.ask}>
        <p className={ui.label}>
          {shortDay(match.starts_at)} {clock(match.starts_at)}, {match.place}
        </p>
        <h1 className={ui.h1}>온 사람을 눌러 주세요</h1>
      </div>
      <div className={css.people} style={{ padding: "0 var(--pad)" }}>
        {people.map((p) => (
          <button key={p.id} type="button" aria-pressed={here.has(p.id)} onClick={() => set(check(night, p))}>
            {p.name}
          </button>
        ))}
      </div>
      <div className={`${ui.send} ${css.stick}`}>
        <p aria-live="polite">
          {people.length}명 중 <b>{here.size}명</b> 왔어요
        </p>
        <button type="button" className={ui.cta} disabled={here.size < 2} onClick={() => set(dress(night))}>
          조끼 나누기
        </button>
        <button type="button" className={ui.skip} disabled={here.size === people.length} onClick={() => set(checkAll(night, people))}>
          모두 왔어요
        </button>
      </div>
    </>
  );
}

/** 조끼. 섞어서 나눈 번호를 불러 준다. 두 사람을 차례로 누르면 서로 바뀐다 */
export function Vests({ night, set, people }: StepProps) {
  const [first, setFirst] = useState<string | null>(null);
  const teams = Array.from({ length: teamsOf(night) }, (_, t) => squad(night, t, 1));
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "이름 없음";
  const pick = (id: string) => {
    if (first && first !== id) set(swap(night, first, id));
    setFirst(first ? null : id);
  };
  return (
    <>
      <div className={ui.ask}>
        <p className={ui.label}>
          {countText(night.here.length, "명")}을 {countText(teams.length, "팀")}으로 섞었어요
        </p>
        <h1 className={ui.h1}>
          이름을 부르며
          <br />조끼를 나눠 주세요
        </h1>
      </div>
      <div className={css.vests} style={{ gridTemplateColumns: `repeat(${teams.length === 3 ? 3 : 2}, 1fr)` }}>
        {teams.map((list, t) => (
          <div key={t} role="group" aria-label={`${VESTS[t].name} 팀`}>
            {list.map((p) => (
              <button key={p.id} type="button" aria-pressed={first === p.id} aria-label={`${nameOf(p.id)}, ${vestText(t, p.no)}`} onClick={() => pick(p.id)}>
                <span className={css.no} style={vestBox(t)}>
                  <Digits text={p.no} height={18} color={VESTS[t].ink} />
                </span>
                <span>{nameOf(p.id)}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className={`${ui.send} ${css.stick}`}>
        <p aria-live="polite">{first ? `${nameOf(first)}님과 바꿀 사람을 눌러 주세요` : "두 사람을 차례로 누르면 조끼가 바뀌어요"}</p>
        <button type="button" className={ui.cta} onClick={() => set(begin(night, Date.now()))}>
          1경기 시작
        </button>
        <div className={css.row}>
          <button type="button" onClick={() => set({ ...night, stage: "come" })}>
            출석 고치기
          </button>
          <button type="button" onClick={() => set(deal(night))}>
            다시 섞기
          </button>
        </div>
      </div>
    </>
  );
}
