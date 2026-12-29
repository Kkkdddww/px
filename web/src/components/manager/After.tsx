import { useMemo, useState } from "react";
import { renderSVG } from "uqr";
import { fix, scoreOf, totals } from "@/lib/manager";
import { errorText, monthDay } from "@/lib/match";
import { VESTS, vestText } from "@/lib/vest";
import { Digits, Ring } from "../Drawn";
import { Go } from "../Icon";
import { Paper } from "../Paper";
import { Sheet } from "../Sheet";
import ui from "../screen.module.css";
import css from "./manager.module.css";
import type { StepProps } from "./parts";

/** 경기가 다 끝났다. 적은 것을 한 번 보여 주고 마지막 동그라미로 넘어간다 */
export function Done({ night, set, match }: StepProps) {
  const [open, setOpen] = useState(false);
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
        <p>마지막 동그라미 하나가 남았어요</p>
        <button type="button" className={ui.cta} style={{ marginTop: 14 }} onClick={() => set({ ...night, stage: "star" })}>
          오늘의 한 명 고르기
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

/** 오늘 가장 빛난 한 명. 매니저의 원은 두 바퀴라서 원픽에서 원 둘로 친다 */
export function Star({ night, set, finish }: Pick<StepProps, "night" | "set"> & { finish: () => Promise<void> }) {
  const [missed, setMissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const teams = [...new Set(night.here.map((p) => p.team))].sort();
  // 오늘 그린 동그라미가 옅게 남아 있어서 누가 누구였는지 떠올리기 쉽다
  const ringed = new Set(night.looks.map((l) => l.ring));
  const any = night.looks.some((l) => l.ring);
  const star = night.here.find((p) => p.id === night.star?.id);
  return (
    <>
      <div className={ui.ask}>
        {any && <p className={ui.label}>옅은 동그라미는 오늘 경기마다 그린 거예요</p>}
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
              {list.map((p) => {
                const had = ringed.has(p.id);
                return (
                  <button key={p.id} type="button" data-pick={p.id} data-pen={v.red} aria-pressed={star === p} aria-label={vestText(t, p.no) + (had ? ", 오늘 동그라미를 받았어요" : "")}>
                    <Digits text={p.no} height={row > 6 ? 30 : 38} color={v.ink} />
                    {had && <Ring w={row > 6 ? 43 : 54} h={row > 6 ? 42 : 53} color={v.red} seed={p.no + 30} line={2.2} className={css.faint} />}
                  </button>
                );
              })}
            </div>
          );
        })}
      </Paper>
      <div className={ui.send}>
        <p aria-live="polite">
          {error ||
            (star ? (
              <>
                <b>{vestText(star.team, star.no)}</b>, 원픽에서 원 두 개로 쳐요
              </>
            ) : missed ? (
              "번호 하나를 감싸듯이 그려 주세요"
            ) : (
              "매니저의 원은 두 바퀴라서 원 두 개로 쳐요"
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
          {busy ? "보내는 중" : "원픽 뽑기 열기"}
        </button>
        <button type="button" className={ui.skip} onClick={() => set({ ...night, stage: "done" })}>
          기록 다시 보기
        </button>
      </div>
    </>
  );
}

/** 원픽 뽑기를 열었다. QR을 찍으면 뽑는 화면으로 간다. 뽑기가 끝난 뒤에 고치러 들어왔으면 QR은 없다 */
export function End({ night, set, match, finish }: StepProps & { finish: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
          {over ? "지난 픽업의" : "원픽 뽑기를"}
          <br />
          {over ? "기록이에요" : "열었어요"}
        </h1>
        <p>{over ? "원픽 뽑기는 끝났어요. 기록은 고칠 수 있어요." : "뛴 사람들에게 이 QR을 보여 주세요. 내일 이 시간까지 뽑을 수 있고, 결과는 그때 나와요."}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!over && <img src={qr} alt="원픽 뽑기 QR 코드" className={css.qr} />}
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
