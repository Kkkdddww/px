"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { preloadKakao, shareToKakao, shareUrls } from "@/lib/kakaoShare";
import { shareMessage } from "@/lib/share";
import type { CourtWithLive } from "@/lib/courts";
import { planTimeText, type MyPlan } from "@/lib/plans";
import { PlanChart } from "./PlanChart";
import { TimePicker } from "./TimePicker";
import {
  BUCKET_LABEL,
  freshnessText,
  STATE_SUMMARY,
  type CourtStatus,
  type GameState,
  type HeadcountBucket,
} from "@/lib/status";

// 상태 블록 색: 배경(연한 색) · 큰 글씨(진한 색)
const TONE: Record<GameState, { bg: string; fg: string }> = {
  one_more: { bg: "var(--color-brand-tint)", fg: "var(--color-brand-deep)" },
  game: { bg: "#E8F7EF", fg: "#1E8E58" },
  shoot: { bg: "#EDF3FD", fg: "#4A78C4" },
  wait: { bg: "#FDEDED", fg: "#D04545" },
  empty: { bg: "var(--color-fill)", fg: "var(--color-t2)" },
  unknown: { bg: "var(--color-fill)", fg: "var(--color-t2)" },
};

const CONDITION_LABEL: Record<string, string> = {
  wet: "바닥 젖음",
  lights_out: "조명 꺼짐",
  event: "행사·대관 중",
  no_net: "그물 없음",
};

interface Props {
  court: CourtWithLive;
  status: CourtStatus;
  now: Date;
  myPlan: MyPlan | null;
  onClose: () => void;
  onPlan: (at: Date) => void;
  onCancelPlan: () => void;
  onToast: (text: string) => void;
}

export function CourtSheet({ court, status, now, myPlan, onClose, onPlan, onCancelPlan, onToast }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [picking, setPicking] = useState(false);
  const [dragY, setDragY] = useState(0);
  const drag = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = e.clientY;
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (drag.current !== null) setDragY(e.clientY - drag.current);
  };
  const onPointerUp = () => {
    if (drag.current === null) return;
    drag.current = null;
    setDragging(false);
    if (dragY > 80) {
      if (expanded) setExpanded(false);
      else onClose();
    } else if (dragY < -60) setExpanded(true);
    else if (Math.abs(dragY) < 4) setExpanded((v) => !v); // 손잡이 탭
    setDragY(0);
  };

  // 공유 링크에는 QR 키를 넣지 않는다.
  const share = async () => {
    const r = await shareToKakao({
      message: shareMessage(court.name, court.live?.headcount ?? null, status.state, status.freeHoop),
      description: `${court.name} · 탭인에서 지금 상황 보기`,
      ...shareUrls(court.slug),
    });
    if (r === "copied") onToast("링크를 복사했어요");
  };

  useEffect(preloadKakao, []);

  const live = court.live;
  const tone = TONE[status.state];
  const dim = status.freshness === "stale";
  const offHour = court.lights_off ? Number(court.lights_off.slice(0, 2)) : null;

  return (
    <>
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="fixed inset-0 z-40 mx-auto max-w-[480px] bg-black/20"
      />
      <section
        role="dialog"
        aria-label={court.name}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-[480px] flex-col rounded-t-[26px] bg-white shadow-[0_-8px_30px_rgba(0,0,0,.12)]"
        style={{
          maxHeight: expanded ? "92dvh" : "64dvh",
          transform: `translateY(${Math.max(dragY, -40)}px)`,
          transition: dragging ? "none" : "transform .2s, max-height .25s",
        }}
      >
        <div
          className="cursor-grab touch-none px-[22px] pt-2.5"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="mx-auto mb-4 h-[5px] w-[38px] rounded-[3px] bg-line" />
        </div>

        <div className="overflow-y-auto overscroll-contain px-[22px]">
          {/* 헤더 */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[22px] font-extrabold tracking-[-0.6px]">{court.name}</h2>
              <p className="mt-1.5 text-sm font-medium text-t3">{court.address ?? ""}</p>
            </div>
            <button
              type="button"
              onClick={share}
              aria-label="공유"
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-fill"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4E5968" strokeWidth="2.2" strokeLinecap="round">
                <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5" />
              </svg>
            </button>
          </div>

          {/* 지금 상태 */}
          <div className="mt-5 rounded-[20px] p-5" style={{ background: tone.bg }}>
            {status.state === "unknown" ? (
              <>
                <p className="text-[22px] font-extrabold tracking-[-0.6px] text-t2">오늘 아직 제보가 없어요</p>
                <p className="mt-2 text-sm font-medium text-t2">가서 첫 탭인 해주세요</p>
              </>
            ) : (
              <>
                <p
                  className="text-[24px] font-extrabold tracking-[-0.6px]"
                  style={{ color: dim ? "var(--color-t2)" : tone.fg }}
                >
                  {STATE_SUMMARY[status.state]}
                  {status.freeHoop && <span className="ml-2 align-middle text-[15px] font-bold text-t2">· 빈 골대 있음</span>}
                </p>
                <div className="mt-2 flex justify-between text-sm font-medium text-t2">
                  <span>
                    {live?.headcount ? `약 ${BUCKET_LABEL[live.headcount as HeadcountBucket]}` : ""} · 골대 {court.hoops}개
                  </span>
                  <span>
                    {status.tentative
                      ? "확인 중"
                      : (live?.confirmations ?? 0) > 1
                        ? `${live?.confirmations}명 확인`
                        : ""}
                    {status.tentative || (live?.confirmations ?? 0) > 1 ? " · " : ""}
                    {dim ? `${freshnessText(status)} 기준` : `${freshnessText(status)} 제보`}
                  </span>
                </div>
              </>
            )}
            {(live?.conditions ?? []).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {live!.conditions.map((c) => (
                  <span key={c} className="rounded-lg bg-white/80 px-2 py-1 text-xs font-bold text-[#D04545]">
                    ⚠ {CONDITION_LABEL[c] ?? c}
                  </span>
                ))}
              </div>
            )}
          </div>

          <PlanChart court={court} now={now} />

          {/* 코트 정보 */}
          <h3 className="mt-[22px] mb-3 text-[15px] font-bold">코트 정보</h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              court.full_court ? "풀코트" : "반코트",
              `골대 ${court.hoops}`,
              court.lights ? (court.lights_off ? `조명 · ${offHour}시 소등` : "조명 있음") : "조명 없음",
              court.surface,
              court.open_hours,
              ...court.vibe_tags,
              ...court.amenities,
            ]
              .filter(Boolean)
              .map((t) => (
                <span key={t} className="rounded-[10px] bg-fill px-2.5 py-[7px] text-[13px] font-semibold text-t2">
                  {t}
                </span>
              ))}
          </div>
          {court.is_sample && <p className="mt-3 text-xs font-medium text-t3">샘플 코트예요. 실제 코트가 아니에요.</p>}
          <div className="h-4" />
        </div>

        {/* 하단 고정 버튼 */}
        <div className="border-t border-line/60 px-[22px] pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
          {myPlan && (
            <p className="mb-2.5 flex items-center justify-between text-sm font-semibold text-t2">
              <span>
                <b className="text-brand-deep">{planTimeText(myPlan.plannedAt, now)}</b>
                {planTimeText(myPlan.plannedAt, now) === "지금" ? " 가는 중으로 표시했어요" : "에 간다고 표시했어요"}
              </span>
              <button type="button" onClick={onCancelPlan} className="text-t3 underline underline-offset-2">
                취소
              </button>
            </p>
          )}
          <div className="flex gap-2">
            <Link
              href={`/tapin?c=${court.slug}`}
              className="flex h-14 basis-[38%] items-center justify-center rounded-2xl bg-fill text-[17px] font-bold text-t1"
            >
              탭인
            </Link>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="h-14 flex-1 rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press"
            >
              {myPlan ? "시간 바꾸기" : "갈게요"}
            </button>
          </div>
        </div>
      </section>

      {picking && (
        <TimePicker
          now={now}
          lightsOff={court.lights_off}
          onClose={() => setPicking(false)}
          onPick={(at) => {
            setPicking(false);
            onPlan(at);
          }}
        />
      )}
    </>
  );
}
