"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { POSITIONS, type Card, type Position } from "@/lib/card";
import { isSampleMode, loadMyCard, loadPeople, loadRegionCards } from "@/lib/cards";
import { preloadKakao, shareArea } from "@/lib/kakaoShare";
import { gapText, type Counts } from "@/lib/people";
import { isRegion } from "@/lib/regions";
import { KakaoButton } from "./KakaoButton";
import { BackLink, cta, ctaGray, Failed, Loading, Notice, StepPage, sub, useToast } from "./MatchUi";
import { MiniCard, PlayerCard } from "./PlayerCard";

/** 코트 위 자리 (너비 390, 높이 490 기준) */
const SPOTS: [Position, number, number][] = [
  ["C", 81, 50],
  ["PF", 208, 50],
  ["SF", 20, 206],
  ["SG", 269, 206],
  ["PG", 144, 312],
];
const GROUPS: { name: string; has: Position[] }[] = [
  { name: "모두", has: [...POSITIONS] },
  { name: "가드", has: ["PG", "SG"] },
  { name: "포워드", has: ["SF", "PF"] },
  { name: "센터", has: ["C"] },
];

interface Data {
  /** 새로 온 사람부터 */
  cards: Card[];
  total: number;
  mine: Card | null;
}

/** 한 동네: 코트 위에 포지션마다 한 자리, 아래로 내리면 공개한 카드가 모두 나온다. */
export function AreaPage() {
  const params = useSearchParams();
  const sido = params.get("sido") ?? "";
  const sigungu = params.get("sigungu") ?? "";
  if (!isRegion(sido, sigungu))
    return (
      <StepPage back="/map">
        <Notice title="없는 동네예요">
          <Link href="/map" className={cta}>
            지도 보기
          </Link>
        </Notice>
      </StepPage>
    );
  return <Area key={`${sido} ${sigungu}`} sido={sido} sigungu={sigungu} />;
}

function Area({ sido, sigungu }: { sido: string; sigungu: string }) {
  const [data, setData] = useState<Data | "failed" | null>(null);
  useEffect(() => {
    let on = true;
    preloadKakao();
    const card = loadMyCard().catch((e: unknown) => {
      console.error("내 카드 불러오기 실패:", e);
      return null;
    });
    Promise.all([loadRegionCards(sido, sigungu), loadPeople(), card])
      .then(([cards, rows, mine]) => on && setData({ cards, mine, total: rows.find((r) => r.sido === sido && r.sigungu === sigungu)?.total ?? 0 }))
      .catch((e: unknown) => {
        console.error("동네 농구인 불러오기 실패:", e);
        if (on) setData("failed");
      });
    return () => {
      on = false;
    };
  }, [sido, sigungu]);

  if (data === null || data === "failed") return <StepPage back="/map">{data ? <Failed /> : <Loading />}</StepPage>;
  return <Body sido={sido} sigungu={sigungu} {...data} />;
}

function Body({ sido, sigungu, cards, total, mine }: Data & { sido: string; sigungu: string }) {
  const [group, setGroup] = useState<string | Position>("모두");
  const list = useRef<HTMLElement>(null);
  const { toast, say } = useToast();
  const counts = Object.fromEntries(POSITIONS.map((p) => [p, cards.filter((c) => c.position === p).length])) as Counts;
  const gap = gapText(counts);
  const here = mine?.sido === sido && mine.sigungu === sigungu;
  const add = `/card/new?${new URLSearchParams({ sido, sigungu })}`;
  const has = GROUPS.find((g) => g.name === group)?.has ?? [group as Position];
  const shown = cards.filter((c) => has.includes(c.position));
  const hidden = total - cards.length;

  const share = async () => {
    const result = await shareArea({ sido, sigungu, total, gap });
    if (result === "copied") say("링크를 복사했어요");
    if (result === "failed") say("보내지 못했어요. 다시 시도해 주세요.");
  };

  return (
    <main className="min-h-dvh bg-t1 text-white">
      <div className="mx-auto max-w-[560px]">
        <div className="flex items-center justify-between px-5 pt-[max(8px,env(safe-area-inset-top))]">
          <BackLink href="/map" />
          {isSampleMode() && <p className="text-[13px] font-semibold text-white/70">예시 카드예요</p>}
        </div>
        <h1 className="px-5 pt-2 text-[26px] leading-tight font-bold tracking-[-1px]">
          {sigungu} {total}명
        </h1>
        <p className="px-5 pt-1.5 text-[15px] font-medium text-white/70">{total === 0 ? "아직 아무도 없어요. 첫 번째가 될 수 있어요." : cards.length ? (gap ?? "다섯 자리에 모두 사람이 있어요") : "아직 카드를 공개한 사람이 없어요"}</p>

        <div className="relative mx-auto mt-4 aspect-[390/490] max-w-[390px]">
          <svg viewBox="0 0 390 490" className="absolute inset-0 h-full w-full" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="2.5" aria-hidden>
            <path d="M0 2H390M125 2V196H265V2M125 196a70 70 0 0 0 140 0M24 2V96a176 176 0 0 0 342 0V2M165 28h60" />
            <circle cx="195" cy="44" r="14" />
          </svg>
          {SPOTS.map(([p, x, y]) => {
            const card = cards.find((c) => c.position === p);
            const style = { left: `${(x / 390) * 100}%`, top: `${(y / 490) * 100}%`, width: "25.9%" };
            if (!card)
              return (
                <div key={p} style={style} className="absolute flex aspect-[106/142] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand bg-t1">
                  <span className="text-[22px] font-extrabold">{p}</span>
                  <span className="mt-0.5 text-[14px] font-bold text-brand">빈자리</span>
                </div>
              );
            return (
              <button
                key={p}
                type="button"
                aria-label={`${p} ${counts[p]}명 보기`}
                onClick={() => {
                  setGroup(p);
                  list.current?.scrollIntoView({ behavior: "smooth" });
                }}
                style={style}
                className="absolute"
              >
                <MiniCard card={card} />
                {counts[p] > 1 && <span className="block pt-1.5 text-[14px] font-bold text-white/80">{counts[p]}명</span>}
              </button>
            );
          })}
        </div>

        <div className="px-5 pt-6 pb-8">
          {here ? (
            <>
              {!mine!.is_public && (
                <Link href="/me" className={`${cta} mb-2.5`}>
                  내 카드도 보여 주기
                </Link>
              )}
              <KakaoButton onClick={share}>같은 동네 친구 부르기</KakaoButton>
            </>
          ) : mine ? (
            <Link href="/me" className={ctaGray}>
              내 카드 보기
            </Link>
          ) : (
            <Link href={add} className={cta}>
              나도 올리기
            </Link>
          )}
        </div>
      </div>

      {cards.length > 0 && (
        <section ref={list} aria-label="카드" className="min-h-dvh bg-white text-t1">
          <div className="mx-auto max-w-[560px] px-5 pt-6 pb-16">
            <h2 className="text-[22px] font-bold tracking-[-0.6px]">카드 {cards.length}장</h2>
            <div role="group" aria-label="포지션" className="mt-2 flex gap-5">
              {[...GROUPS.map((g) => g.name), ...(GROUPS.some((g) => g.name === group) ? [] : [group])].map((g) => (
                <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)} className={`h-11 border-b-2 text-[16px] font-semibold ${g === group ? "border-t1" : "border-transparent text-[#6B7684]"}`}>
                  {g}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {shown.map((c) => (
                <Link key={c.slug} href={`/p/${c.slug}`} className="[contain-intrinsic-size:170px_282px] [content-visibility:auto]">
                  <PlayerCard card={c} />
                </Link>
              ))}
            </div>
            {!shown.length && <p className={`py-10 text-center ${sub}`}>아직 없어요</p>}
            {hidden > 0 && <p className={`mt-6 ${sub}`}>다른 {hidden}명은 카드를 공개하지 않았어요</p>}
          </div>
        </section>
      )}
      {toast}
    </main>
  );
}
