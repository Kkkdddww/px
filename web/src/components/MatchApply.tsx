"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { finishTo } from "@/lib/back";
import { applyMatch, clock, errorText, feeText, loadMatch, phoneDigits, MIN_AGE, phoneText, placeText, shortDay, type MyMatch } from "@/lib/match";
import { Ticket } from "./Coupon";
import { cta, Failed, field, Loading, StepPage, sub, useToast } from "./MatchUi";

export function MatchApply({ id }: { id: string }) {
  const router = useRouter();
  const [match, setMatch] = useState<MyMatch | "failed" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();
  const back = `/match/${id}`;

  useEffect(() => {
    loadMatch(id)
      .then((m) => {
        // 없거나, 끝났거나, 이미 신청했으면 매치 화면이 알맞게 보여 준다.
        if (!m || (m.status !== "open" && m.status !== "confirmed") || (m.me && m.me.status !== "refund")) finishTo(router, back);
        else setMatch(m);
      })
      .catch((e: unknown) => {
        console.error("매치 불러오기 실패:", e);
        setMatch("failed");
      });
    // 떠난 화면이 그대로 남아 있다가 다시 보일 수 있어서 버튼을 되돌린다.
    return () => setBusy(false);
  }, [id, back, router]);

  if (match === null || match === "failed") return <StepPage back={back}>{match ? <Failed /> : <Loading />}</StepPage>;

  const ok = name.trim().length > 0 && /^01\d{8,9}$/.test(phoneDigits(phone));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    try {
      await applyMatch(id, name.trim(), phoneDigits(phone));
      finishTo(router, back);
    } catch (err) {
      console.error("신청 실패:", err);
      say(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <StepPage
        back={back}
        foot={
          <>
            <p className="mb-3 text-center text-[14px] font-medium text-[#6B7684]">
              만 {MIN_AGE}세 이상이고 만 19세가 안 되면 보호자 허락을 받았어요.{" "}
              <Link href="/refund" target="_blank" className="underline underline-offset-2">
                환불 규칙
              </Link>
              과{" "}
              <Link href="/privacy" target="_blank" className="underline underline-offset-2">
                개인정보 수집
              </Link>
              에 동의해요
            </p>
            <button type="submit" disabled={!ok || busy} className={cta}>
              {busy ? "신청하는 중…" : "동의하고 신청하기"}
            </button>
          </>
        }
      >
        <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.9px]">누가 신청하나요?</h1>
        <p className="mt-2 text-[16px] font-medium text-[#6B7684]">
          {shortDay(match.starts_at)} {clock(match.starts_at)}, {placeText(match)}
        </p>
        <label className="mt-9 block text-[15px] font-bold">
          이름
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="name" placeholder="돈을 보낼 때 쓰는 이름" className={field} />
        </label>
        <label className="mt-6 block text-[15px] font-bold">
          전화번호
          <input value={phoneText(phone)} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="010-0000-0000" className={field} />
        </label>
        <p className={`mt-2.5 ${sub}`}>픽업과 환불을 알릴 때만 써요</p>
        {!!match.coupon && (
          <section className="mt-9">
            <h2 className="mb-2 text-[15px] font-bold">쿠폰</h2>
            <Ticket amount={feeText(match.coupon)} text={match.fee > match.coupon ? `${feeText(match.fee - match.coupon)}만 보내면 돼요` : "참가비를 안 내도 돼요"} stub="쓸게요" />
          </section>
        )}
        {match.fee > 0 && <p className={`mt-6 ${sub}`}>픽업 2일 전까지 취소하면 전액 돌려드려요. 그 뒤에는 환불이 어려울 수 있어요.</p>}
      </StepPage>
      {toast}
    </form>
  );
}
