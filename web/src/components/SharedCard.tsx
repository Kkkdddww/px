"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Card } from "@/lib/card";
import { isSampleMode, loadMyCard } from "@/lib/cards";
import { FlipCard } from "./FlipCard";
import { BackLink } from "./MatchUi";

export function SharedCard({ slug, card: loaded }: { slug: string; card: Card | "none" | "error" }) {
  const [mine, setMine] = useState<Card | null>(null);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    loadMyCard().then(setMine).catch(() => {});
  }, []);

  // 샘플 모드에서는 내 카드가 이 브라우저에만 있다.
  const card = typeof loaded === "object" ? loaded : isSampleMode() && mine?.slug === slug ? mine : null;
  const cta = "flex h-14 w-full items-center justify-center rounded-2xl text-[17px] font-bold";

  if (!card)
    return (
      <div className="relative mx-auto flex min-h-dvh max-w-[420px] flex-col items-center justify-center px-6 text-center text-white">
        <div className="absolute top-[max(8px,env(safe-area-inset-top))] left-5">
          <BackLink href="/" />
        </div>
        <h1 className="text-[26px] font-extrabold tracking-[-0.6px]">
          {loaded === "error" ? "카드를 불러오지 못했어요" : "이 카드는 지금 볼 수 없어요"}
        </h1>
        <p className="mt-2 mb-8 text-[15px] font-medium text-t4">
          {loaded === "error" ? "잠시 후 다시 열어 주세요" : "주인이 지웠거나 주소가 달라요"}
        </p>
        <Link href="/" className={`${cta} bg-brand text-white`}>
          탭인 둘러보기
        </Link>
      </div>
    );

  return (
    <div className="mx-auto flex min-h-dvh max-w-[420px] flex-col px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <div className="text-white">
        <BackLink href="/" />
      </div>
      <h1 className="sr-only">{card.name}의 농구 카드</h1>
      <div className="mx-auto my-auto w-full max-w-[350px]">
        <FlipCard card={card} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
        <p className="mt-4 text-center text-sm font-medium text-t4">카드를 누르면 뒤집혀요</p>
      </div>
      <Link href={mine ? "/me" : "/card/new"} className={`${cta} mt-6 bg-brand text-white active:bg-brand-press`}>
        {mine ? "내 카드 보기" : "나도 카드 만들기"}
      </Link>
    </div>
  );
}
