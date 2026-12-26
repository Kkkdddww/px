"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EXAMPLE_CARDS, FIRST_EDITION, type Card } from "@/lib/card";
import { loadMyCard, loadPeople, loadRecentCards } from "@/lib/cards";
import { CourtPhoto } from "./CourtPhoto";
import { Logo } from "./MapToggle";
import { PlayerCard, Radar } from "./PlayerCard";

/** 첫 화면: 카드들 사이에 내 자리만 비어 있다. */
export function Landing() {
  const [mine, setMine] = useState<Card | null>(null);
  const [recent, setRecent] = useState<Card[]>([]);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    // 하나가 실패해도 첫 화면은 그대로 쓸 수 있다.
    loadMyCard().then(setMine).catch(() => {});
    loadRecentCards().then(setRecent).catch(() => {});
    loadPeople()
      .then((rows) => setTotal(rows.reduce((a, r) => a + r.total, 0)))
      .catch(() => {});
  }, []);

  // 공개한 카드가 네 장은 있어야 진짜 카드로 채운다. 그 전에는 예시 카드.
  const others = recent.filter((c) => c.slug !== mine?.slug);
  const real = others.length >= 4;
  const side = real ? others : EXAMPLE_CARDS;

  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-clip bg-sky text-white">
      {/* 하늘에서 시작해 골대로 끝나는 배경 */}
      <div className="absolute inset-x-0 bottom-0 -z-10" aria-hidden>
        <CourtPhoto className="h-auto w-full [mask-image:linear-gradient(transparent,#000_45%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#1b2f5c]/30 via-50% to-t1/65" />
      </div>
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-5 pt-[max(16px,env(safe-area-inset-top))]">
        <Logo light />
        <nav className="-mr-2 flex text-[15px] font-bold">
          <Link href="/about" className="hidden p-2 sm:block">
            탭인 소개
          </Link>
          <Link href="/map" className="p-2">
            농구인 지도
          </Link>
          {mine && (
            <Link href="/me" className="p-2">
              내 카드
            </Link>
          )}
        </nav>
      </header>

      <h1 className="mt-9 text-center text-[34px] leading-[1.35] font-extrabold tracking-[-1px] sm:mt-12 sm:text-[52px]">
        농구하면
        <br />
        카드 한 장은 있어야죠
      </h1>

      <div className="mt-9 flex items-center text-t1 justify-center gap-3.5 sm:gap-6">
        <SideCard card={side[2]} className="hidden lg:block" />
        <SideCard card={side[0]} />
        <div className="w-[262px] shrink-0 sm:w-[290px]">
          {mine ? (
            <Link href="/me" className="block rounded-[21px] shadow-[0_18px_50px_rgba(25,31,40,.22)]">
              <PlayerCard card={mine} />
            </Link>
          ) : (
            <EmptyCard />
          )}
        </div>
        <SideCard card={side[1]} />
        <SideCard card={side[3]} className="hidden lg:block" />
      </div>

      <div className="mt-8 px-5 text-center [text-shadow:0_1px_10px_rgba(20,34,68,.75)]">
        {mine ? (
          <p className="text-[17px] font-bold">
            <Link href="/map" className="underline underline-offset-4">
              우리 동네 농구인 보러 가기
            </Link>
          </p>
        ) : (
          (total === null || total < FIRST_EDITION) && (
            <p className="text-[17px] font-bold">처음 1,000명은 1기 카드를 받아요</p>
          )
        )}
        {!real && <p className="mt-1.5 text-sm font-medium">옆에 있는 카드는 예시예요</p>}
      </div>

      <footer className="mt-auto flex justify-center gap-5 px-5 pt-[58vw] pb-[max(24px,env(safe-area-inset-bottom))] text-[13px] font-semibold">
        <Link href="/about">탭인 소개</Link>
        <Link href="/courts">코트 지도</Link>
        <Link href="/privacy">개인정보 처리방침</Link>
      </footer>
    </main>
  );
}

function SideCard({ card, className = "" }: { card: Card; className?: string }) {
  return (
    <div className={`w-[236px] shrink-0 ${className}`}>
      <PlayerCard card={card} />
    </div>
  );
}

function EmptyCard() {
  return (
    <div className="flex aspect-[350/580] flex-col items-center rounded-[28px] bg-white p-[18px] text-center shadow-[0_18px_50px_rgba(25,31,40,.22)]">
      <div className="my-auto w-full">
        <svg viewBox="0 0 200 190" className="mx-auto w-[62%]" aria-hidden>
          <Radar cx={100} cy={100} r={82} stats={null} ink="#191F28" shape="none" grid={0.16} />
          <text x="100" y="124" textAnchor="middle" fontWeight="800" fontSize="70" fill="#F08A4B">
            ?
          </text>
        </svg>
        <p className="mt-4 text-[26px] font-extrabold tracking-[-0.6px]">여기 비었어요</p>
        <p className="mt-0.5 text-base font-medium text-[#6B7684]">1분이면 만들어요</p>
      </div>
      <Link
        href="/card/new"
        className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press"
      >
        내 카드 만들기
      </Link>
    </div>
  );
}
