"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Card } from "@/lib/card";
import { isSampleMode, loadMyCard } from "@/lib/cards";
import { preloadKakao, shareToKakao } from "@/lib/kakaoShare";
import { dateText, firstDay, loadWeek, rememberDay, setWaiting, timeText, WEEKDAYS, type MatchSlot } from "@/lib/match";
import { KakaoButton } from "./KakaoButton";
import { Logo } from "./MapToggle";
import { MiniCard } from "./PlayerCard";
import { TabBar } from "./TabBar";

const cta = "flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press disabled:opacity-60";

export function MatchWeek() {
  const [slots, setSlots] = useState<MatchSlot[] | null>(null);
  const [mine, setMine] = useState<Card | null>(null);
  const [day, setDay] = useState(0);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    preloadKakao();
    Promise.all([loadWeek(), loadMyCard()])
      .then(([week, card]) => {
        const asked = Number(new URLSearchParams(location.search).get("d"));
        setSlots(week);
        setMine(card);
        setDay(week.some((s) => s.weekday === asked) ? asked : firstDay(week, new Date().getDay() || 7));
      })
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);

  const change = useCallback(async (slot: MatchSlot, on: boolean) => {
    setBusy(slot.id);
    try {
      await setWaiting(slot.id, on);
    } catch (e) {
      console.error("줄 서기 실패:", e);
      setMessage("저장하지 못했어요. 다시 시도해 주세요.");
      setBusy(null);
      return;
    }
    // 저장은 됐으니, 새로 불러오지 못해도 내 자리는 바로 바꿔 준다.
    setSlots((s) => s && s.map((x) => (x.id === slot.id && x.joined !== on ? { ...x, joined: on, waiting: x.waiting + (on ? 1 : -1) } : x)));
    loadWeek().then(setSlots).catch(() => {});
    setBusy(null);
  }, []);

  const invite = async (slot: MatchSlot) => {
    const result = await shareToKakao({
      message: `${WEEKDAYS[slot.weekday - 1]}요일 ${timeText(slot.starts)}에 농구할 사람?`,
      description: slot.open ? `${dateText(slot.open.date)} · ${slot.open.venue}` : "많이 모인 시간부터 매치가 열려요",
      url: `${location.origin}/match?d=${slot.weekday}`,
      imageUrl: `${location.origin}/brand/about.png`,
      button: "나도 갈래요",
    });
    if (result === "copied") setMessage("링크를 복사했어요");
  };

  const count = (d: number) => (slots ?? []).filter((s) => s.weekday === d).reduce((a, s) => a + s.waiting, 0);

  return (
    <main className="mx-auto min-h-dvh max-w-[480px] bg-bg px-5 pt-[max(16px,env(safe-area-inset-top))] pb-28">
      <Logo />
      <h1 className="mt-5 text-[30px] leading-tight font-extrabold tracking-[-1px]">이번 주 매치</h1>
      <p className="mt-1.5 text-[16px] font-medium text-t2">언제 뛰고 싶어요? 많이 모인 시간부터 열어요.</p>

      {failed ? (
        <div className="mt-10 rounded-[22px] bg-white p-6 text-center">
          <p className="text-[17px] font-bold">매치를 불러오지 못했어요</p>
          <button type="button" onClick={() => location.reload()} className="mt-4 h-12 rounded-2xl bg-fill px-6 text-[16px] font-bold">
            다시 불러오기
          </button>
        </div>
      ) : !slots ? (
        <p className="mt-16 text-center text-[15px] font-semibold text-[#6B7684]">불러오는 중…</p>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((label, i) => {
              const d = i + 1;
              const today = slots.filter((s) => s.weekday === d);
              const on = d === day;
              const open = today.some((s) => s.open);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${label}요일, ${open ? "매치 열림, " : ""}${count(d)}명`}
                  disabled={!today.length}
                  onClick={() => {
                    setDay(d);
                    window.history.replaceState(null, "", `/match?d=${d}`);
                  }}
                  className={`relative flex h-[68px] flex-col items-center justify-center rounded-2xl disabled:opacity-35 ${on ? "bg-t1 text-white" : "bg-white"}`}
                >
                  <span className="text-[16px] font-extrabold">{label}</span>
                  <span className={`text-[13px] font-semibold ${on ? "text-white/80" : "text-[#6B7684]"}`}>{count(d)}명</span>
                  {open && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand" />}
                </button>
              );
            })}
          </div>

          {slots
            .filter((s) => s.weekday === day)
            .map((s) => (
              <Slot key={s.id} slot={s} mine={mine} busy={busy === s.id} onChange={(on) => change(s, on)} onInvite={() => invite(s)} />
            ))}
          {!slots.length && <p className="mt-16 text-center text-[16px] font-semibold text-t2">아직 정한 시간이 없어요. 곧 올릴게요.</p>}

          <p className="mt-4 px-1 text-[14px] leading-relaxed font-medium text-[#6B7684]">
            {isSampleMode() ? "연습 모드라서 이 브라우저에만 저장돼요. " : ""}
            여러 날을 골라도 돼요. 알림은 아직 없어서, 매치가 열렸는지 여기서 확인해 주세요.
          </p>
        </>
      )}

      {message && (
        <p role="status" className="fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-[448px] rounded-2xl bg-t1/95 px-4 py-3.5 text-[15px] font-semibold text-white">
          {message}
        </p>
      )}
      <TabBar active="match" />
    </main>
  );
}

function Slot({ slot, mine, busy, onChange, onInvite }: { slot: MatchSlot; mine: Card | null; busy: boolean; onChange: (on: boolean) => void; onInvite: () => void }) {
  const { open, waiting, capacity, joined } = slot;
  const shown = (joined && mine ? [mine, ...slot.cards] : slot.cards).slice(0, capacity);
  const closed = Math.max(0, Math.min(waiting, capacity) - shown.length); // 카드를 공개하지 않은 사람
  const empty = Math.max(0, capacity - shown.length - closed);
  const left = capacity - waiting;

  return (
    <section className="mt-3 rounded-[22px] bg-white p-5">
      <span className={`inline-flex h-8 items-center rounded-full px-3 text-[14px] font-bold ${open ? "bg-t1 text-white" : "bg-brand-tint text-[#B4531D]"}`}>
        {open ? "매치가 열려요" : "열릴 후보예요"}
      </span>
      <h2 className="mt-3 text-[26px] leading-tight font-extrabold tracking-[-0.8px]">
        {open ? `${dateText(open.date)} ` : ""}
        {WEEKDAYS[slot.weekday - 1]}요일 {timeText(slot.starts)}
      </h2>
      <p className="mt-1 text-[15px] font-medium text-t2">
        {slot.starts}~{slot.ends} · {open ? `${open.venue} · ${open.fee ? `${open.fee.toLocaleString()}원` : "무료"}` : `${slot.area} · 장소를 알아보고 있어요`}
      </p>

      <div className="mt-5 grid gap-2.5">
        {open && (
          <a href={open.url} target="_blank" rel="noreferrer" className={cta}>
            신청하러 가기
          </a>
        )}
        {!mine ? (
          !open && (
            <Link href="/card/new" onClick={() => rememberDay(slot.weekday)} className={cta}>
              카드 만들고 줄 서기
            </Link>
          )
        ) : joined ? (
          <>
            <KakaoButton onClick={onInvite}>친구도 부르기</KakaoButton>
            <button type="button" disabled={busy} onClick={() => onChange(false)} className="h-12 rounded-2xl text-[16px] font-bold text-t2 disabled:opacity-60">
              {open ? "줄에서 빠질게요" : "못 갈 것 같아요"}
            </button>
          </>
        ) : (
          !open && (
            <button type="button" disabled={busy} onClick={() => onChange(true)} className={cta}>
              열리면 갈래요
            </button>
          )
        )}
      </div>
      {!open && <p className="mt-3 text-center text-[14px] font-medium text-[#6B7684]">아직 신청이 아니에요. 돈도 내지 않아요.</p>}
      {joined && mine && !mine.is_public && (
        <p className="mt-1.5 text-center text-[14px] font-medium text-[#6B7684]">
          내 카드는 비공개라 다른 사람에겐 회색으로 보여요.{" "}
          <Link href="/me" className="underline underline-offset-2">
            공개하기
          </Link>
        </p>
      )}

      <p className="mt-6 text-[17px] font-bold">
        {waiting === 0 ? "아직 아무도 없어요. 첫 번째로 서 볼래요?" : open ? `${waiting}명이 기다렸어요` : left > 0 ? `${waiting}명 모였어요. ${left}명 더 있으면 세 팀이에요` : `${waiting}명 모였어요. 세 팀이 다 찼어요`}
      </p>
      <ul className="mt-3 grid grid-cols-5 gap-1.5">
        {shown.map((c, i) => {
          const me = joined && i === 0 && mine;
          return (
            <li key={c.slug} className={me ? "rounded-[12px] outline-[3px] outline-t1" : ""}>
              {me ? <MiniCard card={c} /> : (
                <Link href={`/p/${c.slug}`}>
                  <MiniCard card={c} />
                </Link>
              )}
            </li>
          );
        })}
        {Array.from({ length: closed }, (_, i) => (
          <li key={`c${i}`} aria-label="카드를 공개하지 않은 사람" className="flex aspect-[106/142] items-center justify-center rounded-[9px] bg-[#D5DAE0]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden>
              <circle cx="12" cy="8" r="4.500" />
              <path d="M3.500 21a8.500 8.500 0 0 1 17 0z" />
            </svg>
          </li>
        ))}
        {Array.from({ length: empty }, (_, i) => (
          <li key={`e${i}`} aria-hidden className="aspect-[106/142] rounded-[9px] border-[1.5px] border-dashed border-[#C4CAD1]" />
        ))}
      </ul>
      {closed > 0 && <p className="mt-2.5 text-[14px] font-medium text-[#6B7684]">회색은 카드를 공개하지 않은 사람이에요</p>}
    </section>
  );
}
