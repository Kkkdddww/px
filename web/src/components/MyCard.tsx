"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isFirstEdition, regionText, type Card } from "@/lib/card";
import { deleteCard, isSampleMode, loadMyCard, setCardOptions } from "@/lib/cards";
import { loadEarly } from "@/lib/early";
import { areaUrl } from "@/lib/people";
import { preloadKakao, shareCard } from "@/lib/kakaoShare";
import { Entrance } from "./Entrance";
import { FlipCard } from "./FlipCard";
import { KakaoButton } from "./KakaoButton";
import { BackLink } from "./MatchUi";
import { useLogin } from "./Login";
import { StorySheet } from "./StorySheet";
import { Sheet } from "./Sheet";
import { TabBar } from "./TabBar";
import { Toggle } from "./Toggle";

export function MyCard() {
  const [card, setCard] = useState<Card | null | undefined>(undefined);
  const login = useLogin();
  const [failed, setFailed] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [entering, setEntering] = useState(false);
  /** 방금 만들거나 고친 카드. 뒤로 가면 작성 화면이 아니라 MY로 간다. */
  const [made, setMade] = useState(false);
  /** 사전등록을 안 한 것이 확실할 때만 true */
  const [canJoin, setCanJoin] = useState(false);
  const [story, setStory] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    preloadKakao();
    loadEarly()
      .then((e) => setCanJoin(!e.mine))
      .catch((e: unknown) => console.error("사전등록 불러오기 실패:", e));
    loadMyCard()
      .then((c) => {
        setCard(c);
        const query = new URLSearchParams(location.search);
        setMade(query.has("made") || query.has("new"));
        if (c && query.get("new") === "1") {
          setEntering(true);
          // 새로 고치거나 뒤로 와도 다시 나오지 않게 주소를 바꾼다.
          window.history.replaceState(null, "", "/me?made=1");
        }
      })
      .catch((e: unknown) => {
        console.error("내 카드 불러오기 실패:", e);
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(t);
  }, [message]);

  if (failed || !card)
    return (
      <main className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center bg-white px-6 pb-24 text-center">
        <div className="absolute top-[max(8px,env(safe-area-inset-top))] left-5">
          <BackLink href="/profile" up={made} />
        </div>
        {failed ? (
          <>
            <h1 className="text-2xl font-extrabold">카드를 불러오지 못했어요</h1>
            <button type="button" onClick={() => location.reload()} className="mt-6 h-14 rounded-2xl bg-fill px-7 text-[17px] font-bold">
              다시 불러오기
            </button>
          </>
        ) : card === undefined ? (
          <p className="text-[15px] font-semibold text-t3">카드를 불러오는 중…</p>
        ) : (
          <>
            <h1 className="text-[26px] font-extrabold tracking-[-0.6px]">아직 카드가 없어요</h1>
            <p className="mt-2 text-[15px] font-medium text-t2">1분이면 만들어요</p>
            <Link href="/card/new" className="mt-7 flex h-14 items-center rounded-2xl bg-brand px-8 text-[17px] font-bold text-white">
              내 카드 만들기
            </Link>
          </>
        )}
        <TabBar active="me" />
      </main>
    );

  const change = async (options: { is_public?: boolean; white?: boolean }) => {
    if (busy) return;
    setBusy(true);
    try {
      setCard(await setCardOptions(card, options));
      if (options.white !== undefined) setFlipped(false);
    } catch (e) {
      console.error("카드 설정 실패:", e);
      setMessage("바꾸지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const result = await shareCard(card);
    if (result === "copied") setMessage("링크를 복사했어요");
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteCard();
      setCard(null);
    } catch (e) {
      console.error("카드 지우기 실패:", e);
      setMessage("지우지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };

  return (
    <main className="mx-auto min-h-dvh max-w-[480px] bg-bg pb-28">
      <section className="bg-t1 px-5 pt-[max(8px,env(safe-area-inset-top))] pb-6 text-white">
        <BackLink href="/profile" up={made} />
        <h1 className="sr-only">내 카드</h1>
        <div className="mx-auto mt-2 max-w-[330px]">
          <FlipCard card={card} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
        </div>
        <div className="mt-5 grid grid-cols-[104px_1fr] gap-2.5">
          <button type="button" onClick={() => setFlipped((f) => !f)} className="h-14 rounded-2xl bg-[#333D4B] text-[17px] font-bold text-white">
            뒤집기
          </button>
          <KakaoButton onClick={share}>친구한테 보내기</KakaoButton>
        </div>
        <button type="button" onClick={() => setStory(true)} className="mt-2.5 h-14 w-full rounded-2xl bg-[#333D4B] text-[17px] font-bold text-white">
          스토리에 올리기
        </button>
        <button type="button" onClick={() => setEntering(true)} className="mx-auto mt-2 block p-2 text-[15px] font-semibold text-t4 underline underline-offset-4">
          선수 입장 다시 보기
        </button>
      </section>

      <section className="grid gap-3 px-5 pt-5">
        <div className="rounded-[22px] bg-white px-5 py-1.5">
          <Row
            title="카드 공개하기"
            text={
              card.is_public
                ? "농구인 지도에서 누구나 볼 수 있어요"
                : "지금은 링크를 받은 사람만 볼 수 있어요"
            }
          >
            <Toggle label="카드 공개하기" on={card.is_public} disabled={busy} onChange={(v) => change({ is_public: v })} />
          </Row>
          {isFirstEdition(card) && (
            <Row title="1기 흰 카드" text="1기만 고를 수 있는 색이에요">
              <Toggle label="1기 흰 카드" on={card.white} disabled={busy} onChange={(v) => change({ white: v })} />
            </Row>
          )}
        </div>

        <Link href={areaUrl(card.sido, card.sigungu)} className="rounded-[22px] bg-white p-5">
          <p className="text-[17px] font-bold">{regionText(card)} 농구인 보기</p>
          <p className="mt-0.5 text-sm font-medium text-[#6B7684]">우리 동네에 어떤 포지션이 있는지 봐요</p>
        </Link>

        {canJoin && (
          <Link href="/season" className="rounded-[22px] bg-white p-5">
            <p className="text-[17px] font-bold">픽업 알림 받기</p>
            <p className="mt-0.5 text-sm font-medium text-[#6B7684]">뛰고 싶은 시간을 고르면 픽업이 열릴 때 문자로 알려 드려요</p>
          </Link>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <Link href="/card/new?edit=1" className="flex h-14 items-center justify-center rounded-2xl bg-white text-[16px] font-bold">
            카드 고치기
          </Link>
          <button type="button" onClick={() => setAsking(true)} className="h-14 rounded-2xl bg-white text-[16px] font-bold text-[#D04545]">
            카드 지우기
          </button>
        </div>
        <p className="px-1 text-[13px] leading-relaxed font-medium text-[#6B7684]">
          {isSampleMode() ? "연습 모드라서 이 브라우저에만 저장돼요. " : ""}
          {login?.on ? "카카오 계정에 저장돼 있어요. " : "카드는 만든 브라우저에서만 고치거나 지울 수 있어요. 브라우저 기록을 지우기 전에 확인해 주세요. "}
          <Link href="/privacy" className="underline underline-offset-2">
            개인정보 처리방침
          </Link>
        </p>
      </section>

      {entering && (
        <Entrance
          card={card}
          onClose={() => setEntering(false)}
          onShare={share} onStory={() => setStory(true)} />
      )}
      {story && <StorySheet card={card} onClose={() => setStory(false)} />}
      {asking && (
        <Sheet label="카드 지우기" onClose={() => setAsking(false)}>
          <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">카드를 지울까요?</h2>
          <p className="mt-2 text-[15px] font-medium text-t2">
            적은 정보가 모두 지워지고, 보낸 링크도 열리지 않아요. 다시 만들면 번호가 바뀌어요.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setAsking(false)} className="h-14 rounded-2xl bg-fill text-[17px] font-bold text-t2">
              그대로 둘게요
            </button>
            <button type="button" disabled={busy} onClick={remove} className="h-14 rounded-2xl bg-[#D04545] text-[17px] font-bold text-white disabled:opacity-60">
              지울게요
            </button>
          </div>
        </Sheet>
      )}
      {message && (
        <p role="status" className="fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-[448px] rounded-2xl bg-t1/95 px-4 py-3.5 text-[15px] font-semibold text-white">
          {message}
        </p>
      )}
      <TabBar active="me" />
    </main>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div>
        <p className="text-[17px] font-bold">{title}</p>
        <p className="mt-0.5 text-sm font-medium text-[#6B7684]">{text}</p>
      </div>
      {children}
    </div>
  );
}
