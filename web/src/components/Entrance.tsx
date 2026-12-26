"use client";

import { useEffect, useRef, useState } from "react";
import { cardTheme, POSITION_LABEL, regionText, serialText, type Card } from "@/lib/card";
import { KakaoButton } from "./KakaoButton";
import { PlayerCard } from "./PlayerCard";

// globals.css의 .enter-* 시간과 맞춘다.
const SLAM_AT = 1500;
const DONE_AT = 4300;

/** 카드를 처음 만들었을 때: 동네 → 포지션 → 등번호 쿵 → 이름 → 카드. 누르면 건너뛴다. */
export function Entrance({ card, onClose, onShare, onStory }: { card: Card; onClose: () => void; onShare: () => void; onStory: () => void }) {
  const [done, setDone] = useState(false);
  const closer = useRef<HTMLButtonElement>(null);
  const t = cardTheme(card);
  const serial = serialText(card);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const slam = setTimeout(() => !still && navigator.vibrate?.(60), SLAM_AT);
    const end = setTimeout(() => setDone(true), still ? 0 : DONE_AT);
    // 뒤 화면이 같이 움직이지 않게 한다.
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(slam);
      clearTimeout(end);
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (done) closer.current?.focus({ preventScroll: true });
  }, [done]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`선수 입장. ${regionText(card)}, ${POSITION_LABEL[card.position]}, ${card.jersey}번, ${card.name}`}
      className="fixed inset-0 z-40 overflow-hidden overscroll-contain bg-t1 text-white"
    >
      {!done && (
        <button type="button" aria-label="건너뛰기" onClick={() => setDone(true)} className="absolute inset-0 z-10 flex items-end justify-center pb-[max(28px,env(safe-area-inset-bottom))]">
          <span className="rounded-full bg-black/45 px-3.5 py-1.5 text-sm font-semibold text-white">누르면 건너뛰어요</span>
        </button>
      )}
      {!done && (
        <div aria-hidden className="enter-stage absolute inset-0 flex items-center justify-center text-center font-extrabold">
          <p className="enter-line absolute px-6 text-[clamp(38px,12vw,60px)] leading-tight tracking-[-0.03em]">{regionText(card)}</p>
          <p className="enter-line absolute px-6 text-[clamp(44px,14vw,70px)] leading-tight tracking-[-0.03em]" style={{ animationDelay: "0.8s" }}>{POSITION_LABEL[card.position]}</p>
          <div className="enter-flood absolute h-[150vmax] w-[150vmax] rounded-full" style={{ background: t.bg }} />
          <div className="enter-number absolute flex flex-col items-center" style={{ color: t.ink }}>
            <span className="text-[min(74vw,380px)] leading-[.82] tracking-[-0.06em]">{card.jersey}</span>
            <span className="enter-name mt-6 whitespace-nowrap tracking-[-0.04em]" style={{ fontSize: `min(${Math.min(24, 88 / card.name.length)}vw, ${Math.min(110, 420 / card.name.length)}px)`, lineHeight: 1.2 }}>
              {card.name}
            </span>
          </div>
          <div className="enter-dark absolute inset-0 bg-t1" />
        </div>
      )}
      <div className="relative mx-auto flex h-full max-w-[480px] flex-col items-center justify-center gap-5 overflow-y-auto px-5 py-6">
        <div className={`w-[min(78vw,330px,calc((100dvh-250px)*.603))] shrink-0 ${done ? "" : "enter-card"}`}>
          <PlayerCard card={card} />
        </div>
        <div className={`w-full transition-opacity duration-300 ${done ? "" : "pointer-events-none opacity-0"}`} aria-hidden={!done} inert={!done}>
          {serial && <p className="mb-3 text-center text-[17px] font-bold">{serial} 카드예요</p>}
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onStory} className="h-14 rounded-2xl bg-white text-[16px] font-bold text-t1">
              스토리에 올리기
            </button>
            <KakaoButton onClick={onShare}>친구한테</KakaoButton>
          </div>
          <button ref={closer} type="button" onClick={onClose} className="mx-auto mt-1 block p-3 text-[15px] font-semibold text-t4 outline-offset-0">
            내 카드로 가기
          </button>
        </div>
      </div>
    </div>
  );
}
