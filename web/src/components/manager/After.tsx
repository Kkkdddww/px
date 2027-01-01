import { useMemo, useState } from "react";
import { renderSVG } from "uqr";
import { madeUp } from "@/lib/draw";
import { asksOf, fix, reply, report, sameLevel, scoreOf, totals } from "@/lib/manager";
import { countText, errorText, monthDay } from "@/lib/match";
import { stepName } from "@/lib/road";
import { VESTS, vestText } from "@/lib/vest";
import { Digits } from "../Drawn";
import { Go } from "../Icon";
import { Paper, type Drawn } from "../Paper";
import { Sheet } from "../Sheet";
import ui from "../screen.module.css";
import css from "./manager.module.css";
import { Key, type StepProps } from "./parts";

/** 경기가 다 끝났다. 적은 것을 한 번 보여 주고 레벨 질문과 마지막 동그라미로 넘어간다 */
export function Done({ night, set, match, people }: StepProps) {
  const [open, setOpen] = useState(false);
  const asks = asksOf(night, people).length;
  const { games, goals, good } = totals(night);
  return (
    <>
      <div className={css.top}>
        <b>픽업 끝</b>
        <span>{monthDay(match.starts_at)}</span>
      </div>
      <div className={css.done}>
        <h1 className={ui.h1}>
          오늘 기록을
          <br />다 적었어요
        </h1>
        <dl>
          {[["경기", games], ["골", goals], ["굿플레이", good]].map(([label, n]) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd>
                <span className="sr-only">{n}</span>
                <Digits text={n} height={28} />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={`${css.part} ${css.last}`}>
        <p>
          {asks ? `${countText(asks, "명")}만 물어볼게요` : "오늘의 원픽만 남았어요"}
          {asks > 0 && (
            <>
              <br />
              골은 이미 셌으니 뛰는 모습만 떠올려 주세요
            </>
          )}
        </p>
        <button type="button" className={ui.cta} style={{ marginTop: 14 }} onClick={() => set({ ...night, stage: asks ? "ask" : "star" })}>
          {asks ? "답하기" : "원픽 고르기"}
        </button>
        <button type="button" className={ui.skip} onClick={() => setOpen(true)}>
          기록 고치기
        </button>
      </div>
      {open && (
        <Games night={night} set={set} onClose={() => setOpen(false)}>
          <button type="button" className={ui.skip} onClick={() => set({ ...night, stage: "break" })}>
            아직 안 끝났어요, 경기 더 하기
          </button>
        </Games>
      )}
    </>
  );
}

/** 고칠 경기 고르기 */
function Games({ night, set, onClose, children }: Pick<StepProps, "night" | "set"> & { onClose: () => void; children?: React.ReactNode }) {
  return (
    <Sheet label="기록 고치기" onClose={onClose}>
      <div className={css.sheet}>
        <h2 className={ui.head}>어느 경기를 고칠까요?</h2>
        <ul className={css.list}>
          {night.games.map((g, i) => {
            const [a, b] = scoreOf(night, i + 1);
            return (
              <li key={i}>
                <button type="button" onClick={() => set(fix(night, i + 1))}>
                  <time>{i + 1}경기</time>
                  <span>
                    {VESTS[g.a].name} {a} 대 {b} {VESTS[g.b].name}
                  </span>
                  <Go />
                </button>
              </li>
            );
          })}
        </ul>
        {children}
      </div>
    </Sheet>
  );
}

/** 레벨이 정해질 사람을 한 명씩 묻는다. 올라갈 차례인지 지킬 차례인지는 매니저에게 알려 주지 않는다 */
export function Asks({ night, set, people }: Pick<StepProps, "night" | "set" | "people">) {
  const [list] = useState(() => asksOf(night, people));
  const [i, setI] = useState(0);
  const [missed, setMissed] = useState(false);
  const ask = list[i];
  const who = night.here.find((p) => p.id === ask.id)!;
  // 동그라미 모양은 저장하지 않는다. 다시 열면 새로 그린 원이 보인다
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  const said = night.asks.find((a) => a.id === ask.id)?.ring;
  const ring = drawn?.id === ask.id ? drawn : said ? { id: ask.id, shape: madeUp(who.no + 40) } : null;
  const same = sameLevel(night, ask, people).slice(0, 2);
  const wipe = () => {
    setDrawn(null);
    set(reply(night, ask, null));
  };
  const go = (answer: boolean | null) => {
    const after = reply(night, ask, answer);
    if (i + 1 === list.length) return set({ ...after, stage: "star" });
    set(after);
    setMissed(false);
    setI(i + 1);
  };
  return (
    <>
      <div className={css.top}>
        <b>{vestText(who.team, who.no)}</b>
        <span>{list.length > 1 && `${i + 1} / ${list.length}`}</span>
      </div>
      <div className={ui.ask}>
        <h1 className={ui.h1}>
          {stepName(ask.level)}에서
          <br />뛸 만한가요?
        </h1>
        {same.length > 0 && (
          <p className={css.same}>
            오늘 {stepName(ask.level)}는 {same.map((p) => vestText(p.team, p.no)).join(", ")}이에요
          </p>
        )}
      </div>
      <Paper key={ask.id} className={css.one} size={92} line={9} value={ring} onDraw={setDrawn} onMiss={() => (setMissed(true), wipe())}>
        <Key team={who.team} no={who.no} size={104} data-pick={who.id} data-pen={VESTS[who.team].red} aria-pressed={!!ring} />
      </Paper>
      <div className={ui.send}>
        <p aria-live="polite">{ring ? "동그라미를 그렸어요" : missed ? "번호를 감싸듯이 그려 주세요" : "뛸 만하면 동그라미를 그려 주세요"}</p>
        {ring ? (
          <button type="button" className={ui.cta} onClick={() => go(true)}>
            다음
          </button>
        ) : (
          <button type="button" className={`${ui.cta} ${css.not}`} onClick={() => go(false)}>
            아직이에요
          </button>
        )}
        <button type="button" className={ui.skip} onClick={() => (ring ? wipe() : go(null))}>
          {ring ? "지우기" : "못 봤어요"}
        </button>
      </div>
    </>
  );
}

/** 오늘의 원픽. 매니저가 혼자 정하고, 두 바퀴 원으로 남는다 */
export function Star({ night, set, finish }: Pick<StepProps, "night" | "set"> & { finish: () => Promise<void> }) {
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const teams = [...new Set(night.here.map((p) => p.team))].sort();
  const star = night.here.find((p) => p.id === night.star?.id);
  const did = star && report(night).results.find((r) => r.id === star.id);
  return (
    <>
      <div className={ui.ask}>
        <h1 className={ui.h1}>오늘 가장 빛난 한 명에게 동그라미를 그려 주세요</h1>
      </div>
      <Paper
        size={32}
        line={4.5}
        twice
        value={night.star}
        onDraw={(d) => {
          setError("");
          set({ ...night, star: d });
        }}
        onMiss={() => {
          setMissed(true);
          set({ ...night, star: null });
        }}
      >
        {teams.map((t) => {
          const list = night.here.filter((p) => p.team === t).sort((a, b) => a.no - b.no);
          const row = list.length > 8 ? Math.ceil(list.length / 2) : Math.max(6, list.length);
          const v = VESTS[t];
          return (
            <div key={t} role="group" aria-label={`${v.name} 팀`} className={`${ui.team} ${css.line}`} style={{ background: v.name === "흰색" ? "var(--fill)" : v.bg, color: v.text, gridTemplateColumns: `repeat(${row}, 1fr)` }}>
              <span>{v.name}</span>
              {list.map((p) => (
                <button key={p.id} type="button" data-pick={p.id} data-pen={v.red} aria-pressed={star === p} aria-label={vestText(t, p.no)}>
                  <Digits text={p.no} height={row > 6 ? 30 : 38} color={v.ink} />
                </button>
              ))}
            </div>
          );
        })}
      </Paper>
      <div className={ui.send}>
        <p aria-live="polite">
          {error ||
            (star ? (
              <>
                <b>{vestText(star.team, star.no)}</b>
                {did ? `, 오늘 ${did.points}점에 굿플레이 ${did.good}번` : "이 오늘의 원픽이에요"}
              </>
            ) : missed ? (
              "번호 하나를 감싸듯이 그려 주세요"
            ) : (
              "오늘의 원픽은 매니저가 정해요"
            ))}
        </p>
        <button
          type="button"
          className={ui.cta}
          disabled={!star || busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            await finish().catch((e: unknown) => setError(errorText(e)));
            setBusy(false);
          }}
        >
          {busy ? "보내는 중" : "기록 보내기"}
        </button>
        <button type="button" className={ui.skip} onClick={() => set({ ...night, stage: "done" })}>
          기록 다시 보기
        </button>
      </div>
    </>
  );
}

/** 오늘 기록이 나왔다. 원픽을 불러 주고 QR을 보여 준다. QR을 찍으면 칭찬하고 기록을 여는 화면으로 간다. 하루가 지나서 고치러 들어왔으면 QR은 없다 */
export function End({ night, set, match, finish }: StepProps & { finish: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const star = night.here.find((p) => p.id === night.star?.id);
  const [over] = useState(() => Date.now() > Date.parse(match.starts_at) + match.minutes * 60_000 + 86400_000);
  const url = `${location.origin}/match/${match.id}/after`;
  const qr = useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(url, { border: 0, whiteColor: "#ffffff", blackColor: "#191F28" }))}`, [url]);
  return (
    <>
      <div className={css.top}>
        <b>픽업 끝</b>
        <span>{monthDay(match.starts_at)}</span>
      </div>
      <div className={css.done}>
        <h1 className={ui.h1}>
          {over ? "지난 픽업의" : star ? "오늘의 원픽은" : "오늘 기록이"}
          <br />
          {over ? "기록이에요" : star ? `${vestText(star.team, star.no)}!` : "나왔어요"}
        </h1>
        <p>{over ? "칭찬은 끝났어요. 기록은 고칠 수 있어요." : `${star ? "원픽을 불러 주고, " : ""}조끼를 벗기 전에 이 QR을 보여 주세요. 세 명을 칭찬하면 자기 기록이 바로 열려요.`}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!over && <img src={qr} alt="오늘 기록을 여는 QR 코드" className={css.qr} />}
      </div>
      <div className={`${css.part} ${css.last}`}>
        <p aria-live="polite">{error || (night.unsent ? "고친 기록은 아직 보내지 않았어요" : "기록은 모두 보냈어요. 이 화면을 닫아도 돼요.")}</p>
        {night.unsent && (
          <button
            type="button"
            className={ui.cta}
            style={{ marginTop: 14 }}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              await finish().catch((e: unknown) => setError(errorText(e)));
              setBusy(false);
            }}
          >
            {busy ? "보내는 중" : "고친 기록 보내기"}
          </button>
        )}
        <button type="button" className={ui.skip} onClick={() => setOpen(true)}>
          기록 고치기
        </button>
      </div>
      {open && <Games night={night} set={set} onClose={() => setOpen(false)} />}
    </>
  );
}
