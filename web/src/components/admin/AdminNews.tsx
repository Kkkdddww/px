"use client";

import { useEffect, useState } from "react";
import { dropNews, saveNews } from "@/lib/admin";
import { monthDay } from "@/lib/match";
import { BODY_MAX, loadNews, TITLE_MAX, type News, type NewsInput } from "@/lib/news";
import { cta, Failed, field, Loading, Notice, StepPage, sub, useToast } from "../MatchUi";
import { Toggle } from "../Toggle";

const EMPTY: NewsInput = { id: null, title: "", body: "", top: true };

/** 공지 목록. 올리거나 고칠 때는 같은 화면에서 글 쓰는 칸으로 바뀐다. */
export function AdminNews() {
  const [list, setList] = useState<News[] | "failed" | null>(null);
  const [draft, setDraft] = useState<NewsInput | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();

  useEffect(() => {
    loadNews()
      .then(setList)
      .catch((e: unknown) => {
        console.error("공지사항 불러오기 실패:", e);
        setList("failed");
      });
  }, []);

  const run = async (work: () => Promise<unknown>, done: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      setDraft(null);
      setAsking(null);
      say(done);
      setList(await loadNews());
    } catch (e) {
      console.error("공지사항 저장 실패:", e);
      say("저장하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  if (draft) {
    const set = (patch: Partial<NewsInput>) => setDraft({ ...draft, ...patch });
    return (
      <StepPage
        back={() => setDraft(null)}
        foot={
          <button type="button" disabled={busy || !draft.title.trim()} onClick={() => run(() => saveNews(draft), draft.id ? "고쳤어요" : "공지를 올렸어요")} className={cta}>
            {draft.id ? "고치기" : "올리기"}
          </button>
        }
      >
        <h1 className="text-[26px] font-bold tracking-[-1px]">{draft.id ? "공지 고치기" : "새 공지"}</h1>
        <label className="mt-6 block text-[15px] font-bold">
          제목
          <input value={draft.title} maxLength={TITLE_MAX} onChange={(e) => set({ title: e.target.value })} placeholder="2월 테스트 매치 날짜가 정해졌어요" className={field} />
        </label>
        <label className="mt-6 block text-[15px] font-bold">
          내용 (안 적어도 돼요)
          <textarea value={draft.body} maxLength={BODY_MAX} rows={8} onChange={(e) => set({ body: e.target.value })} className="mt-2 w-full rounded-2xl bg-fill p-4 text-[16px] leading-relaxed font-medium outline-brand" />
        </label>
        <div className="mt-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-[16px] font-bold">첫 화면에 보이기</p>
            <p className={sub}>하나만 띄울 수 있어요</p>
          </div>
          <Toggle label="첫 화면에 보이기" on={draft.top} onChange={(top) => set({ top })} />
        </div>
        {toast}
      </StepPage>
    );
  }

  return (
    <StepPage
      back="/admin"
      foot={
        Array.isArray(list) && (
          <button type="button" onClick={() => setDraft(EMPTY)} className={cta}>
            공지 올리기
          </button>
        )
      }
    >
      <h1 className="text-[26px] font-bold tracking-[-1px]">공지사항</h1>
      {list === null ? (
        <Loading />
      ) : list === "failed" ? (
        <Failed />
      ) : list.length ? (
        <ul className="mt-3 divide-y divide-line">
          {list.map((n) => (
            <li key={n.id} className="py-4">
              <p className="text-[17px] leading-snug font-bold break-words">{n.title}</p>
              <p className={sub}>
                {monthDay(n.created_at)}
                {n.top && <span className="ml-2 font-bold text-[#B4531D]">첫 화면에 보여요</span>}
              </p>
              <div className="mt-1 flex gap-5 text-[16px] font-semibold text-[#6B7684]">
                <button type="button" onClick={() => setDraft({ id: n.id, title: n.title, body: n.body, top: n.top })} className="h-11">
                  고치기
                </button>
                <button type="button" disabled={busy} onClick={() => run(() => saveNews({ ...n, top: !n.top }), n.top ? "첫 화면에서 내렸어요" : "첫 화면에 띄웠어요")} className="h-11">
                  {n.top ? "첫 화면에서 내리기" : "첫 화면에 띄우기"}
                </button>
                <button type="button" disabled={busy} onClick={() => (asking === n.id ? run(() => dropNews(n.id), "지웠어요") : setAsking(n.id))} className={`h-11 ${asking === n.id ? "text-[#D04545]" : ""}`}>
                  {asking === n.id ? "정말 지우기" : "지우기"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Notice title="올린 공지가 없어요" text="매치 날짜나 바뀐 일정을 첫 화면에 알려 보세요" />
      )}
      {toast}
    </StepPage>
  );
}
