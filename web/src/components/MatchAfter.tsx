"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { claimMatch, clock, errorText, HEART_PRAISES, loadAfter, loadMatches, placeText, PRAISE_TEXT, recordText, sendVote, shortDay, SKILL_PRAISES, type AfterMatch, type Match, type PraiseKey } from "@/lib/match";
import season from "../../public/brand/season.jpg";
import { Arrow, BackLink, cta, ctaGray, Failed, ListRow, Loading, Notice, PhotoTop, Row, Rows, StepPage, sub, useToast } from "./MatchUi";

const h1 = "text-[26px] leading-[1.32] font-bold tracking-[-1px]";
const PRAISE_KEYS = [...SKILL_PRAISES, ...HEART_PRAISES];
type Step = "start" | "mvp" | "person" | "say" | "result";

export function MatchAfter({ id }: { id: string }) {
  const [data, setData] = useState<AfterMatch | string | null>(null);
  const [next, setNext] = useState<Match | null>(null);
  const [step, setStep] = useState<Step>("start");
  const [mvp, setMvp] = useState<string | null>(null);
  const [praises, setPraises] = useState<Record<string, PraiseKey[]>>({});
  const [open, setOpen] = useState<string | null>(null);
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
      setPraises(after.vote?.praises ?? {});
      setStep(after.closed || after.vote || !after.people.length ? "result" : "start");
      loadMatches().then((l) => setNext(l.find((m) => !m.joined && m.left > 0) ?? null)).catch(() => {});
    };
    load().catch((e: unknown) => {
      console.error("끝난 매치 불러오기 실패:", e);
      setData(e instanceof Error ? e.message : "failed");
    });
  }, [id]);

  if (data === null) return <StepPage back="/"><Loading /></StepPage>;
  if (typeof data === "string") {
    const text: Record<string, [string, string]> = {
      not_done: ["아직 끝나지 않은 픽업이에요", "끝나면 결과를 볼 수 있어요"],
      not_attended: ["뛴 기록을 찾지 못했어요", "문자로 받은 링크로 들어와 주세요"],
      link_not_found: ["쓸 수 없는 링크예요", "문자로 받은 링크가 맞는지 확인해 주세요"],
      other_person: ["다른 사람의 링크예요", "이 브라우저에는 이미 내 기록이 있어요"],
      login_required: ["로그인이 필요해요", "이 기록은 카카오 계정에 있어요"],
      invalid_id: ["쓸 수 없는 링크예요", ""],
    };
    const known = text[data] ?? (data.includes("uuid") ? text.link_not_found : null);
    return (
      <StepPage back="/">
        {known ? (
          <Notice title={known[0]} text={known[1]}>
            {known === text.login_required && (
              <Link href={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} className={cta}>
                로그인
              </Link>
            )}
            <Link href="/" className={ctaGray}>
              픽업 보기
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
      await sendVote(id, mvp, praises);
      setData({ ...data, vote: { mvp, praises } });
      setStep("result");
      scrollTo(0, 0);
    } catch (e) {
      console.error("투표 실패:", e);
      say(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const go = (to: Step) => {
    setStep(to);
    scrollTo(0, 0);
  };
  const { wins, losses, people } = data;
  const when = `${shortDay(data.match.starts_at)}, ${placeText(data.match)}`;

  if (step === "start")
    return (
      <StepPage back={`/match/${id}`} foot={<button type="button" onClick={() => go("mvp")} className={cta}>한마디 남기기</button>}>
        <h1 className={h1}>{recordText(wins, losses)}</h1>
        <p className={`mt-2 ${sub}`}>{when}</p>
        <div className="mt-8">
          <Rows>
            <Row label="뛴 픽업">{data.nth}번째</Row>
            <Row label="게임">{wins + losses ? `${wins}승 ${losses}패` : "기록이 없어요"}</Row>
            <Row label="같이 뛴 사람">{people.length}명</Row>
          </Rows>
        </div>
        <p className="mt-6 text-[16px] font-medium text-t2">같이 뛴 사람에게 한마디 남겨 볼까요? 픽업이 끝나고 하루 동안 남길 수 있어요.</p>
      </StepPage>
    );

  if (step === "mvp")
    return (
      <StepPage
        back={() => go("start")}
        foot={
          <button
            type="button"
            onClick={() => {
              setOpen(mvp);
              go(mvp ? "person" : "say");
            }}
            className={mvp ? cta : ctaGray}
          >
            {mvp ? "다음" : "건너뛰기"}
          </button>
        }
      >
        <h1 className={h1}>
          그날 코트에서
          <br />
          가장 빛난 사람은?
        </h1>
        <p className={`mt-2 ${sub}`}>한 명만 골라 주세요. 누가 골랐는지는 안 보여요.</p>
        <ul className="mt-4">
          {people.map((p) => (
            <Pick key={p.id} on={mvp === p.id} onClick={() => setMvp(mvp === p.id ? null : p.id)}>
              {p.name}
            </Pick>
          ))}
        </ul>
      </StepPage>
    );

  const person = people.find((p) => p.id === open);
  if (step === "person" && person) {
    const mine = praises[person.id] ?? [];
    return (
      <StepPage back={() => go("say")} foot={<button type="button" onClick={() => go("say")} className={mine.length ? cta : ctaGray}>{mine.length ? "다 골랐어요" : "건너뛰기"}</button>}>
        <h1 className={h1}>
          {person.name}님은
          <br />
          어땠나요?
        </h1>
        <p className={`mt-2 ${sub}`}>여러 개 골라도 돼요</p>
        <ul className="mt-4">
          {PRAISE_KEYS.map((k) => {
            const on = mine.includes(k);
            return (
              <Pick key={k} on={on} onClick={() => setPraises({ ...praises, [person.id]: on ? mine.filter((x) => x !== k) : [...mine, k] })}>
                {PRAISE_TEXT[k]}
              </Pick>
            );
          })}
        </ul>
      </StepPage>
    );
  }

  if (step === "say" || step === "person")
    return (
      <StepPage
        back={() => go("mvp")}
        foot={
          <button type="button" disabled={busy} onClick={send} className={cta}>
            보내기
          </button>
        }
      >
        <h1 className={h1}>
          또 누구에게
          <br />
          한마디 남길까요?
        </h1>
        <p className={`mt-2 ${sub}`}>누가 남겼는지는 안 보여요. 다 했으면 보내기를 눌러 주세요.</p>
        <ul className="mt-4">
          {people.map((p) => {
            const got = praises[p.id] ?? [];
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(p.id);
                    go("person");
                  }}
                  className="flex min-h-[60px] w-full items-center justify-between gap-4 py-2 text-left"
                >
                  <span>
                    <span className="block text-[19px] leading-snug font-semibold">{p.name}</span>
                    {got.length > 0 && <span className="block text-[15px] font-semibold text-[#B4531D]">{got.map((k) => PRAISE_TEXT[k]).join(", ")}</span>}
                  </span>
                  <Arrow />
                </button>
              </li>
            );
          })}
        </ul>
        {toast}
      </StepPage>
    );

  const got = data.praises && PRAISE_KEYS.filter((k) => data.praises![k]).sort((a, b) => data.praises![b]! - data.praises![a]!);
  const count = got?.reduce((a, k) => a + data.praises![k]!, 0) ?? 0;
  const later = "투표가 끝나면 나와요";
  const sent = !data.closed && !!data.vote;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[760px] flex-col bg-white px-5 md:pt-5">
      <PhotoTop
        image={season}
        className="h-[56dvh] min-h-[320px] md:h-[420px]"
        top={
          <span className="[&_a]:ml-[-10px]">
            <BackLink href="/profile" label="내 시즌으로" />
          </span>
        }
        eyebrow={when}
        title={count ? `한마디 ${count}개를 받았어요` : sent ? "한마디를 보냈어요" : recordText(wins, losses)}
        text={count ? got!.slice(0, 2).map((k) => PRAISE_TEXT[k]).join(", ") : sent ? "내가 받은 한마디는 투표가 끝나면 여기서 볼 수 있어요" : undefined}
      />
      <div className="flex-1 pb-8">
        <div className="mt-5">
          <Rows>
            <Row label="뛴 픽업">{data.nth}번째</Row>
            <Row label="게임">{wins + losses ? `${wins}승 ${losses}패` : "기록이 없어요"}</Row>
            <Row label="가장 빛난 사람">{data.mvp === null ? <Wait>{later}</Wait> : data.mvp.length ? data.mvp.join(", ") : <Wait>표가 모자라요</Wait>}</Row>
          </Rows>
        </div>
        {data.closed && (
          <section className="mt-6">
            <h2 className="flex min-h-11 items-center text-[17px] font-bold">받은 한마디</h2>
            {count ? (
              <ul>
                {got!.map((k) => (
                  <li key={k} className="flex min-h-10 items-center justify-between text-[17px] font-semibold">
                    {PRAISE_TEXT[k]}
                    <span className="text-[#B4531D]">{data.praises![k]}번</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={sub}>이번에는 없었어요. 다음 픽업에서 받아 봐요.</p>
            )}
          </section>
        )}
        {!data.closed && people.length > 0 && (
          <button type="button" onClick={() => go("mvp")} className="mt-3 -ml-2 h-11 px-2 text-[15px] font-semibold text-t2 underline underline-offset-4">
            {data.vote ? "한마디 고치기" : "한마디 남기기"}
          </button>
        )}
        {next && (
          <section className="mt-5">
            <h2 className="flex min-h-11 items-center text-[17px] font-bold">다음 픽업</h2>
            <ListRow href={`/match/${next.id}`} title={`${shortDay(next.starts_at)} ${clock(next.starts_at)}`} name={placeText(next)} strong={`${next.left}자리 남음`} photo={next.venue?.photo_url ?? null} />
          </section>
        )}
      </div>
      <div className="sticky bottom-0 -mx-5 grid grid-cols-2 gap-2.5 bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        <Link href="/profile" className={ctaGray}>
          내 시즌 보기
        </Link>
        <Link href={next ? `/match/${next.id}` : "/"} className={cta}>
          {next ? "다음 픽업 신청" : "픽업 보기"}
        </Link>
      </div>
      {toast}
    </main>
  );
}

const Wait = ({ children }: { children: React.ReactNode }) => <span className="font-medium text-[#6B7684]">{children}</span>;

/** 고르면 주황 글자와 체크 표시가 된다 */
export function Pick({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <li>
      <button type="button" aria-pressed={on} onClick={onClick} className={`flex min-h-[54px] w-full items-center justify-between gap-4 py-2 text-left text-[19px] ${on ? "font-bold text-[#B4531D]" : "font-semibold"}`}>
        {children}
        {on && (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F08A4B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
            <path d="M5 12.500l4.500 4.500L19 7.500" />
          </svg>
        )}
      </button>
    </li>
  );
}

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
