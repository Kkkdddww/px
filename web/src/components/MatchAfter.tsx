"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { claimMatch, clock, errorText, HEART_PRAISES, loadAfter, loadMatches, placeText, PRAISE_TEXT, sendVote, shortDay, SKILL_PRAISES, type AfterMatch, type Match, type PraiseKey } from "@/lib/match";
import { Chip, cta, ctaGray, Failed, Loading, Notice, Row, Rows, StepPage, useToast, VenuePhoto } from "./MatchUi";
import { Sheet } from "./Sheet";

const h1 = "text-[28px] leading-tight font-extrabold tracking-[-0.9px]";
const PRAISE_KEYS = [...SKILL_PRAISES, ...HEART_PRAISES];
type Step = "mvp" | "praise" | "result";

export function MatchAfter({ id }: { id: string }) {
  const [data, setData] = useState<AfterMatch | string | null>(null);
  const [next, setNext] = useState<Match | null>(null);
  const [step, setStep] = useState<Step>("mvp");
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

  if (step === "mvp")
    return (
      <StepPage
        back={`/match/${id}`}
        foot={
          <button type="button" onClick={() => { setStep("praise"); scrollTo(0, 0); }} className={mvp ? cta : ctaGray}>
            {mvp ? "다음" : "건너뛰기"}
          </button>
        }
      >
        <h1 className={h1}>오늘 누가<br />제일 잘했나요?</h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">한 명만 골라 주세요</p>
        <ul className="mt-5 divide-y divide-line">
          {data.people.map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={mvp === p.id} onClick={() => setMvp(mvp === p.id ? null : p.id)} className="flex h-[54px] w-full items-center justify-between text-[17px] font-bold">
                {p.name}
                <Check on={mvp === p.id} />
              </button>
            </li>
          ))}
        </ul>
      </StepPage>
    );

  if (step === "praise") {
    const person = data.people.find((p) => p.id === open);
    const mine = person ? (praises[person.id] ?? []) : [];
    const chips = (keys: readonly PraiseKey[]) => (
      <div className="mt-2.5 flex flex-wrap gap-2">
        {keys.map((k) => (
          <Chip key={k} on={mine.includes(k)} onClick={() => setPraises({ ...praises, [person!.id]: mine.includes(k) ? mine.filter((x) => x !== k) : [...mine, k] })}>
            {PRAISE_TEXT[k]}
          </Chip>
        ))}
      </div>
    );
    return (
      <StepPage
        back={`/match/${id}`}
        foot={
          <button type="button" disabled={busy} onClick={send} className={cta}>
            보내기
          </button>
        }
      >
        <h1 className={h1}>칭찬하고 싶은<br />사람이 있나요?</h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">받은 칭찬은 그 사람의 능력치로 쌓여요. 누가 보냈는지는 안 보여요.</p>
        <ul className="mt-5 divide-y divide-line">
          {data.people.map((p) => {
            const got = praises[p.id] ?? [];
            return (
              <li key={p.id}>
                <button type="button" onClick={() => setOpen(p.id)} className="flex min-h-[60px] w-full items-center justify-between gap-4 py-2.5 text-left">
                  <span>
                    <span className="block text-[17px] font-bold">{p.name}</span>
                    {got.length > 0 && <span className="block text-[14px] font-medium text-[#6B7684]">{got.map((k) => PRAISE_TEXT[k]).join(", ")}</span>}
                  </span>
                  <span className={`shrink-0 text-[15px] font-bold ${got.length ? "text-[#B4531D]" : "text-[#6B7684]"}`}>{got.length ? `칭찬 ${got.length}` : "칭찬하기"}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {person && (
          <Sheet label={`${person.name} 칭찬하기`} onClose={() => setOpen(null)}>
            <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">{person.name}님은 어땠나요?</h2>
            <h3 className="mt-5 text-[15px] font-bold text-[#6B7684]">농구</h3>
            {chips(SKILL_PRAISES)}
            <h3 className="mt-5 text-[15px] font-bold text-[#6B7684]">사람</h3>
            {chips(HEART_PRAISES)}
            <button type="button" onClick={() => setOpen(null)} className={`mt-7 ${cta}`}>
              다 골랐어요
            </button>
          </Sheet>
        )}
        {toast}
      </StepPage>
    );
  }

  const got = data.praises && PRAISE_KEYS.filter((k) => data.praises![k]);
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
          <Row label="오늘의 MVP">{data.mvp === null ? <Wait>{later}</Wait> : data.mvp.length ? data.mvp.join(", ") : <Wait>표가 모자라요</Wait>}</Row>
        </Rows>
      </div>
      <section className="mt-8">
        <h2 className="text-[19px] font-extrabold tracking-[-0.5px]">오늘 받은 칭찬</h2>
        {got === null ? (
          <p className="mt-2 text-[16px] font-medium text-[#6B7684]">{later}</p>
        ) : got.length ? (
          <ul className="mt-2">
            {got.map((k) => (
              <li key={k} className="flex h-11 items-center justify-between text-[16px] font-semibold">
                {PRAISE_TEXT[k]}
                <Count>{data.praises![k]}번</Count>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[16px] font-medium text-[#6B7684]">이번에는 없었어요. 다음 매치에서 받아 봐요.</p>
        )}
      </section>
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

export const Count = ({ children }: { children: React.ReactNode }) => (
  <span className="flex h-7 items-center rounded-full bg-fill px-3 text-[14px] font-bold text-t2">{children}</span>
);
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
