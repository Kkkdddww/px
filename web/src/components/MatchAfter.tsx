"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { claimMatch, clock, errorText, loadAfter, loadMatches, placeText, sendVote, shortDay, type AfterMatch, type Match } from "@/lib/match";
import { cta, ctaGray, Failed, Loading, Notice, Row, Rows, StepPage, useToast, VenuePhoto } from "./MatchUi";

const h1 = "text-[28px] leading-tight font-extrabold tracking-[-0.9px]";
type Step = "mvp" | "likes" | "result";

export function MatchAfter({ id }: { id: string }) {
  const [data, setData] = useState<AfterMatch | string | null>(null);
  const [next, setNext] = useState<Match | null>(null);
  const [step, setStep] = useState<Step>("mvp");
  const [mvp, setMvp] = useState<string | null>(null);
  const [likes, setLikes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();

  useEffect(() => {
    const load = async () => {
      const token = new URLSearchParams(location.search).get("t");
      if (token) {
        await claimMatch(token);
        window.history.replaceState(null, "", location.pathname); // 개인 링크가 주소에 남지 않게
      }
      const after = await loadAfter(id);
      setData(after);
      setMvp(after.vote?.mvp ?? null);
      setLikes(after.vote?.likes ?? []);
      setStep(after.closed || after.vote || !after.people.length ? "result" : "mvp");
      loadMatches().then((l) => setNext(l.find((m) => !m.joined && m.left > 0) ?? null)).catch(() => {});
    };
    load().catch((e: unknown) => {
      console.error("끝난 매치 불러오기 실패:", e);
      setData(e instanceof Error ? e.message : "failed");
    });
  }, [id]);

  if (data === null) return <StepPage back="/match"><Loading /></StepPage>;
  if (typeof data === "string") {
    const text: Record<string, [string, string]> = {
      not_done: ["아직 끝나지 않은 매치예요", "끝나면 결과를 볼 수 있어요"],
      not_attended: ["뛴 기록을 찾지 못했어요", "문자로 받은 링크로 들어와 주세요"],
      link_not_found: ["쓸 수 없는 링크예요", "문자로 받은 링크가 맞는지 확인해 주세요"],
      other_person: ["다른 사람의 링크예요", "이 브라우저에는 이미 내 기록이 있어요"],
      login_required: ["로그인이 필요해요", "이 기록은 다른 계정에 있어요"],
      invalid_id: ["쓸 수 없는 링크예요", ""],
    };
    const known = text[data] ?? (data.includes("uuid") ? text.link_not_found : null);
    return (
      <StepPage back="/match">
        {known ? (
          <Notice title={known[0]} text={known[1]}>
            <Link href="/match" className={ctaGray}>
              매치 보기
            </Link>
          </Notice>
        ) : (
          <Failed />
        )}
      </StepPage>
    );
  }

  const send = async () => {
    setBusy(true);
    try {
      await sendVote(id, mvp, likes);
      setData({ ...data, vote: { mvp, likes } });
      setStep("result");
      scrollTo(0, 0);
    } catch (e) {
      console.error("투표 실패:", e);
      say(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (step !== "result") {
    const one = step === "mvp";
    const picked = (p: string) => (one ? mvp === p : likes.includes(p));
    return (
      <StepPage
        back={`/match/${id}`}
        foot={
          one ? (
            <button type="button" onClick={() => { setStep("likes"); scrollTo(0, 0); }} className={mvp ? cta : ctaGray}>
              {mvp ? "다음" : "건너뛰기"}
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={send} className={cta}>
              보내기
            </button>
          )
        }
      >
        <h1 className={h1}>
          {one ? <>오늘 누가<br />제일 잘했나요?</> : <>누구랑 또<br />뛰고 싶나요?</>}
        </h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">{one ? "한 명만 골라 주세요" : "여러 명 골라도 돼요. 누가 골랐는지는 안 보여요."}</p>
        <ul className="mt-5 divide-y divide-line">
          {data.people.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={picked(p.id)}
                onClick={() => (one ? setMvp(mvp === p.id ? null : p.id) : setLikes(picked(p.id) ? likes.filter((x) => x !== p.id) : [...likes, p.id]))}
                className="flex h-[54px] w-full items-center justify-between text-[17px] font-bold"
              >
                {p.name}
                <Check on={picked(p.id)} />
              </button>
            </li>
          ))}
        </ul>
        {toast}
      </StepPage>
    );
  }

  const later = "투표가 끝나면 나와요";
  return (
    <StepPage back="/profile" foot={<Link href={next ? `/match/${next.id}` : "/match"} className={cta}>{next ? "다음 매치 신청하기" : "매치 보기"}</Link>}>
      <p className="text-[16px] font-medium text-[#6B7684]">
        {shortDay(data.match.starts_at)}, {placeText(data.match)}
      </p>
      <h1 className="mt-1 text-[44px] leading-tight font-extrabold tracking-[-2px]">
        {data.wins + data.losses ? `${data.wins}승 ${data.losses}패` : "잘 뛰었어요"}
      </h1>
      <div className="mt-7">
        <Rows>
          <Row label="뛴 매치">{data.nth}번째</Row>
          <Row label="또 뛰고 싶대요">{data.likes === null ? <Wait>{later}</Wait> : `${data.likes}명`}</Row>
          <Row label="오늘의 MVP">{data.mvp === null ? <Wait>{later}</Wait> : data.mvp.length ? data.mvp.join(", ") : <Wait>표가 모자라요</Wait>}</Row>
        </Rows>
      </div>
      {!data.closed && data.people.length > 0 && (
        <button type="button" onClick={() => setStep("mvp")} className="mt-3 -ml-2 p-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
          {data.vote ? "투표 고치기" : "투표하기"}
        </button>
      )}
      {next && (
        <section className="mt-8">
          <h2 className="text-[15px] font-bold text-[#6B7684]">다음 매치</h2>
          <Link href={`/match/${next.id}`} className="mt-3 flex items-center gap-3.5">
            <VenuePhoto url={next.venue?.photo_url} className="h-[74px] w-[104px] rounded-[14px]" />
            <span>
              <span className="block text-[18px] leading-tight font-extrabold">{shortDay(next.starts_at)} {clock(next.starts_at)}</span>
              <span className="block text-[17px] font-bold">{placeText(next)}</span>
              <span className="block text-[14px] font-medium text-[#6B7684]">{next.left}자리 남음</span>
            </span>
          </Link>
        </section>
      )}
      {toast}
    </StepPage>
  );
}

const Wait = ({ children }: { children: React.ReactNode }) => <span className="font-medium text-[#6B7684]">{children}</span>;

export function Check({ on }: { on: boolean }) {
  return (
    <span className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 ${on ? "border-brand bg-brand" : "border-[#C4CAD1]"}`}>
      {on && (
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 7.500l3.300 3.300L12 4" />
        </svg>
      )}
    </span>
  );
}
