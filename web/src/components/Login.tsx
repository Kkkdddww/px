"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { finishKakao, loadLogin, safeNext, startKakao, type LoginState } from "@/lib/login";
import { KakaoButton } from "./KakaoButton";
import { ctaGray, Loading, Notice, StepPage, sub } from "./MatchUi";

/** 로그인 상태. 아직 모르면 null */
export function useLogin(): LoginState | null {
  const [state, setState] = useState<LoginState | null>(null);
  useEffect(() => {
    loadLogin()
      .then(setState)
      .catch((e: unknown) => console.error("로그인 확인 실패:", e));
  }, []);
  return state;
}

/** 로그인을 권하는 한 줄. 이미 했거나 아직 켜지 않았으면 아무것도 안 나온다. */
export function LoginLine({ next, children, className = "mt-6" }: { next: string; children: React.ReactNode; className?: string }) {
  const login = useLogin();
  if (!login?.ready || login.on) return null;
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <p className={sub}>{children}</p>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="flex h-11 shrink-0 items-center text-[16px] font-bold text-[#B4531D]">
        로그인
      </Link>
    </div>
  );
}

type View = "wait" | "start" | "off" | "canceled" | "failed";

export function LoginPage() {
  const router = useRouter();
  const [view, setView] = useState<View>("wait");
  const [next, setNext] = useState("/profile");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const run = async () => {
      const q = new URLSearchParams(location.search);
      const code = q.get("code");
      const error = q.get("error") ?? new URLSearchParams(location.hash.slice(1)).get("error");
      if (code) return router.replace(await finishKakao(code));
      if (error) {
        console.error("카카오 로그인 실패:", error, q.get("error_description"));
        return setView(error === "access_denied" ? "canceled" : "failed");
      }
      const to = safeNext(q.get("next"));
      setNext(to);
      const login = await loadLogin();
      if (login.on) return router.replace(to);
      setView(login.ready ? "start" : "off");
    };
    run().catch((e: unknown) => {
      console.error("로그인 실패:", e);
      setView("failed");
    });
  }, [router]);

  // 카카오 화면에서 뒤로 돌아오면 버튼을 다시 누를 수 있게
  useEffect(() => {
    const again = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    addEventListener("pageshow", again);
    return () => removeEventListener("pageshow", again);
  }, []);

  const go = async () => {
    setBusy(true);
    try {
      await startKakao(next);
    } catch (e) {
      console.error("카카오 로그인 시작 실패:", e);
      setBusy(false);
      setView("failed");
    }
  };

  if (view === "wait") return <StepPage back="/profile"><Loading /></StepPage>;
  if (view !== "start")
    return (
      <StepPage back="/profile">
        <Notice
          title={{ off: "아직 로그인을 준비하고 있어요", canceled: "로그인을 취소했어요", failed: "로그인하지 못했어요" }[view]}
          text={view === "off" ? "로그인 없이도 매치를 신청할 수 있어요" : "이 브라우저에 있던 기록은 그대로예요"}
        >
          {view !== "off" && (
            <a href="/login" className={ctaGray}>
              다시 하기
            </a>
          )}
          <Link href="/" className={ctaGray}>
            매치 보기
          </Link>
        </Notice>
      </StepPage>
    );
  return (
    <StepPage back={next.startsWith("/match/") ? next : "/profile"} foot={<KakaoButton onClick={() => !busy && go()}>{busy ? "카카오로 가는 중…" : "카카오 로그인"}</KakaoButton>}>
      <h1 className="text-[26px] leading-[1.32] font-bold tracking-[-1px]">
        휴대폰을 바꿔도
        <br />
        시즌은 그대로예요
      </h1>
      <p className="mt-3 text-[16px] font-medium text-t2">지금까지 신청한 매치와 뛴 기록, 농구 카드도 카카오 계정으로 옮겨 드려요.</p>
      <p className={`mt-6 ${sub}`}>
        카카오에서는 닉네임만 받아요.{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          개인정보 처리방침
        </Link>
      </p>
    </StepPage>
  );
}
