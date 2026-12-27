"use client";

import { useEffect, useState } from "react";
import { monthDay } from "@/lib/match";
import { loadNews, splitLinks, type News } from "@/lib/news";
import { Failed, Loading, Notice, StepPage, sub } from "./MatchUi";

export function NewsPage() {
  const [list, setList] = useState<News[] | "failed" | null>(null);
  useEffect(() => {
    loadNews()
      .then(setList)
      .catch((e: unknown) => {
        console.error("공지사항 불러오기 실패:", e);
        setList("failed");
      });
  }, []);
  return (
    <StepPage back="/">
      <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">공지사항</h1>
      {list === null ? (
        <Loading />
      ) : list === "failed" ? (
        <Failed />
      ) : list.length ? (
        <div className="mt-3 divide-y divide-line">
          {list.map((n) => (
            <article key={n.id} className="py-6">
              <h2 className="text-[18px] leading-snug font-bold break-words">{n.title}</h2>
              <p className={`mt-0.5 ${sub}`}>{monthDay(n.created_at)}</p>
              {n.body && (
                <p className="mt-3 text-[16px] leading-relaxed font-medium break-words whitespace-pre-line text-t2">
                  {splitLinks(n.body).map((part, i) =>
                    i % 2 ? (
                      <a key={i} href={part} className="font-bold break-all text-t1 underline underline-offset-2">
                        {part}
                      </a>
                    ) : (
                      part
                    ),
                  )}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        <Notice title="아직 공지가 없어요" />
      )}
    </StepPage>
  );
}
