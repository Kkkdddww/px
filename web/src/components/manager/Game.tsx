import { useState } from "react";
import { madeUp } from "@/lib/draw";
import {
  answer, arrive, choosePair, drop, duoOf, endGame, fixed, leave, leftAt, look, lookOf, nextGame, pairs, press, resume, scoreOf, squad, startNext, stay, tapsOf, teamsOf, toggleClock, unknown, unlook, wrapUp, type Night,
} from "@/lib/manager";
import { VESTS, vestText } from "@/lib/vest";
import { Digits, Ring } from "../Drawn";
import { Go } from "../Icon";
import { Paper, type Drawn } from "../Paper";
import { Sheet } from "../Sheet";
import ui from "../screen.module.css";
import css from "./manager.module.css";
import { clockText, Key, tapText, useSecond, whenText, type StepProps } from "./parts";

const GOOD = [
  ["골로 이어진 패스", "받은 사람이 바로 넣었을 때"],
  ["슛을 막거나 공을 뺏음", "우리 공이 됐을 때"],
  ["공격 리바운드, 몸 던진 공", "한 번 더 공격하게 됐을 때"],
  ["스크린, 도움 수비", "그 덕에 골이 나거나 막았을 때"],
];
const nameOf = (team: number) => VESTS[team].name;
/** 이번 경기를 쉬는 팀. "흰색", 네 팀이면 "흰색과 파랑" */
const resting = (n: Night, g: { a: number; b: number }) =>
  Array.from({ length: teamsOf(n) }, (_, t) => t).filter((t) => t !== g.a && t !== g.b).map(nameOf).join("과 ");

/** 경기 중. 번호를 누르고 2점, 3점, 굿플레이를 누른다. 끝난 경기를 고칠 때도 같은 화면을 쓴다 */
export function Live({ night, set }: StepProps) {
  const [on, setOn] = useState<{ team: number; no: number } | null>(null);
  const [told, setTold] = useState("");
  const [sheet, setSheet] = useState<"good" | "taps" | null>(null);
  const fixing = night.stage === "fix";
  const left = leftAt(night.clock, useSecond());
  const game = night.games[night.now - 1];
  const teams = [game.a, game.b];
  const score = scoreOf(night);
  const taps = tapsOf(night);
  const watch: string[] = (!fixing && duoOf(night)?.two) || [];
  const hint = fixing ? "빠진 것을 더하거나 지워 주세요" : watch.length ? "옅은 동그라미 두 명을 더 봐 주세요" : "번호를 누르고 점수를 눌러요";
  const chosen = on && (on.no ? vestText(on.team, on.no) : `${nameOf(on.team)}, ${fixing ? "번호 모름" : "번호는 쉬는 시간에"}`);

  const write = (kind: 2 | 3 | "good") => {
    if (!on) return;
    set(press(night, { ...on, kind }, Date.now()));
    setTold(`${on.no ? vestText(on.team, on.no) : nameOf(on.team)} ${kind === "good" ? "굿플레이" : `${kind}점`} 적었어요`);
    setOn(null);
  };
  return (
    <>
      <div className={css.top}>
        <b>
          {night.now}경기{fixing && " 고치기"}
        </b>
        {fixing ? (
          <button type="button" onClick={() => setSheet("taps")} className="flex items-center">
            적은 것 {taps.length}개
            <Go />
          </button>
        ) : (
          <>
            <button
              type="button"
              className={css.clock}
              data-over={left === 0 || undefined}
              aria-label={`남은 시간 ${clockText(left)}, 누르면 ${night.clock.since === null ? "다시 가요" : "멈춰요"}`}
              onClick={() => set(toggleClock(night, Date.now()))}
            >
              {night.clock.since === null && (
                <svg viewBox="0 0 11 12" aria-hidden>
                  <path d="M0 0l11 6-11 6z" />
                </svg>
              )}
              {clockText(left)}
            </button>
            <span>{teamsOf(night) > 2 && `쉬는 팀 ${resting(night, game)}`}</span>
          </>
        )}
      </div>
      <div className={css.sides}>
        {teams.map((t, i) => {
          const list = squad(night, t);
          return (
            <div key={i}>
              <p>
                <span>{nameOf(t)}</span>
                <span role="img" aria-label={`${score[i]}점`}>
                  <Digits text={score[i]} height={40} color="#191F28" />
                </span>
              </p>
              <div className={css.keys} data-rows={Math.ceil(list.length / (list.length > 8 ? 3 : 2))} style={{ gridTemplateColumns: `repeat(${list.length > 8 ? 3 : 2}, 1fr)` }}>
                {list.map((p) => {
                  const seen = watch.includes(p.id);
                  return (
                    <Key key={p.id} team={t} no={p.no} size={list.length > 8 ? 34 : list.length > 6 ? 40 : 48} label={seen ? ", 조금 더 볼 사람" : ""} aria-pressed={on?.team === t && on.no === p.no} onClick={() => setOn({ team: t, no: p.no })}>
                      {seen && <Ring w={62} h={64} color={VESTS[t].ink} seed={p.no + 20} line={2.2} className={css.faint} />}
                    </Key>
                  );
                })}
              </div>
              <button type="button" className={css.soft} aria-label={`${nameOf(t)} 번호 모름`} aria-pressed={on?.team === t && on.no === 0} onClick={() => setOn({ team: t, no: 0 })}>
                번호 모름
              </button>
            </div>
          );
        })}
      </div>
      <div className={css.pad}>
        <div className={css.row}>
          <b aria-live="polite">{chosen || told || hint}</b>
          <button
            type="button"
            disabled={!taps.length}
            onClick={() => {
              const last = taps[taps.length - 1];
              set(drop(night, last.index));
              setTold(`${tapText(last)} 지웠어요`);
              setOn(null);
            }}
          >
            되돌리기
          </button>
        </div>
        <div className={css.acts}>
          <button type="button" disabled={!on} onClick={() => write(2)}>
            2점
          </button>
          <button type="button" disabled={!on} onClick={() => write(3)}>
            3점
          </button>
          <button type="button" disabled={!on?.no} className={css.good} onClick={() => write("good")}>
            굿플레이
          </button>
        </div>
        <div className={`${css.row} ${css.foot}`}>
          <button type="button" onClick={() => setSheet("good")}>
            굿플레이 기준
          </button>
          <button type="button" className={css.end} onClick={() => set(fixing ? fixed(night) : endGame(night, Date.now()))}>
            {fixing ? "다 고쳤어요" : "경기 끝내기"}
          </button>
        </div>
      </div>
      {sheet === "good" && (
        <Sheet label="굿플레이 기준" onClose={() => setSheet(null)}>
          <div className={css.sheet}>
            <h2 className={ui.head}>이럴 때 굿플레이를 눌러요</h2>
            <ul className={css.good4}>
              {GOOD.map(([what, when]) => (
                <li key={what}>
                  <b>{what}</b>
                  <p>{when}</p>
                </li>
              ))}
            </ul>
            <p className={css.tail}>헷갈리면 안 눌러요. 한 경기에 세 번에서 여섯 번이면 알맞아요.</p>
          </div>
        </Sheet>
      )}
      {sheet === "taps" && <Taps night={night} set={set} onClose={() => setSheet(null)} />}
    </>
  );
}

/** 이 경기에 적은 것을 하나씩 지운다 */
function Taps({ night, set, onClose, children }: Pick<StepProps, "night" | "set"> & { onClose: () => void; children?: React.ReactNode }) {
  const taps = tapsOf(night);
  return (
    <Sheet label={`${night.now}경기에 적은 것`} onClose={onClose}>
      <div className={css.sheet}>
        <h2 className={ui.head}>{night.now}경기에 적은 것</h2>
        <ul className={css.list}>
          {taps.map((t) => (
            <li key={t.index}>
              <time>{t.at === null ? "" : clockText(t.at)}</time>
              <span>{tapText(t)}</span>
              <button type="button" aria-label={`${tapText(t)} 지우기`} onClick={() => set(drop(night, t.index))}>
                지우기
              </button>
            </li>
          ))}
          {!taps.length && <li>아직 적은 것이 없어요</li>}
        </ul>
        {children}
      </div>
    </Sheet>
  );
}

/** 쉬는 시간. 모르는 골을 물어보고, 둘 중 더 잘 뛴 한 명에게 동그라미를 그린다 */
export function Break({ night, set, people, match }: StepProps) {
  const [told, setTold] = useState("");
  const [sheet, setSheet] = useState<"taps" | "next" | null>(null);
  const [missed, setMissed] = useState(false);
  // 동그라미 모양은 저장하지 않는다. 화면을 다시 열면 새로 그린 원이 보인다
  const [drawn, setDrawn] = useState<Drawn | null>(() => {
    const ring = lookOf(night)?.ring;
    return ring ? { id: ring, shape: madeUp(night.now + 40) } : null;
  });
  const game = night.games[night.now - 1];
  const score = scoreOf(night);
  const [goal] = unknown(night);
  const duo = duoOf(night);
  const seen = lookOf(night);
  const next = nextGame(night);
  const who = (id: string) => night.here.find((p) => p.id === id)!;
  const good = tapsOf(night).filter((t) => t.kind === "good").length;
  const asked = drawn ? `${vestText(who(drawn.id).team, who(drawn.id).no)}에게 동그라미를 그렸어요` : seen ? "이번에는 넘어가요" : missed ? "번호 하나를 감싸듯이 그려 주세요" : "더 잘 뛴 한 명에게 동그라미를 그려 주세요";

  return (
    <>
      <div className={css.top}>
        <b>{night.now}경기 끝</b>
        <button type="button" onClick={() => setSheet("taps")} className="flex items-center">
          {told || `굿플레이 ${good}번`}
          <Go />
        </button>
      </div>
      <div className={css.final}>
        {[game.a, game.b].map((t, i) => (
          <p key={i}>
            <span role="img" aria-label={`${score[i]}점`}>
              <Digits text={score[i]} height={48} color={score[i] >= score[1 - i] ? "#191F28" : "#A3ACB6"} />
            </span>
            <span>{nameOf(t)}</span>
          </p>
        ))}
      </div>
      {goal ? (
        <div className={css.part}>
          <h2 className={ui.head}>누가 넣었는지 물어봐 주세요</h2>
          <p>
            {whenText(goal.at)}들어간 {nameOf(goal.team)} {goal.kind}점
          </p>
          <div className={css.six}>
            {squad(night, goal.team).map((p) => (
              <Key
                key={p.id}
                team={goal.team}
                no={p.no}
                size={24}
                onClick={() => {
                  set(answer(night, goal.index, p.no));
                  setTold(`${vestText(goal.team, p.no)}으로 적었어요`);
                }}
              />
            ))}
          </div>
          <button type="button" className={ui.skip} onClick={() => set(answer(night, goal.index, null))}>
            아무도 몰라요
          </button>
        </div>
      ) : (
        duo && (
          <div className={css.part}>
            <h2 className={ui.head} aria-live="polite">
              {asked}
            </h2>
            <Paper
              className={css.duo}
              size={61}
              line={7.5}
              value={drawn}
              onDraw={(d) => {
                setDrawn(d);
                set(look(night, d.id));
              }}
              onMiss={() => {
                setDrawn(null);
                setMissed(true);
                set(unlook(night));
              }}
            >
              {duo.two.map((id) => {
                const { team, no } = who(id);
                return <Key key={id} team={team} no={no} size={84} data-pick={id} data-pen={VESTS[team].red} aria-pressed={drawn?.id === id} />;
              })}
            </Paper>
            <button
              type="button"
              className={ui.skip}
              onClick={() => {
                setDrawn(null);
                set(look(night, null));
              }}
            >
              잘 모르겠어요
            </button>
          </div>
        )
      )}
      <div className={`${css.part} ${css.last}`}>
        <button type="button" className={css.next} onClick={() => setSheet("next")}>
          다음은 {nameOf(next.a)} 대 {nameOf(next.b)}
          {teamsOf(night) > 2 && `, ${resting(night, next)}은 쉬어요`}
          <Go />
        </button>
        <button type="button" className={ui.cta} disabled={!!goal || (!!duo && !seen)} onClick={() => set(startNext(night, Date.now()))}>
          {night.now + 1}경기 시작
        </button>
        <button type="button" className={ui.skip} onClick={() => set(wrapUp(night))}>
          마지막 경기였어요
        </button>
      </div>
      {sheet === "taps" && (
        <Taps night={night} set={set} onClose={() => setSheet(null)}>
          <button type="button" className={ui.cta} style={{ marginTop: 18 }} onClick={() => set(resume(night))}>
            이 경기로 돌아가기
          </button>
        </Taps>
      )}
      {sheet === "next" && <Next night={night} set={set} people={people} match={match} onClose={() => setSheet(null)} />}
    </>
  );
}

/** 다음 경기 전에 바꿀 것: 뛸 두 팀, 늦게 온 사람, 먼저 간 사람 */
function Next({ night, set, people, onClose }: StepProps & { onClose: () => void }) {
  const [told, setTold] = useState("");
  const teams = teamsOf(night);
  const next = nextGame(night);
  const late = people.filter((p) => !night.here.some((x) => x.id === p.id));
  return (
    <Sheet label="다음 경기" onClose={onClose}>
      <div className={css.sheet}>
        {teams > 2 && (
          <>
            <h2 className={ui.head}>다음에 뛸 두 팀</h2>
            <div className={css.choice}>
              {pairs(teams).map((g) => (
                <button key={`${g.a}-${g.b}`} type="button" aria-pressed={g.a === next.a && g.b === next.b} onClick={() => set(choosePair(night, g))}>
                  {nameOf(g.a)} 대 {nameOf(g.b)}
                </button>
              ))}
            </div>
          </>
        )}
        <h2 className={ui.head}>늦게 온 사람</h2>
        {late.length ? (
          <div className={css.people}>
            {late.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  const after = arrive(night, p);
                  const { team, no } = after.here[after.here.length - 1];
                  set(after);
                  setTold(`${p.name}님은 ${vestText(team, no)}이에요. 다음 경기부터 뛰어요.`);
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        ) : (
          <p className={css.tail}>명단에 있는 사람이 모두 왔어요</p>
        )}
        <h2 className={ui.head}>먼저 간 사람</h2>
        <div>
          {Array.from({ length: teams }, (_, t) => (
            <div key={t} className={css.six} style={{ marginTop: t ? 8 : 0 }}>
              {night.here
                .filter((p) => p.team === t)
                .sort((a, b) => a.no - b.no)
                .map((p) => {
                  const gone = p.to !== undefined;
                  const name = people.find((x) => x.id === p.id)?.name ?? vestText(t, p.no);
                  return (
                    <Key
                      key={p.id}
                      team={t}
                      no={p.no}
                      size={24}
                      label={`, ${name}`}
                      faded={gone}
                      aria-pressed={gone}
                      onClick={() => {
                        set(gone ? stay(night, p.id) : leave(night, p.id));
                        setTold(gone ? `${name}님이 다시 뛰어요` : `${name}님은 여기까지 뛴 걸로 적었어요. 다시 누르면 돌아와요.`);
                      }}
                    />
                  );
                })}
            </div>
          ))}
        </div>
        <p className={css.tail} aria-live="polite" style={{ minHeight: 42 }}>
          {told}
        </p>
        <button type="button" className={ui.cta} onClick={onClose}>
          됐어요
        </button>
      </div>
    </Sheet>
  );
}
