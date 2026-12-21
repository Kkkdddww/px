"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CourtMap, type MapCourt } from "./CourtMap";
import { CourtSheet } from "./CourtSheet";
import { StatusChip } from "./StatusChip";
import { TabBar } from "./TabBar";
import { loadCourts, type CourtWithLive, type DataSource } from "@/lib/courts";
import {
  addPlan,
  cancelPlan,
  loadMyPlans,
  planTimeText,
  seoulDate,
  seoulHour,
  type MyPlan,
} from "@/lib/plans";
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
          freeHoop: live.free_hoop,
        }
      : null;
  return courtStatus(latest, c.hoops, now);
}

/** 지금 이후 가장 가까운 시간대의 예정 인원. 예: "19시 4" */
function nextPlan(c: CourtWithLive, now: Date): string | null {
  const hour = seoulHour(now);
  const entries = Object.entries(c.live?.plans_by_hour ?? {})
    .map(([h, n]) => [Number(h), n] as const)
    .filter(([h, n]) => h >= hour && n > 0)
    .sort((a, b) => a[0] - b[0]);
  return entries[0] ? `${entries[0][0]}시 ${entries[0][1]}` : null;
}

/** 내 예정을 바꿨을 때 지도·차트 숫자를 바로 고친다 (다음 새로고침 때 서버 값으로 맞춰진다). */
function bumpPlan(c: CourtWithLive, at: Date, delta: 1 | -1, now: Date): CourtWithLive {
  if (seoulDate(at) !== seoulDate(now)) return c;
  const key = String(seoulHour(at));
  const live = c.live ?? {
    court_id: c.id,
    headcount: null,
    reported_at: null,
    confirmations: 0,
    confidence: 0,
    conditions: [],
    plans_by_hour: {},
    free_hoop: null,
  };
  const n = Math.max(0, (live.plans_by_hour[key] ?? 0) + delta);
  return { ...c, live: { ...live, plans_by_hour: { ...live.plans_by_hour, [key]: n } } };
}

export function Home({ openSlug }: { openSlug?: string } = {}) {
  const [courts, setCourts] = useState<CourtWithLive[] | null>(null);
  const [source, setSource] = useState<DataSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Set<Filter>>(new Set());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // 현재 시각은 화면이 뜬 뒤에 정한다 (미리 렌더링할 때 고정되지 않게).
  const [now, setNow] = useState<Date | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const [myPlans, setMyPlans] = useState<MyPlan[]>([]);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    loadCourts()
      .then(({ courts, source }) => {
        setNow(new Date());
        setCourts(courts);
        setSource(source);
        const target = openSlug ? courts.find((c) => c.slug === openSlug) : null;
        if (target) {
          setSelectedId(target.id);
          setSheetId(target.id);
        }
        return loadMyPlans(new Date()).then(setMyPlans);
      })
      .catch((e: unknown) => {
        console.error("코트 불러오기 실패:", e);
        const detail = e instanceof Error ? e.message : String(e);
        setError(`코트 정보를 불러오지 못했어요. 잠시 후 다시 열어주세요.\n(${detail})`);
      });
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, [openSlug]);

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

  const open = useCallback((id: string) => {
    setSelectedId(id);
    setSheetId(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const sheetRow = rows.find((r) => r.court.id === sheetId) ?? null;
  const myPlanFor = (courtId: string) => myPlans.find((p) => p.courtId === courtId) ?? null;

  const updateCourt = (id: string, fn: (c: CourtWithLive) => CourtWithLive) =>
    setCourts((prev) => prev?.map((c) => (c.id === id ? fn(c) : c)) ?? prev);

  const removePlan = async (plan: MyPlan) => {
    if (!(await cancelPlan(plan))) return setToast({ text: "취소하지 못했어요. 다시 시도해 주세요." });
    setMyPlans((prev) => prev.filter((p) => p.id !== plan.id));
    updateCourt(plan.courtId, (c) => bumpPlan(c, plan.plannedAt, -1, new Date()));
  };

  const makePlan = async (courtId: string, at: Date) => {
    const prev = myPlanFor(courtId);
    const result = await addPlan(courtId, at, prev);
    if (result === "auth_disabled")
      return setToast({ text: "지금은 등록할 수 없어요. (익명 로그인이 꺼져 있어요)" });
    if (result === "unknown") return setToast({ text: "등록하지 못했어요. 다시 시도해 주세요." });
    const current = new Date();
    setMyPlans((list) => [...list.filter((p) => p.courtId !== courtId), result]);
    updateCourt(courtId, (c) => bumpPlan(prev ? bumpPlan(c, prev.plannedAt, -1, current) : c, at, 1, current));
    const when = planTimeText(at, current);
    setToast({
      text: when === "지금" ? "지금 가는 중으로 표시했어요" : `${when}에 간다고 표시했어요`,
      undo: () => removePlan(result),
    });
  };

  return (
    <main className="relative mx-auto h-dvh max-w-[480px] overflow-hidden bg-[#EEF0F2]">
      {/* 코트를 못 불러와도 지도는 띄운다 */}
      <CourtMap courts={mapCourts} selectedId={selectedId} onSelect={open} />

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
        {courts && courts.length === 0 && <InfoCard text={"아직 등록된 코트가 없어요"} />}
        {courts && courts.length > 0 && rows.length === 0 && <InfoCard text="지금 조건에 맞는 코트가 없어요" />}
        {rows.map(({ court, status }) => (
          <button
            key={court.id}
            type="button"
            onClick={() => open(court.id)}
            className={`w-[300px] shrink-0 snap-start rounded-[22px] bg-white px-5 py-[18px] text-left shadow-[0_4px_18px_rgba(0,0,0,.10)] ${
              selectedId === court.id ? "ring-2 ring-t1" : ""
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <StatusChip state={status.state}>{STATE_SUMMARY[status.state]}</StatusChip>
                {status.freeHoop && <FreeHoopChip />}
              </span>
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

      {sheetRow && now && (
        <CourtSheet
          key={sheetRow.court.id}
          court={sheetRow.court}
          status={sheetRow.status}
          now={now}
          myPlan={myPlanFor(sheetRow.court.id)}
          onClose={() => setSheetId(null)}
          onPlan={(at) => makePlan(sheetRow.court.id, at)}
          onCancelPlan={() => {
            const p = myPlanFor(sheetRow.court.id);
            if (p) removePlan(p);
          }}
          onToast={(text) => setToast({ text })}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed inset-x-4 ${sheetRow ? "bottom-[calc(max(20px,env(safe-area-inset-bottom))+140px)]" : "bottom-[calc(max(20px,env(safe-area-inset-bottom))+84px)]"} z-[80] mx-auto flex max-w-[448px] items-center justify-between gap-3 rounded-2xl bg-t1/95 px-4 py-3.5 text-[15px] font-semibold text-white shadow-lg`}
        >
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="shrink-0 font-bold text-brand"
            >
              취소
            </button>
          )}
        </div>
      )}
    </main>
  );
}

export function FreeHoopChip() {
  return (
    <span className="inline-flex h-7 items-center rounded-[14px] bg-fill px-2.5 text-[13px] font-bold text-t2">빈 골대 있음</span>
  );
}

function InfoCard({ text }: { text: string }) {
  return (
    <div className="w-[300px] shrink-0 whitespace-pre-line break-all rounded-[22px] bg-white px-5 py-6 text-[15px] font-semibold text-t2 shadow-[0_4px_18px_rgba(0,0,0,.10)]">
      {text}
    </div>
  );
}
