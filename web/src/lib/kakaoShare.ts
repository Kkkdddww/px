// 카카오톡 공유. 카카오 JavaScript 키(NEXT_PUBLIC_KAKAO_MAP_KEY와 같은 키)와 등록된 도메인에서만 동작한다.
// 안 되면(키 없음·SDK 실패·PC) 휴대폰 공유 창 → 링크 복사 순으로 대신한다.

import { cardHeadline, cardSummary, cardVersion, type Card } from "./card";
import { inviteUrl } from "./early";
import { feeText, longDay, placeText, timeText, type Match } from "./match";
import { areaUrl } from "./people";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    Kakao?: any;
  }
}

// 최신 버전·integrity 값은 developers.kakao.com/docs/latest/ko/javascript/download 에서 확인한다.
const SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.1/kakao.min.js";
const KEY = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;

let sdk: Promise<any> | null = null;
function loadSdk(): Promise<any> {
  if (sdk) return sdk;
  sdk = new Promise((resolve, reject) => {
    if (!KEY) return reject(new Error("no key"));
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.async = true;
    s.crossOrigin = "anonymous";
    s.onload = () => {
      const K = window.Kakao;
      if (!K) return reject(new Error("no Kakao"));
      if (!K.isInitialized()) K.init(KEY);
      resolve(K);
    };
    s.onerror = () => {
      sdk = null; // 다음에 다시 시도
      reject(new Error("카카오 SDK를 불러오지 못했어요"));
    };
    document.head.appendChild(s);
  });
  return sdk;
}

/** 공유 버튼이 보이기 전에 미리 받아 둔다 (탭 → 바로 카톡). */
export function preloadKakao() {
  loadSdk().catch(() => {});
}

export interface ShareInput {
  /** 카톡 말풍선 제목 = 보낼 문장 */
  message: string;
  /** 제목 아래 작은 글씨 */
  description: string;
  /** 절대 경로 */
  url: string;
  /** 절대 경로, 1200×630 */
  imageUrl: string;
  /** 말풍선 아래 버튼 글씨 */
  button?: string;
}

export type ShareResult = "kakao" | "native" | "copied" | "failed";

export async function shareToKakao(input: ShareInput): Promise<ShareResult> {
  try {
    const K = await loadSdk();
    const link = { mobileWebUrl: input.url, webUrl: input.url };
    K.Share.sendDefault({
      objectType: "feed",
      content: {
        title: input.message,
        description: input.description,
        imageUrl: input.imageUrl,
        imageWidth: 1200,
        imageHeight: 630,
        link,
      },
      buttons: [{ title: input.button ?? "코트 보기", link }],
    });
    return "kakao";
  } catch (e) {
    console.warn("카카오톡 공유 대신 다른 방법으로 공유:", e);
    return shareOther(input);
  }
}

/** 휴대폰 공유 창 (없으면 링크 복사) */
export async function shareOther(input: Pick<ShareInput, "message" | "url">): Promise<ShareResult> {
  try {
    if (navigator.share) {
      await navigator.share({ text: input.message, url: input.url });
      return "native";
    }
    await navigator.clipboard.writeText(`${input.message} ${input.url}`);
    return "copied";
  } catch {
    return "failed"; // 공유 창을 닫은 경우 포함
  }
}

/** 카드 공유. 카드 내용이 바뀌면 이미지 주소도 바뀐다. */
export function shareCard(card: Card): Promise<ShareResult> {
  return shareToKakao({
    message: cardHeadline(card),
    description: cardSummary(card),
    url: `${location.origin}/p/${card.slug}`,
    imageUrl: `${location.origin}/og/card/${card.slug}?v=${cardVersion(card)}`,
    button: "카드 보기",
  });
}

/** 픽업에 친구 부르기 */
export async function shareMatch(m: Match, say: (text: string) => void) {
  const result = await shareToKakao({
    message: `${longDay(m.starts_at)} ${timeText(m.starts_at)}에 같이 농구할래요?`,
    description: `${placeText(m)} · ${feeText(m.fee)}`,
    url: `${location.origin}/match/${m.id}`,
    imageUrl: `${location.origin}/brand/share.jpg`,
    button: "픽업 보기",
  });
  if (result === "copied") say("링크를 복사했어요");
}

/** 픽업 알림에 친구 부르기. code가 있으면 친구가 등록했을 때 쿠폰을 받는다. */
export async function shareSeason(say: (text: string) => void, code?: string | null) {
  const result = await shareToKakao({
    message: "탭인 시즌 1, 같이 농구할래요?",
    description: "원하는 시간과 동네를 고르면 픽업이 열릴 때 알려 줘요",
    url: inviteUrl(location.origin, code),
    imageUrl: `${location.origin}/brand/share.jpg`,
    button: "픽업 알림 받기",
  });
  if (result === "copied") say("링크를 복사했어요. 친구에게 붙여 넣어 주세요.");
}

/** 우리 동네 농구인 화면 공유 */
export function shareArea({ sido, sigungu, total, gap }: { sido: string; sigungu: string; total: number; gap: string | null }): Promise<ShareResult> {
  return shareToKakao({
    message: `${sigungu} 농구인 ${total}명이 모였어요`,
    description: gap ? `${gap}. 너도 올려 봐!` : "우리 동네에 네 카드도 올려 봐!",
    url: `${location.origin}${areaUrl(sido, sigungu)}`,
    imageUrl: `${location.origin}/og/card/home`,
    button: "우리 동네 보기",
  });
}

/** 공유용 주소들. 카카오는 이미지 주소별로 캐시하므로 분 단위로 바꿔 최신 상태가 보이게 한다. */
export function shareUrls(slug: string) {
  const origin = location.origin;
  return {
    url: `${origin}/c/${slug}`,
    imageUrl: `${origin}/og/${slug}?t=${Math.floor(Date.now() / 60_000)}`,
  };
}
