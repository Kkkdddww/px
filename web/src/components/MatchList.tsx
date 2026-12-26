"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clock, dayKey, loadMatches, longDay, MATCH_LEVELS, nextDays, placeText, weekdayOf, type Match } from "@/lib/match";
import { Failed, Loading, Notice, sub, TabPage, VenuePhoto } from "./MatchUi";

type Item = Match & { joined: boolean };

export function MatchList() {
  const [state, setState] = useState<{ list: Item[]; now: number } | "failed" | null>(null);
  const [day, setDay] = useState("");

  useEffect(() => {
    loadMatches()
      .then((list) => {
        const now = Date.now();
        setState({ list, now });
        setDay(dayKey(list[0]?.starts_at ?? now));
      })
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setState("failed");
      });
  }, []);

  return (
    <TabPage active="match" title="매치" action={<span className="text-[15px] font-bold">서울</span>}>
      {state === null ? <Loading /> : state === "failed" ? <Failed /> : <Days {...state} day={day} onDay={setDay} />}
    </TabPage>
  );
}

function Days({ list, now, day, onDay }: { list: Item[]; now: number; day: string; onDay: (day: string) => void }) {
  if (!list.length)
    return (
      <Notice title="아직 열린 매치가 없어요" text="첫 매치를 준비하고 있어요">
        <Link href="/card/new" className="flex h-14 items-center justify-center rounded-2xl bg-fill text-[17px] font-bold text-t2">
          농구 카드 만들기
        </Link>
      </Notice>
    );

  const has = new Set(list.map((m) => dayKey(m.starts_at)));
  // 고른 날부터 보여 준다. 그날 매치가 없으면 없다고 알려 주고 다음 매치를 이어서 보여 준다.
  const rest = list.filter((m) => dayKey(m.starts_at) >= day);
  const groups = [...new Set(rest.map((m) => dayKey(m.starts_at)))];

  return (
    <>
      <div className="-mx-5 mt-3 flex gap-0.5 overflow-x-auto px-3.5 [scrollbar-width:none] md:justify-between">
        {nextDays(now).map((at, i) => {
          const key = dayKey(at);
          const on = key === day;
          return (
            <button
              key={key}
              type="button"
              ref={(el) => {
                if (on) el?.scrollIntoView({ block: "nearest", inline: "center" });
              }}
              aria-pressed={on}
              aria-label={`${longDay(at)}${has.has(key) ? ", 매치 있음" : ""}`}
              onClick={() => onDay(key)}
              className={`relative h-[64px] w-[47px] shrink-0 rounded-2xl pt-2 text-center ${on ? "bg-t1 text-white" : ""}`}
            >
              <span className={`block text-[13px] font-medium ${on ? "" : "text-[#6B7684]"}`}>{i ? weekdayOf(at) : "오늘"}</span>
              <span className={`block text-[18px] leading-snug font-extrabold ${on ? "" : has.has(key) ? "text-t1" : "text-[#8B95A1]"}`}>{Number(key.slice(8))}</span>
              {has.has(key) && <span className="absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-brand" />}
            </button>
          );
        })}
      </div>

      {!has.has(day) && <p className={`mt-7 ${sub}`}>이날은 매치가 없어요{groups.length ? ". 다음 매치를 보여 드릴게요." : ""}</p>}
      <div className="divide-y divide-line">
        {groups.map((key) => (
          <section key={key} className="pt-6 pb-3">
            <h2 className="text-[15px] font-bold text-[#6B7684]">{longDay(`${key}T00:00:00+09:00`)}</h2>
            {rest
              .filter((m) => dayKey(m.starts_at) === key)
              .map((m) => (
                <MatchRow key={m.id} match={m} />
              ))}
          </section>
        ))}
      </div>
    </>
  );
}

function MatchRow({ match: m }: { match: Item }) {
  const full = m.left === 0 && !m.joined;
  return (
    <Link href={`/match/${m.id}`} className={`flex items-center gap-3.5 py-3 md:gap-5 ${full ? "opacity-45" : ""}`}>
      <VenuePhoto url={m.venue?.photo_url} className="h-[60px] w-[84px] rounded-[14px] min-[375px]:h-[74px] min-[375px]:w-[104px] md:h-[92px] md:w-[148px]" />
      <div className="min-w-0 flex-1">
        <p className="text-[18px] leading-tight font-extrabold tracking-[-0.4px]">{clock(m.starts_at)}</p>
        <p className="mt-0.5 text-[17px] leading-snug font-bold break-keep">{placeText(m)}</p>
        <p className="text-[14px] font-medium text-[#6B7684]">5대5 · {MATCH_LEVELS[m.level]}</p>
      </div>
      <p
        className={`flex h-9 shrink-0 items-center rounded-full px-3.5 text-[14px] font-bold ${
          m.joined ? "bg-t1 text-white" : full ? "bg-fill text-t2" : m.left <= 3 ? "bg-brand text-white" : "bg-brand-tint text-[#B4531D]"
        }`}
      >
        {m.joined ? "신청함" : full ? "마감" : m.left <= 3 ? `${m.left}자리 남음` : "신청 가능"}
      </p>
    </Link>
  );
}
