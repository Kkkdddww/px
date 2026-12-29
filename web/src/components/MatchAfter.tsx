"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { readShape } from "@/lib/draw";
import { loadLogin, loginUrl } from "@/lib/login";
import { claimMatch, clock, dayKey, errorText, HEART_PRAISES, loadAfter, loadMatches, monthDay, placeText, PRAISE_TEXT, recordText, sendPick, shortDay, SKILL_PRAISES, type AfterMatch, type Match, type PraiseKey } from "@/lib/match";
import { winText } from "@/lib/my";
import { vestText } from "@/lib/vest";
import season from "../../public/brand/season.jpg";
import { VestNo } from "./Drawn";
import { Arrow, BackLink, cta, ctaGray, Failed, ListRow, Loading, Notice, Option, PhotoTop, Row, Rows, StepPage, sub, useToast } from "./MatchUi";
import type { Drawn } from "./Paper";
import { PickBoard, type Player } from "./PickBoard";
import { CONTACT } from "./SiteFooter";

const h1 = "text-[26px] leading-[1.32] font-bold tracking-[-1px]";
const small = "h-11 px-2 text-[15px] font-semibold text-t2 underline underline-offset-4";
const PRAISE_KEYS = [...SKILL_PRAISES, ...HEART_PRAISES];

type Person = AfterMatch["people"][number];
const numbered = (p: Person): p is Person & Player => p.team != null && p.no != null;
/** 이미 보낸 원 */
const castOf = (a: AfterMatch): Drawn | null => {
  const shape = readShape(a.vote?.shape);
  return a.vote?.mvp && shape ? { id: a.vote.mvp, shape } : null;
};
/** 원픽을 뽑을 상대 팀 사람들. 번호를 나누지 않은 픽업이면 비어 있다. */
const rivalsOf = (a: AfterMatch) => (a.team == null || a.no == null ? [] : a.people.filter(numbered).filter((p) => p.team !== a.team));

const NOTICES: Record<string, [title: string, text: string]> = {
  not_done: ["아직 끝나지 않은 픽업이에요", "끝나면 결과를 볼 수 있어요"],
  not_attended: ["뛴 기록을 찾지 못했어요", "신청할 때 쓴 카카오 계정인지 확인해 주세요. 로그인 없이 신청했다면 문자로 받은 링크로 들어와 주세요."],
  link_not_found: ["쓸 수 없는 링크예요", "문자로 받은 링크가 맞는지 확인해 주세요"],
  other_person: ["다른 사람의 링크예요", "이 브라우저에는 이미 내 기록이 있어요"],
  login_required: ["로그인이 필요해요", "이 기록은 카카오 계정에 있어요"],
  invalid_id: ["쓸 수 없는 링크예요", ""],
};
/** 체육관에서 QR을 찍으면 로그인하지 않은 브라우저로 열릴 때가 많다. */
const LOGIN_FIRST: [string, string] = ["로그인이 필요해요", "로그인 없이 신청했다면 문자로 받은 링크로 들어와 주세요"];

/** 문자로 받은 개인 링크(?t=)로 왔으면 그 기록을 이 브라우저에 붙이고 불러온다. */
async function loadResult(id: string): Promise<AfterMatch> {
  const token = new URLSearchParams(location.search).get("t");
  if (token) {
    await claimMatch(token);
    window.history.replaceState(null, "", location.pathname); // 개인 링크가 주소에 남지 않게
  }
  return loadAfter(id);
}

/** 픽업이 끝난 뒤: 상대 팀에서 원픽을 뽑고, 우리 팀에게 한마디를 남기고, 결과를 본다. */
export function MatchAfter({ id }: { id: string }) {
  const [data, setData] = useState<AfterMatch | { error: string; login: boolean } | null>(null);
  const [now, setNow] = useState(0);
  const [next, setNext] = useState<Match | null>(null);
  const [step, setStep] = useState<"pick" | "say" | "result">("result");
  const [pick, setPick] = useState<Drawn | null>(null);
  const [praises, setPraises] = useState<Record<string, PraiseKey[]>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { toast, say } = useToast();

  const show = useCallback((after: AfterMatch) => {
    setData(after);
    setNow(Date.now());
    setPick(castOf(after));
    setPraises(after.vote?.praises ?? {});
    setStep(!after.closed && !after.vote && rivalsOf(after).length ? "pick" : "result");
  }, []);
  useEffect(() => {
    loadResult(id)
      .then(show)
      .then(() => loadMatches().then((l) => setNext(l.find((m) => !m.joined && m.left > 0) ?? null)).catch(() => {}))
      .catch(async (e: unknown) => {
        console.error("끝난 매치 불러오기 실패:", e);
        const login = await loadLogin().catch(() => null);
        setData({ error: e instanceof Error ? e.message : "failed", login: !!login?.ready && !login.on });
      });
  }, [id, show]);

  if (data === null) return <StepPage back="/"><Loading /></StepPage>;
  if ("error" in data) {
    const code = data.error in NOTICES ? data.error : data.error.includes("uuid") ? "link_not_found" : null;
    const first = data.login && code === "not_attended";
    const [title, text] = first ? LOGIN_FIRST : code ? NOTICES[code] : ["", ""];
    return (
      <StepPage back="/">
        {code ? (
          <Notice title={title} text={text}>
            {(first || code === "login_required") && (
              <Link href={loginUrl(location.pathname + location.search)} className={cta}>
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

  const go = (to: typeof step) => {
    setStep(to);
    setError("");
    scrollTo(0, 0);
  };
  const send = async (to: typeof step) => {
    setBusy(true);
    try {
      await sendPick(id, pick?.id ?? null, pick?.shape ?? null, praises);
      setData({ ...data, vote: { mvp: pick?.id ?? null, shape: pick?.shape, praises } });
      go(to);
    } catch (e) {
      console.error("투표 실패:", e);
      setError(errorText(e));
      say(errorText(e));
      if (e instanceof Error && e.message === "vote_closed") await loadAfter(id).then(show).catch(() => {}); // 하루가 지나서 결과가 나왔다
    } finally {
      setBusy(false);
    }
  };

  const { match, wins, losses, people, vote } = data;
  const played = data.played ?? wins + losses;
  const rivals = rivalsOf(data);
  const mates = people.filter(numbered).filter((p) => p.team === data.team).sort((a, b) => a.no - b.no);
  const can = !data.closed && rivals.length > 0;

  if (step === "pick")
    return (
      <PickBoard
        label={`${dayKey(now) === dayKey(match.starts_at) ? "오늘" : monthDay(match.starts_at)} 픽업이 끝났어요`}
        team={data.team!}
        rivals={rivals}
        value={pick}
        busy={busy}
        error={error}
        onDraw={(d) => {
          setPick(d);
          setError("");
        }}
        onCast={() => send(mates.length ? "say" : "result")}
        onSkip={() => {
          setPick(castOf(data)); // 그리기만 하고 보내지 않은 원은 버린다
          go(mates.length ? "say" : "result");
        }}
      />
    );

  const person = mates.find((p) => p.id === open);
  if (step === "say" && person) {
    const mine = praises[person.id] ?? [];
    const close = () => {
      setOpen(null);
      scrollTo(0, 0);
    };
    return (
      <StepPage back={close} foot={<button type="button" onClick={close} className={mine.length ? cta : ctaGray}>{mine.length ? "다 골랐어요" : "건너뛰기"}</button>}>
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
              <Option key={k} on={on} onClick={() => setPraises({ ...praises, [person.id]: on ? mine.filter((x) => x !== k) : [...mine, k] })}>
                {PRAISE_TEXT[k]}
              </Option>
            );
          })}
        </ul>
      </StepPage>
    );
  }

  if (step === "say") {
    const any = Object.values(praises).some((l) => l.length);
    return (
      <StepPage
        back={() => go("pick")}
        foot={
          <button type="button" disabled={busy} onClick={() => (any || vote ? send("result") : go("result"))} className={any ? cta : ctaGray}>
            {any ? "보내기" : "건너뛰기"}
          </button>
        }
      >
        <h1 className={h1}>
          우리 팀에게
          <br />
          한마디 남겨 볼까요?
        </h1>
        <p className={`mt-2 ${sub}`}>{vote?.mvp ? "원픽은 보냈어요. " : ""}누가 남겼는지는 안 보여요.</p>
        <ul className="mt-4">
          {mates.map((p) => {
            const got = praises[p.id] ?? [];
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(p.id);
                    scrollTo(0, 0);
                  }}
                  className="flex min-h-[60px] w-full items-center gap-3.5 py-2 text-left"
                >
                  <VestNo team={p.team} no={p.no} />
                  <span className="min-w-0 flex-1">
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
  }

  const got = data.praises && PRAISE_KEYS.filter((k) => data.praises![k]).sort((a, b) => data.praises![b]! - data.praises![a]!);
  const count = got?.reduce((a, k) => a + data.praises![k]!, 0) ?? 0;
  const mine = rivals.find((p) => p.id === vote?.mvp);
  const sent = can && !!vote;
  const said = Object.values(vote?.praises ?? {}).some((l) => l.length);
  return (
    <main className="mx-auto flex min-h-dvh max-w-[760px] flex-col bg-white px-5 md:pt-5">
      <PhotoTop
        image={season}
        className="h-[56dvh] min-h-[320px] md:h-[420px]"
        top={
          <span className="[&_a]:ml-[-10px]">
            <BackLink href="/profile" label="내 기록으로" />
          </span>
        }
        eyebrow={`${shortDay(match.starts_at)}, ${placeText(match)}`}
        title={data.star ? "원픽으로 뽑혔어요" : count ? `한마디 ${count}개를 받았어요` : !sent ? recordText(wins, losses) : mine ? `원픽${said ? "과 한마디를 보냈어요" : "을 보냈어요"}` : "한마디를 보냈어요"}
        text={count ? got!.slice(0, 2).map((k) => PRAISE_TEXT[k]).join(", ") : sent ? "누가 원픽인지는 투표가 끝나면 볼 수 있어요" : undefined}
      />
      <div className="flex-1 pb-8">
        <div className="mt-5">
          <Rows>
            <Row label="뛴 픽업">{data.nth}번째</Row>
            <Row label="경기">{played ? winText({ win: wins, lose: losses, played }) : "기록이 없어요"}</Row>
            {(mine || can) && <Row label="내가 뽑은 원픽">{mine ? vestText(mine.team, mine.no) : <Wait>아직 안 뽑았어요</Wait>}</Row>}
            {(rivals.length > 0 || !!data.mvp?.length) && <Row label="원픽">{data.mvp === null ? <Wait>투표가 끝나면 나와요</Wait> : data.mvp.length ? data.mvp.join(", ") : <Wait>이번에는 없어요</Wait>}</Row>}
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
        {can && (
          <div className="mt-3 -ml-2 flex gap-2">
            <button type="button" onClick={() => go("pick")} className={small}>
              {vote ? "원픽과 한마디 고치기" : "원픽 뽑기"}
            </button>
            {CONTACT && (
              <a href={`mailto:${CONTACT}?subject=${encodeURIComponent(`[탭인] ${monthDay(match.starts_at)} 기록이 달라요`)}`} className={`flex items-center ${small}`}>
                기록이 달라요
              </a>
            )}
          </div>
        )}
        {next && (
          <section className="mt-5">
            <h2 className="flex min-h-11 items-center text-[17px] font-bold">다음 픽업</h2>
            <ListRow href={`/match/${next.id}`} title={`${shortDay(next.starts_at)} ${clock(next.starts_at)}`} name={placeText(next)} strong={`${next.left}자리 남음`} photo={next.venue?.photo_url ?? null} />
          </section>
        )}
      </div>
      <div className="sticky bottom-0 -mx-5 grid grid-cols-2 gap-2.5 bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        {/* 막 뛰고 온 사람에게는 새로 걸린 배너를, 원픽에게는 원픽 그림을 먼저 보여 준다 */}
        <Link href="/profile" className={can || data.star ? cta : ctaGray}>
          내 기록 보기
        </Link>
        <Link href={next ? `/match/${next.id}` : "/"} className={can || data.star ? ctaGray : cta}>
          {next ? "다음 픽업 신청" : "픽업 보기"}
        </Link>
      </div>
      {toast}
    </main>
  );
}

const Wait = ({ children }: { children: React.ReactNode }) => <span className="font-medium text-[#6B7684]">{children}</span>;
