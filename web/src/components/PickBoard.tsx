import { useState } from "react";
import { VESTS, vestText } from "@/lib/vest";
import { Digits } from "./Drawn";
import { BackLink } from "./MatchUi";
import { Paper, type Drawn } from "./Paper";
import css from "./pickboard.module.css";
import ui from "./screen.module.css";

export interface Player {
  id: string;
  team: number;
  no: number;
}

/** 원픽 뽑기: 상대 팀에서 다음엔 같이 뛰고 싶은 한 명의 번호에 원을 그린다. 펜은 내 조끼 색이다. */
export function PickBoard({ label, team, rivals, value, busy, error, onDraw, onCast, onSkip }: {
  label: string;
  team: number;
  rivals: Player[];
  value: Drawn | null;
  busy: boolean;
  error: string;
  onDraw: (d: Drawn | null) => void;
  onCast: () => void;
  onSkip: () => void;
}) {
  const [missed, setMissed] = useState(false);
  const teams = [...new Set(rivals.map((p) => p.team))].sort().map((t) => {
    const list = rivals.filter((p) => p.team === t).sort((a, b) => a.no - b.no);
    const [cols, size] = list.length > 8 ? [5, 40] : list.length > 6 ? [4, 48] : [3, 54];
    return { t, list, cols, size };
  });
  const rows = teams.reduce((a, { list, cols }) => a + Math.ceil(list.length / cols), 0);
  const chosen = rivals.find((p) => p.id === value?.id);
  return (
    <main className={ui.screen} style={{ "--teams": teams.length, "--rows": rows } as React.CSSProperties}>
      <div className={css.top}>
        <BackLink href="/profile" />
        <button type="button" onClick={onSkip}>
          건너뛰기
        </button>
      </div>
      <div className={ui.ask}>
        <p className={ui.label}>{label}</p>
        <h1 className={ui.h1}>다음엔 같은 팀으로 뛰고 싶은 사람에게 원을 그려 주세요</h1>
      </div>
      <Paper
        className={css.board}
        value={value}
        onDraw={onDraw}
        onMiss={() => {
          setMissed(true);
          onDraw(null);
        }}
      >
        {teams.map(({ t, list, cols, size }) => {
          const v = VESTS[t];
          return (
            <div key={t} role="group" aria-label={`${v.name} 팀`} className={ui.team} style={{ background: v.name === "흰색" ? "var(--fill)" : v.bg, color: v.text, gridTemplateColumns: `repeat(${cols}, 1fr)`, "--digit": `${size}px` } as React.CSSProperties}>
              <span>{v.name}</span>
              {list.map((p) => (
                <button key={p.id} type="button" data-pick={p.id} data-pen={VESTS[team].pen} aria-pressed={p === chosen} aria-label={vestText(t, p.no)}>
                  <Digits text={p.no} height={size} color={v.ink} />
                </button>
              ))}
            </div>
          );
        })}
      </Paper>
      <div className={ui.send}>
        <p aria-live="polite">
          {error ||
            (chosen ? (
              <>
                <b>{vestText(chosen.team, chosen.no)}</b>을 골랐어요. 누가 골랐는지는 보이지 않아요
              </>
            ) : missed ? (
              "번호 하나를 감싸듯이 그려 주세요"
            ) : (
              "손가락으로 그리거나 번호를 눌러요"
            ))}
        </p>
        <button type="button" className={ui.cta} disabled={!chosen || busy} onClick={onCast}>
          {busy ? "보내는 중" : "원픽으로 뽑기"}
        </button>
      </div>
    </main>
  );
}
