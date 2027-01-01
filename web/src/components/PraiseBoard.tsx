import Link from "next/link";
import { useState } from "react";
import { countText, PRAISE_ASKS, PRAISE_OPEN, PRAISE_WHO, type PraiseKey } from "@/lib/match";
import { VESTS, vestText } from "@/lib/vest";
import { Digits } from "./Drawn";
import { BackButton, BackLink } from "./MatchUi";
import { Paper, type Drawn } from "./Paper";
import css from "./praise.module.css";
import ui from "./screen.module.css";

export interface Player {
  id: string;
  team: number;
  no: number;
}
/** 말마다 그린 원 */
export type Praised = Partial<Record<PraiseKey, Drawn>>;
/** 물을 말들. 세 명만 고르고 마쳐도 다섯 가지가 고르게 쌓이게, 번호마다 다른 말부터 묻는다 */
export function asksFor(me: Player, others: Player[]) {
  const from = (me.team + me.no) % PRAISE_ASKS.length;
  return [...PRAISE_ASKS.slice(from), ...PRAISE_ASKS.slice(0, from)].slice(0, others.length);
}

/** 함께 뛴 모두를 칭찬한다: 묻는 말이 차례로 바뀌고, 말마다 한 명의 번호에 원을 그린다. 셋이면 기록이 열리고 다섯까지 그릴 수 있다. */
export function PraiseBoard({ me, others, value, opens, busy, error, onChange, onSend, onBack }: {
  me: Player;
  others: Player[];
  value: Praised;
  /** 보내면 오늘 기록이 처음 열린다 */
  opens: boolean;
  busy: boolean;
  error: string;
  onChange: (v: Praised) => void;
  onSend: () => void;
  /** 이미 연 기록에서 고치러 왔을 때 돌아가는 함수 */
  onBack?: () => void;
}) {
  const [missed, setMissed] = useState(false);
  const asks = asksFor(me, others);
  const now = asks.find((a) => !value[a.key]);
  const drawn = asks.flatMap((a) => value[a.key] ?? []);
  const left = Math.min(PRAISE_OPEN, asks.length) - drawn.length;
  const more = asks.length - drawn.length;
  const teams = [me.team, ...[...new Set(others.map((p) => p.team))].filter((t) => t !== me.team).sort()].map((t) => ({ t, list: [...others.filter((p) => p.team === t), ...(t === me.team ? [me] : [])].sort((a, b) => a.no - b.no) }));
  const most = Math.max(...teams.map(({ list }) => list.length));
  const cols = most > 8 ? Math.ceil(most / 2) : most;
  const few = cols < 5;
  const digit = few ? 44 : cols > 6 ? 30 : 38;
  const keyOf = (id: string) => asks.find((a) => value[a.key]?.id === id)?.key;
  const draw = (d: Drawn) => {
    setMissed(false);
    const had = keyOf(d.id);
    if (had) return onChange({ ...value, [had]: undefined });
    if (now) onChange({ ...value, [now.key]: d });
  };
  const hint = missed ? "번호 하나를 감싸듯이 그려 주세요" : left > 0 ? (drawn.length ? "다시 누르면 지워져요" : "누가 남겼는지는 보이지 않아요") : more ? `이대로 보내도 돼요. ${countText(more, "명")} 더 고를 수 있어요` : "누가 남겼는지는 보이지 않아요";
  return (
    <main className={ui.screen} style={{ "--rows": teams.reduce((a, { list }) => a + Math.ceil(list.length / cols), 0) } as React.CSSProperties}>
      <div className={css.top}>
        {onBack ? <BackButton onClick={onBack} /> : <BackLink href="/profile" />}
        {!onBack && <Link href="/profile">나중에</Link>}
      </div>
      <div className={ui.ask}>
        <p className={ui.label}>{!opens ? "함께 뛴 사람 칭찬" : left > 0 ? `기록까지 원 ${countText(left, "개")}` : now ? "이제 기록이 열려요" : `원 ${countText(asks.length, "개")}를 다 그렸어요`}</p>
        <h1 key={now?.key ?? "all"} className={`${ui.h1} ${css.turn}`}>
          {now ? `${now.who}에게` : "고마워요"}
          <br />
          {now ? "원을 그려 주세요" : opens ? "이제 기록이 열려요" : "이대로 보낼게요"}
        </h1>
      </div>
      <Paper className={`${css.board} ${few ? css.few : ""}`} size={few ? 42 : 34} line={few ? 6 : 4.5} value={null} kept={drawn} onDraw={draw} onMiss={() => setMissed(true)}>
        {teams.map(({ t, list }) => {
          const v = VESTS[t];
          return (
            <div key={t} role="group" aria-label={`${v.name} 팀${t === me.team ? ", 우리 팀" : ""}`} className={`${ui.team} ${css.team}`} style={{ background: v.name === "흰색" ? "var(--fill)" : v.bg, color: v.text, gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
              <span>{t === me.team ? "우리 팀" : v.name}</span>
              {list.map((p) => {
                if (p === me)
                  return (
                    <div key="me" className={css.me}>
                      <Digits text={p.no} height={digit} color={v.dim} />
                      <em>나</em>
                    </div>
                  );
                const key = keyOf(p.id);
                return (
                  <button key={p.id} type="button" data-pick={p.id} data-pen={t === me.team ? v.own : VESTS[me.team].pen} aria-pressed={!!key} aria-label={`${vestText(t, p.no)}${key ? `, ${PRAISE_WHO[key][1]}` : ""}`}>
                    <Digits text={p.no} height={digit} color={v.ink} />
                    {key && <em style={{ color: v.ink }}>{PRAISE_WHO[key][1]}</em>}
                  </button>
                );
              })}
            </div>
          );
        })}
      </Paper>
      <div className={ui.send}>
        <p aria-live="polite">{error || hint}</p>
        <button type="button" className={ui.cta} disabled={left > 0 || busy} onClick={onSend}>
          {busy ? "보내는 중" : opens ? "보내고 기록 열기" : "칭찬 보내기"}
        </button>
      </div>
    </main>
  );
}
