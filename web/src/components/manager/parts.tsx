import { useEffect, useSyncExternalStore } from "react";
import { Digits, vestBox } from "../Drawn";
import { VESTS, vestText } from "@/lib/vest";
import type { Kept } from "@/lib/keeper";
import type { Night, Pressed } from "@/lib/manager";
import css from "./manager.module.css";

/** 기록지의 한 단계. 바꾼 기록지를 set으로 돌려준다 */
export interface StepProps extends Pick<Kept, "night" | "match" | "people"> {
  set: (night: Night) => void;
}

/** 조끼 색 바탕에 번호 하나. 안에 옅은 동그라미를 넣을 수 있다 */
export function Key({ team, no, size, label = "", faded, children, ...rest }: { team: number; no: number; size: number; label?: string; faded?: boolean } & Omit<React.ComponentProps<"button">, "type" | "style">) {
  return (
    <button type="button" className={css.key} style={{ ...vestBox(team), opacity: faded ? 0.3 : undefined }} aria-label={vestText(team, no) + label} {...rest}>
      <Digits text={no} height={size} color={VESTS[team].ink} />
      {children}
    </button>
  );
}

/** 278 → "4:38" */
export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** 130 → "2분 10초 남기고" */
export const whenText = (at: number | null) => (at === null ? "" : at === 0 ? "끝날 때 " : `${[at >= 60 && `${Math.floor(at / 60)}분`, at % 60 && `${at % 60}초`].filter(Boolean).join(" ")} 남기고 `);
/** "검정 4번 2점" */
export const tapText = (t: Pick<Pressed, "team" | "no" | "kind">) => `${t.no ? vestText(t.team, t.no) : `${VESTS[t.team].name}, 번호 모름`} ${t.kind === "good" ? "굿플레이" : `${t.kind}점`}`;

const tick = (tell: () => void) => {
  const t = setInterval(tell, 500);
  return () => clearInterval(t);
};
/** 지금 시각(ms). 1초마다 바뀐다 */
export const useSecond = () => useSyncExternalStore(tick, () => Math.floor(Date.now() / 1000) * 1000, () => 0);

/** 경기를 적는 동안 화면이 꺼지지 않게 한다. 안 되는 폰에서는 그냥 둔다 */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let gone = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      const next = await navigator.wakeLock.request("screen").catch(() => undefined);
      if (gone) void next?.release();
      else lock = next;
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [on]);
}
