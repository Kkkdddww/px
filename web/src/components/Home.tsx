"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CourtMap, type MapCourt } from "./CourtMap";
import { StatusChip } from "./StatusChip";
import { TabBar } from "./TabBar";
import { loadCourts, type CourtWithLive, type DataSource } from "@/lib/courts";
import {
  courtStatus,
  freshnessText,
  sortPriority,
  STATE_SUMMARY,
  type CourtStatus,
  type HeadcountBucket,
} from "@/lib/status";

type Filter = "people" | "one_more" | "lights" | "full";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "people", label: "지금 사람 있음" },
  { key: "one_more", label: "1명 더!" },
  { key: "lights", label: "조명 있음" },
  { key: "full", label: "풀코트" },
];

interface Row {
  court: CourtWithLive;
  status: CourtStatus;
  planBadge: string | null;
}

function statusOf(c: CourtWithLive, now: Date): CourtStatus {
  const live = c.live;
  const latest =
    live?.headcount && live.reported_at
      ? {
          headcount: live.headcount as HeadcountBucket,
          reportedAt: new Date(live.reported_at),
          confidence: live.confidence,
        }
      : null;
  return courtStatus(latest, c.hoops, now);
}

/** 지금 이후 가장 가까운 시간대의 예정 인원. 예: "19시 4" */
function nextPlan(c: CourtWithLive, now: Date): string | null {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Seoul" }).format(now),
  );
  const entries = Object.entries(c.live?.plans_by_hour ?? {})
    .map(([h, n]) => [Number(h), n] as const)
    .filter(([h, n]) => h >= hour && n > 0)
    .sort((a, b) => a[0] - b[0]);
  return entries[0] ? `${entries[0][0]}시 ${entries[0][1]}` : null;
}

export function Home() {
  const [courts, setCourts] = useState<CourtWithLive[] | null>(null);
  const [source, setSource] = useState<DataSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Set<Filter>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 현재 시각은 화면이 뜬 뒤에 정한다 (미리 렌더링할 때 고정되지 않게).
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    loadCourts()
      .then(({ courts, source }) => {
        setNow(new Date());
        setCourts(courts);
        setSource(source);
      })
      .catch((e: unknown) => {
        console.error("코트 불러오기 실패:", e);
        const detail = e instanceof Error ? e.message : String(e);
        setError(`코트 정보를 불러오지 못했어요. 잠시 후 다시 열어주세요.\n(${detail})`);
      });
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const rows: Row[] = useMemo(() => {
    if (!courts || !now) return [];
    return courts
      .map((court) => ({ court, status: statusOf(court, now), planBadge: nextPlan(court, now) }))
      .filter(({ court, status }) => {
        if (filters.has("people") && !["shoot", "one_more", "game", "wait"].includes(status.state)) return false;
        if (filters.has("one_more") && status.state !== "one_more") return false;
        if (filters.has("lights") && !court.lights) return false;
        if (filters.has("full") && !court.full_court) return false;
        return true;
      })
      .sort((a, b) => sortPriority(a.status) - sortPriority(b.status));
  }, [courts, filters, now]);

  const mapCourts: MapCourt[] = useMemo(
    () =>
      rows.map(({ court, status, planBadge }) => ({
        id: court.id,
        lat: court.lat,
        lng: court.lng,
        status,
        planBadge: status.state === "unknown" ? planBadge : null,
      })),
    [rows],
  );

  const toggle = (f: Filter) =>
    setFilters((prev) => {
      const next = new Set(prev);
      if (next.has(f)) next.delete(f);
      else next.add(f);
      return next;
    });

  const onSelect = useCallback((id: string) => setSelectedId(id), []);

  return (
    <main className="relative mx-auto h-dvh max-w-[480px] overflow-hidden bg-[#EEF0F2]">
      {/* 코트를 못 불러와도 지도는 띄운다 */}
      <CourtMap courts={mapCourts} selectedId={selectedId} onSelect={onSelect} />

      <header className="absolute inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-20 flex items-center justify-between">
        <h1 className="text-[22px] font-extrabold tracking-[-0.6px]">
          tap<span className="text-brand">in</span>
        </h1>
        <span className="flex h-[38px] items-center gap-1 rounded-[20px] bg-white px-3.5 text-sm font-bold shadow-[0_2px_10px_rgba(0,0,0,.08)]">
          회기·이문동
        </span>
      </header>

      <div className="absolute inset-x-0 top-[calc(max(12px,env(safe-area-inset-top))+50px)] z-20 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => toggle(key)}
            aria-pressed={filters.has(key)}
            className={`h-9 shrink-0 whitespace-nowrap rounded-[18px] px-3.5 text-sm font-semibold shadow-[0_2px_8px_rgba(0,0,0,.07)] ${
              filters.has(key) ? "bg-t1 text-white" : "bg-white text-t2"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {source === "sample" && (
        <p className="absolute inset-x-4 top-[calc(max(12px,env(safe-area-inset-top))+104px)] z-20 rounded-xl bg-white/90 px-3 py-2 text-xs font-semibold text-t2">
          샘플 데이터예요. 실제 코트가 아니에요.
        </p>
      )}

      <section className="absolute inset-x-0 bottom-[104px] z-20 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-4 [scrollbar-width:none]">
        {error && <InfoCard text={error} />}
        {!error && !courts && <InfoCard text="코트를 불러오는 중…" />}
        {courts && rows.length === 0 && <InfoCard text="지금 조건에 맞는 코트가 없어요" />}
        {rows.map(({ court, status }) => (
          <button
            key={court.id}
            type="button"
            onClick={() => setSelectedId(court.id)}
            className={`w-[300px] shrink-0 snap-start rounded-[22px] bg-white px-5 py-[18px] text-left shadow-[0_4px_18px_rgba(0,0,0,.10)] ${
              selectedId === court.id ? "ring-2 ring-t1" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <StatusChip state={status.state}>{STATE_SUMMARY[status.state]}</StatusChip>
              <span className="text-[13px] font-medium text-t3">
                {status.tentative
                  ? "확인 중 · "
                  : (court.live?.confirmations ?? 0) > 1
                    ? `${court.live?.confirmations}명 확인 · `
                    : ""}
                {freshnessText(status)}
              </span>
            </div>
            <h2 className="mt-3 mb-1.5 text-[19px] font-bold tracking-[-0.4px]">{court.name}</h2>
            <p className="text-sm font-medium text-t2">
              골대 {court.hoops}
              {court.full_court ? " · 풀코트" : " · 반코트"}
              {court.lights_off ? ` · ${court.lights_off.slice(0, 2)}시 소등` : court.lights ? " · 조명" : " · 조명 없음"}
            </p>
          </button>
        ))}
      </section>

      <TabBar active="map" />
    </main>
  );
}

function InfoCard({ text }: { text: string }) {
  return (
    <div className="w-[300px] shrink-0 whitespace-pre-line break-all rounded-[22px] bg-white px-5 py-6 text-[15px] font-semibold text-t2 shadow-[0_4px_18px_rgba(0,0,0,.10)]">
      {text}
    </div>
  );
}
