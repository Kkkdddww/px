"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { POSITIONS, type Card } from "@/lib/card";
import { isSampleMode, loadMyCard, loadPeople, type RegionCount } from "@/lib/cards";
import { ALL, areaUrl, gapText, loadShapes, shade, shortName, VIEWS, type Shapes } from "@/lib/people";
import { regionKey } from "@/lib/regions";
import { cta, ctaGray, Failed, Loading, sub, TabPage } from "./MatchUi";

const FILL = ["#EEF0F3", "#FFE9DB", "#FBCFB2", "#F5AC7E", "#F08A4B"];
/** 지도가 이보다 길면 줄여서 그린다 (화면 칸) */
const MAX_H = 380;
/** 전국은 이름이 겹치지 않게 조금 더 크게 그린다 */
const ALL_H = 460;
const MAP_W = 350;

export function PeopleHome() {
  const [data, setData] = useState<{ rows: RegionCount[]; mine: Card | null } | "failed" | null>(null);
  useEffect(() => {
    const card = loadMyCard().catch((e: unknown) => {
      console.error("내 카드 불러오기 실패:", e);
      return null;
    });
    Promise.all([loadPeople(), card])
      .then(([rows, mine]) => setData({ rows, mine }))
      .catch((e: unknown) => {
        console.error("농구인 지도 불러오기 실패:", e);
        setData("failed");
      });
  }, []);
  return (
    <TabPage active="me" title="농구인 지도" back="/profile">
      {data === null ? <Loading /> : data === "failed" ? <Failed /> : <Body {...data} />}
    </TabPage>
  );
}

function Body({ rows, mine }: { rows: RegionCount[]; mine: Card | null }) {
  const [view, setView] = useState(mine?.sido ?? "서울");
  const [picked, setPicked] = useState<string | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  // 고른 시도가 가려지지 않게 옆으로 민다.
  useEffect(() => {
    const box = tabs.current;
    const on = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (box && on) box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  }, [view]);

  const byKey = useMemo(() => new Map(rows.map((r) => [regionKey(r.sido, r.sigungu), r])), [rows]);
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of rows) {
      if (view === ALL) m[r.sido] = (m[r.sido] ?? 0) + r.total;
      else if (r.sido === view) m[r.sigungu] = r.total;
    }
    return m;
  }, [rows, view]);
  const ranked = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, "ko"));
  const total = ranked.reduce((n, k) => n + counts[k], 0);
  // 고르기 전에는 내 동네나 사람이 가장 많은 동네를 보여 준다.
  const name = view === ALL ? null : (picked ?? (mine?.sido === view ? mine.sigungu : (ranked[0] ?? null)));

  const change = (next: string) => {
    setView(next);
    setPicked(null);
  };
  const pick = (n: string) => (view === ALL ? change(n) : setPicked(n));

  return (
    <>
      <div ref={top} className="flex items-start justify-between gap-4 pt-4">
        <div>
          <h2 className="text-[26px] leading-tight font-bold tracking-[-1px]">{view}{josa(view)} 농구로 채워요</h2>
          <p className={`mt-1.5 ${sub}`}>사람이 늘수록 {view === ALL ? "" : "동네 "}색이 진해져요</p>
        </div>
        {isSampleMode() && <p className="shrink-0 pt-2 text-[13px] font-semibold text-[#6B7684]">예시 숫자예요</p>}
      </div>
      <div ref={tabs} role="group" aria-label="지역" className="relative -mx-5 mt-3 flex gap-x-5 overflow-x-auto px-5 [scrollbar-width:none] sm:flex-wrap">
        {VIEWS.map((v) => (
          <button key={v} type="button" aria-pressed={v === view} onClick={() => change(v)} className={`h-11 shrink-0 border-b-2 text-[16px] font-semibold ${v === view ? "border-t1" : "border-transparent text-[#6B7684]"}`}>
            {v}
          </button>
        ))}
      </div>

      <AreaMap key={view} view={view} counts={counts} selected={name} onPick={pick} />

      {name ? <Picked sido={view} sigungu={name} row={byKey.get(regionKey(view, name)) ?? null} mine={mine} /> : <Whole view={view} total={total} mine={mine} />}

      {ranked.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[17px] font-bold">{view === ALL ? "지역별 농구인" : `${view}에서 많이 모인 동네`}</h2>
          <ol className="mt-2">
            {ranked.map((n) => (
              <li key={n}>
                <button
                  type="button"
                  onClick={() => {
                    pick(n);
                    top.current?.scrollIntoView({ block: "end" });
                  }}
                  className="flex h-12 w-full items-center justify-between text-[17px]"
                >
                  <span className="font-semibold">{n}</span>
                  <span className="font-bold">{counts[n].toLocaleString()}명</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
      <p className={`mt-8 ${sub}`}>숫자는 카드를 만든 사람이에요. 카드는 공개한 사람 것만 보여요.</p>
    </>
  );
}

/** 을/를. 받침이 있으면 을 */
const josa = (word: string) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? "을" : "를");

function AreaMap({ view, counts, selected, onPick }: { view: string; counts: Record<string, number>; selected: string | null; onPick: (name: string) => void }) {
  const [map, setMap] = useState<Shapes | "failed" | null>(null);
  useEffect(() => {
    let on = true;
    loadShapes(view).then(
      (m) => on && setMap(m),
      (e: unknown) => {
        console.error("지도 모양 불러오기 실패:", e);
        if (on) setMap("failed");
      },
    );
    return () => {
      on = false;
    };
  }, [view]);

  if (map === null) return <div className="h-[300px]" />;
  if (map === "failed") return <p className={`py-10 text-center ${sub}`}>지도를 불러오지 못했어요. 아래에서 골라 주세요.</p>;

  // 지도를 줄여 그려도 글자와 선은 화면에서 같은 크기로 보이게 한다.
  const maxHeight = view === ALL ? ALL_H : MAX_H;
  const k = Math.min(MAP_W / 376, maxHeight / (map.h + 16));
  const px = (n: number) => n / k;
  const on = map.areas.find((a) => a.n === selected);
  return (
    // 화면을 읽어 주는 기기에서는 아래 목록으로 고른다.
    <svg viewBox={`-8 -8 376 ${map.h + 16}`} aria-hidden className="mx-auto mt-4 block w-full touch-manipulation select-none" style={{ maxHeight }}>
      {map.areas.map((a) => (
        <path key={a.n} data-area={a.n} d={a.d} fill={FILL[shade(counts[a.n] ?? 0, view)]} stroke="#fff" strokeWidth={px(1.6)} strokeLinejoin="round" className="cursor-pointer" onClick={() => onPick(a.n)} />
      ))}
      {on && <path d={on.d} fill="none" stroke="#191F28" strokeWidth={px(2.6)} strokeLinejoin="round" className="pointer-events-none" />}
      {map.areas.map((a) => {
        const n = counts[a.n] ?? 0;
        if (!n && a !== on && a.r * k < 10) return null; // 작은 동네는 사람이 있거나 골랐을 때만 적는다
        return (
          <text key={a.n} x={a.x} y={a.y + px(4)} textAnchor="middle" fontSize={px(11.5)} fontWeight={n ? 700 : 500} fill={n || a === on ? "#191F28" : "#6B7684"} stroke={n || a === on ? FILL[shade(n, view)] : FILL[0]} strokeWidth={px(2.5)} paintOrder="stroke" strokeLinejoin="round" className="pointer-events-none">
            {shortName(a.n)}
            {n ? ` ${n}` : ""}
          </text>
        );
      })}
    </svg>
  );
}

function Picked({ sido, sigungu, row, mine }: { sido: string; sigungu: string; row: RegionCount | null; mine: Card | null }) {
  const total = row?.total ?? 0;
  const gap = row?.positions && gapText(row.positions);
  const open = areaUrl(sido, sigungu);
  return (
    <section aria-label={sigungu} aria-live="polite" className="mt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[22px] font-bold tracking-[-0.6px]">
          {sigungu} {total}명
        </h2>
        {gap && <p className="text-[15px] font-bold text-[#B4531D]">{gap}</p>}
      </div>
      {total === 0 && <p className={`mt-1 ${sub}`}>아직 아무도 없어요. 첫 번째가 될 수 있어요.</p>}
      {row?.positions && (
        <dl className="mt-4 grid grid-cols-5 text-center">
          {POSITIONS.map((p) => {
            const n = row.positions![p];
            return (
              <div key={p} className={n ? "" : "text-[#B4531D]"}>
                <dt className={`text-[14px] font-semibold ${n ? "text-[#6B7684]" : ""}`}>{p}</dt>
                <dd className="mt-0.5 text-[17px] font-bold">{n ? `${n}명` : "빈자리"}</dd>
              </div>
            );
          })}
        </dl>
      )}
      {mine ? (
        <Link href={open} className={`${cta} mt-5`}>
          {sigungu} 농구인 보기
        </Link>
      ) : (
        <>
          <Link href={`/card/new?${new URLSearchParams({ sido, sigungu })}`} className={`${cta} mt-5`}>
            {sigungu}에 나도 올리기
          </Link>
          <Link href={open} className={`${ctaGray} mt-2.5`}>
            {sigungu} 농구인 보기
          </Link>
        </>
      )}
    </section>
  );
}

function Whole({ view, total, mine }: { view: string; total: number; mine: Card | null }) {
  return (
    <section className="mt-6">
      <h2 className="text-[22px] font-bold tracking-[-0.6px]">
        {view} {total.toLocaleString()}명
      </h2>
      <p className={`mt-1 ${sub}`}>{view === ALL ? "지역을 누르면 동네가 펼쳐져요" : "아직 아무도 없어요. 동네를 눌러 첫 번째가 되어 보세요."}</p>
      {!mine && (
        <Link href="/card/new" className={`${cta} mt-5`}>
          나도 올리기
        </Link>
      )}
    </section>
  );
}
