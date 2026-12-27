"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { POSITIONS, REGION_DETAIL_MIN, type Card } from "@/lib/card";
import { isSampleMode, loadMyCard, loadPeople, loadRegionCards, type RegionCount } from "@/lib/cards";
import { ALL_REGIONS, regionKey, SIDO, SIDO_CENTER } from "@/lib/regions";
import { Logo, MapToggle } from "./MapToggle";
import { PeopleMap, type Spot } from "./PeopleMap";
import { MiniCard } from "./PlayerCard";
import { Sheet } from "./Sheet";
import { TabBar } from "./TabBar";

const cta = "flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press";

export function PeopleHome() {
  const [rows, setRows] = useState<RegionCount[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [mine, setMine] = useState<Card | null | undefined>(undefined);
  const [sido, setSido] = useState("서울");
  const [wide, setWide] = useState(false);
  const [picked, setPicked] = useState<{ sido: string; sigungu: string } | null>(null);

  useEffect(() => {
    loadMyCard()
      .then((c) => {
        setMine(c);
        if (c) setSido(c.sido);
      })
      .catch(() => setMine(null));
    loadPeople()
      .then(setRows)
      .catch((e: unknown) => {
        console.error("농구인 지도 불러오기 실패:", e);
        setFailed(true);
      });
  }, []);

  const byRegion = useMemo(() => new Map((rows ?? []).map((r) => [regionKey(r.sido, r.sigungu), r])), [rows]);
  const sidoTotal = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of rows ?? []) m[r.sido] = (m[r.sido] ?? 0) + r.total;
    return m;
  }, [rows]);

  const regionSpots: Spot[] = useMemo(
    () =>
      ALL_REGIONS.map((r) => ({
        id: regionKey(r.sido, r.sigungu),
        sido: r.sido,
        label: r.sigungu,
        lat: r.lat,
        lng: r.lng,
        count: byRegion.get(regionKey(r.sido, r.sigungu))?.total ?? 0,
      })),
    [byRegion],
  );
  const sidoSpots: Spot[] = useMemo(
    () => SIDO.map((s) => ({ id: s, sido: s, label: s, ...SIDO_CENTER[s], count: sidoTotal[s] ?? 0 })),
    [sidoTotal],
  );

  const pick = useCallback((spot: Spot) => setPicked({ sido: spot.sido, sigungu: spot.label }), []);
  const total = wide ? Object.values(sidoTotal).reduce((a, b) => a + b, 0) : (sidoTotal[sido] ?? 0);
  const close = useCallback(() => setPicked(null), []);

  return (
    <main className="relative mx-auto h-dvh max-w-[480px] overflow-hidden bg-[#EEF0F2]">
      {mine !== undefined && (rows || failed) && (
        <PeopleMap
          regions={regionSpots}
          sidos={sidoSpots}
          sido={sido}
          start={mine ? { sido: mine.sido, sigungu: mine.sigungu } : null}
          selected={picked ? regionKey(picked.sido, picked.sigungu) : null}
          onPick={pick}
          onView={(s, w) => {
            setSido(s);
            setWide(w);
          }}
        />
      )}
      <header className="pointer-events-none absolute inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-20 flex items-center justify-between [&>*]:pointer-events-auto">
        <Logo />
        <MapToggle active="people" />
        <span className="w-[52px]" />
      </header>
      {isSampleMode() && (
        <p className="absolute inset-x-4 top-[calc(max(12px,env(safe-area-inset-top))+56px)] z-20 rounded-xl bg-white/90 px-3 py-2 text-xs font-semibold text-t2">
          예시 숫자예요. 실제 인원이 아니에요.
        </p>
      )}

      <section className="absolute inset-x-4 bottom-[96px] z-20 rounded-[22px] bg-white p-[18px] shadow-[0_4px_18px_rgba(0,0,0,.12)]">
        {failed ? (
          <p className="py-2 text-[15px] font-semibold text-t2">인원을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</p>
        ) : (
          <>
            <h1 className="text-[15px] font-medium text-[#6B7684]">{wide ? "전국" : sido} 농구인</h1>
            <p className="text-[32px] leading-tight font-extrabold tracking-[-1px]">{rows ? `${total.toLocaleString()}명` : "…"}</p>
          </>
        )}
        <Link href={mine ? "/me" : "/card/new"} className={`${cta} mt-3.5`}>
          {mine ? "내 카드 보기" : "우리 동네에 나도 추가하기"}
        </Link>
      </section>
      <TabBar active="court" />

      {picked && (
        <RegionSheet
          key={regionKey(picked.sido, picked.sigungu)}
          {...picked}
          row={byRegion.get(regionKey(picked.sido, picked.sigungu)) ?? null}
          mine={mine ?? null}
          onClose={close}
        />
      )}
    </main>
  );
}

function RegionSheet({ sido, sigungu, row, mine, onClose }: { sido: string; sigungu: string; row: RegionCount | null; mine: Card | null; onClose: () => void }) {
  const total = row?.total ?? 0;
  const detail = total >= REGION_DETAIL_MIN;
  const [cards, setCards] = useState<Card[] | null>(null);
  useEffect(() => {
    if (!detail) return;
    let on = true;
    loadRegionCards(sido, sigungu)
      .then((c) => on && setCards(c))
      .catch(() => on && setCards([]));
    return () => {
      on = false;
    };
  }, [detail, sido, sigungu]);

  const here = mine?.sido === sido && mine.sigungu === sigungu;
  const fewest = row?.positions ? Math.min(...POSITIONS.map((p) => row.positions![p])) : 0;
  const lone = row?.positions && POSITIONS.filter((p) => row.positions![p] === fewest).length === 1;

  return (
    <Sheet label={`${sigungu} 농구인`} onClose={onClose}>
      <h2 className="text-[27px] font-extrabold tracking-[-0.8px]">
        {sigungu} {total}명
      </h2>
      {total === 0 && <p className="mt-1 text-[15px] font-medium text-[#6B7684]">아직 아무도 없어요. 첫 번째가 될 수 있어요.</p>}
      {total > 0 && !detail && (
        <p className="mt-1 text-[15px] font-medium text-[#6B7684]">{REGION_DETAIL_MIN}명이 모이면 포지션과 카드를 볼 수 있어요</p>
      )}
      {row?.positions && (
        <dl className="mt-4 grid grid-cols-5 gap-2">
          {POSITIONS.map((p) => {
            const few = lone && row.positions![p] === fewest;
            return (
              <div key={p} className={`flex flex-col-reverse rounded-2xl py-2.5 text-center ${few ? "bg-brand-tint" : "bg-fill"}`}>
                <dt className={`text-sm font-medium ${few ? "text-[#B4531D]" : "text-[#6B7684]"}`}>{p}</dt>
                <dd className="text-[26px] leading-tight font-extrabold">{row.positions![p]}</dd>
              </div>
            );
          })}
        </dl>
      )}
      {detail && cards && cards.length > 0 && (
        <>
          <h3 className="mt-6 text-[15px] font-bold">{isSampleMode() ? "예시 카드" : "카드를 공개한 사람"}</h3>
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            {cards.map((c) => (
              <Link key={c.slug} href={`/p/${c.slug}`}>
                <MiniCard card={c} />
              </Link>
            ))}
          </div>
        </>
      )}
      {detail && cards?.length === 0 && <p className="mt-5 text-[15px] font-medium text-[#6B7684]">아직 카드를 공개한 사람은 없어요</p>}
      <Link
        href={mine ? "/me" : `/card/new?${new URLSearchParams({ sido, sigungu })}`}
        className={`${cta} mt-6`}
      >
        {!mine ? `${sigungu}에 나도 추가하기` : here ? "나도 여기 있어요 · 내 카드 보기" : "내 카드 보기"}
      </Link>
    </Sheet>
  );
}
