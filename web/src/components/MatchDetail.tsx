"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { preloadKakao, shareToKakao } from "@/lib/kakaoShare";
import {
  canRefund, clock, errorText, feeText, GENDERS, holdText, leaveMatch, lengthText, loadMatch, longDay, markSent, MATCH_LEVELS, placeText,
  shortDay, teamsText, timeText, type MyMatch,
} from "@/lib/match";
import { KakaoButton } from "./KakaoButton";
import { BackLink, cta, ctaGray, Failed, Loading, Notice, Row, Rows, StepPage, sub, useToast, VenuePhoto } from "./MatchUi";
import { Sheet } from "./Sheet";

const h1 = "text-[28px] leading-tight font-extrabold tracking-[-0.9px]";

export function MatchDetail({ id }: { id: string }) {
  const [state, setState] = useState<{ match: MyMatch | null; now: number } | "failed" | null>(null);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const { toast, say, copy } = useToast();

  useEffect(() => {
    preloadKakao();
    loadMatch(id)
      .then((match) => setState({ match, now: Date.now() }))
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setState("failed");
      });
  }, [id]);

  if (state === null || state === "failed" || !state.match)
    return (
      <StepPage back="/match">
        {state === null ? (
          <Loading />
        ) : state === "failed" ? (
          <Failed />
        ) : (
          <Notice title="없는 매치예요">
            <Link href="/match" className={ctaGray}>
              다른 매치 보기
            </Link>
          </Notice>
        )}
      </StepPage>
    );

  const { match: m, now } = state;
  const me = m.me;
  const started = now >= Date.parse(m.starts_at);

  const run = async (work: () => Promise<MyMatch>) => {
    setBusy(true);
    try {
      setState({ match: await work(), now: Date.now() });
      return true;
    } catch (e) {
      console.error("매치 저장 실패:", e);
      say(errorText(e));
      loadMatch(id).then((match) => setState({ match, now: Date.now() })).catch(() => {});
      return false;
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };
  const invite = async () => {
    const result = await shareToKakao({
      message: `${longDay(m.starts_at)} ${timeText(m.starts_at)}에 같이 농구할래요?`,
      description: `${placeText(m)} · ${feeText(m.fee)}`,
      url: `${location.origin}/match/${m.id}`,
      imageUrl: `${location.origin}/brand/about.png`,
      button: "매치 보기",
    });
    if (result === "copied") say("링크를 복사했어요");
  };

  const cancelSheet = asking && (
    <Sheet label="신청 취소" onClose={() => setAsking(false)}>
      <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">신청을 취소할까요?</h2>
      <p className="mt-2 text-[16px] font-medium text-t2">
        {me?.status === "waiting" || !m.fee
          ? "맡아 둔 자리가 다른 사람에게 넘어가요."
          : canRefund(m, now)
            ? "보낸 돈은 전액 돌려드려요. 돌려받을 계좌는 문자로 여쭤볼게요."
            : "매치 2일 전이 지나서 환불이 어려울 수 있어요. 확인하고 문자로 알려 드릴게요."}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={() => setAsking(false)} className={ctaGray}>
          그대로 둘게요
        </button>
        <button type="button" disabled={busy} onClick={() => run(() => leaveMatch(id))} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-50">
          취소할게요
        </button>
      </div>
    </Sheet>
  );

  // 돈을 보내야 하는 사람에게는 계좌부터 보여 준다.
  if (me && (me.status === "waiting" || me.status === "sent") && me.account && !started && m.status !== "canceled") {
    const waiting = me.status === "waiting";
    return (
      <StepPage
        back="/match"
        foot={
          waiting ? (
            <div className="grid grid-cols-[1fr_1.4fr] gap-2.5">
              <button type="button" disabled={busy} onClick={() => run(() => markSent(id))} className={ctaGray}>
                보냈어요
              </button>
              <button type="button" onClick={() => copy(`${me.account!.bank} ${me.account!.number}`, "계좌를 복사했어요")} className={cta}>
                계좌 복사
              </button>
            </div>
          ) : (
            <KakaoButton onClick={invite}>친구도 부르기</KakaoButton>
          )
        }
      >
        <h1 className={h1}>
          {waiting ? (
            <>
              {feeText(m.fee)}을<br />
              보내 주세요
            </>
          ) : (
            <>
              입금을 확인하고
              <br />
              있어요
            </>
          )}
        </h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">
          {waiting ? `${me.hold_until ? holdText(me.hold_until, now) : ""} 자리를 맡아 둘게요` : "확인하면 ‘신청을 마쳤어요’라고 바뀌어요"}
        </p>
        <div className="mt-8">
          <Rows>
            <Row label="매치">
              {shortDay(m.starts_at)} {clock(m.starts_at)}
            </Row>
            <Row label="은행">{me.account.bank}</Row>
            <Row label="계좌">
              <span className="select-all">{me.account.number}</span>
            </Row>
            <Row label="받는 사람">{me.account.holder}</Row>
            <Row label="보내는 이름">{me.name}</Row>
          </Rows>
        </div>
        <p className={`mt-4 ${sub}`}>매치가 열리지 않으면 전액 돌려드려요</p>
        <button type="button" onClick={() => setAsking(true)} className="mt-4 -ml-2 p-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
          신청 취소
        </button>
        {cancelSheet}
        {toast}
      </StepPage>
    );
  }

  const closed = m.status === "canceled" || m.status === "done" || started;
  const joined = me?.status === "paid";
  const status =
    m.status === "canceled"
      ? "취소된 매치예요"
      : me?.status === "refund"
        ? "신청을 취소했어요. 환불은 문자로 알려 드릴게요."
        : m.status === "done"
          ? "끝난 매치예요"
          : started
            ? "이미 시작한 매치예요"
            : joined
              ? "신청을 마쳤어요"
              : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col bg-white">
      <div className="relative">
        <VenuePhoto url={m.venue?.photo_url} icon={38} className="h-[212px] w-full md:h-[280px]" />
        <div className="absolute top-[max(8px,env(safe-area-inset-top))] left-3 rounded-full bg-white/90 [&_a]:ml-0">
          <BackLink href="/match" label="매치 목록으로" />
        </div>
      </div>
      <div className="flex-1 px-5 pt-6 pb-8">
        {status && <p className="mb-4 rounded-2xl bg-brand-tint px-4 py-3 text-[16px] font-bold text-[#B4531D]">{status}</p>}
        <h1 className={h1}>
          {longDay(m.starts_at)}
          <br />
          {timeText(m.starts_at)}
        </h1>
        <p className="mt-2.5 text-[18px] font-bold">{placeText(m)}</p>
        {m.venue ? (
          m.venue.address && (
            <p className={sub}>
              {m.venue.address} ·{" "}
              <a href={`https://map.kakao.com/link/search/${encodeURIComponent(m.venue.address)}`} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                지도 보기
              </a>
            </p>
          )
        ) : (
          <p className={sub}>장소가 정해지면 문자로 알려 드려요</p>
        )}
        <div className="mt-5">
          <Rows>
            <Row label="시간">{lengthText(m.minutes)}</Row>
            <Row label="방식">{teamsText(m.capacity)}</Row>
            <Row label="수준">{MATCH_LEVELS[m.level]}</Row>
            <Row label="성별">{GENDERS[m.gender]}</Row>
            {!closed && <Row label="남은 자리">{m.left}자리</Row>}
            <Row label="참가비">{feeText(m.fee)}</Row>
            {m.fee > 0 && <Row label="환불">2일 전까지 전액</Row>}
          </Rows>
        </div>
        {m.note && <p className="mt-4 text-[16px] font-medium whitespace-pre-line text-t2">{m.note}</p>}
        {joined && !closed && (
          <button type="button" onClick={() => setAsking(true)} className="mt-4 -ml-2 p-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
            신청 취소
          </button>
        )}
      </div>
      <div className="sticky bottom-0 bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        {m.status === "done" && me?.attended ? (
          <Link href={`/match/${m.id}/after`} className={cta}>
            내 결과 보기
          </Link>
        ) : closed ? (
          <Link href="/match" className={ctaGray}>
            다른 매치 보기
          </Link>
        ) : joined ? (
          <KakaoButton onClick={invite}>친구도 부르기</KakaoButton>
        ) : m.left ? (
          <Link href={`/match/${m.id}/apply`} className={cta}>
            {m.fee ? `${feeText(m.fee)} 신청하기` : "신청하기"}
          </Link>
        ) : (
          <button type="button" disabled className={ctaGray}>
            마감됐어요
          </button>
        )}
      </div>
      {cancelSheet}
      {toast}
    </main>
  );
}
