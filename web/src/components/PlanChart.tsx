"use client";

import type { CourtWithLive } from "@/lib/courts";
import { planChart } from "@/lib/plans";

/** 오늘 갈 예정 막대 (지금 시각 강조, 소등 이후 빗금). 코트 시트와 공유 랜딩에서 같이 쓴다. */
export function PlanChart({ court, now }: { court: CourtWithLive; now: Date }) {
  const bars = planChart(
    court.live?.plans_by_hour ?? {},
    now,
    court.lights_off,
  );
  const max = Math.max(4, ...bars.map((b) => b.count));
  const offHour = court.lights_off
    ? Number(court.lights_off.slice(0, 2))
    : null;
  return (
    <>
      {/* 오늘 갈 예정 */}
      <div className="mt-6 mb-3 flex items-baseline justify-between">
        <h3 className="text-[15px] font-bold">오늘 갈 예정</h3>
        <small className="text-[13px] font-medium text-t3">
          {bars.some((b) => b.count > 0)
            ? "갈게요를 누른 사람"
            : "아직 없어요 · 먼저 알려주세요"}
        </small>
      </div>
      <div className="relative flex h-24 items-end gap-2 pb-[22px]">
        {offHour !== null && bars.some((b) => b.off) && (
          <span className="absolute top-[-2px] right-0 text-[11px] font-semibold text-t3">
            {offHour}시 소등
          </span>
        )}
        {bars.map((b) => (
          <div
            key={b.hour}
            className="relative flex h-full flex-1 flex-col items-center justify-end"
          >
            {b.count > 0 && (
              <span
                className={`mb-1 text-xs font-bold ${b.now ? "text-brand-deep" : "text-t2"}`}
              >
                {b.count}
              </span>
            )}
            <div
              className="w-full rounded-[8px_8px_4px_4px]"
              style={{
                height: b.off
                  ? "40%"
                  : `${Math.max(6, (b.count / max) * 60)}px`,
                background: b.off
                  ? "repeating-linear-gradient(-45deg,#F2F4F6 0 4px,#E5E8EB 4px 8px)"
                  : b.now
                    ? "var(--color-brand)"
                    : "#E7EAEE",
              }}
            />
            <span
              className={`absolute bottom-[-20px] text-[11px] ${b.now ? "font-bold text-brand-deep" : "font-medium text-t3"}`}
            >
              {b.hour}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
