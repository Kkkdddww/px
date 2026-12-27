"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COUPON, loadCoupons, type Coupon } from "@/lib/early";
import { feeText, monthDay, shortDay } from "@/lib/match";
import { LoginLine } from "./Login";
import { cta, Failed, Loading, Notice, StepPage, sub } from "./MatchUi";

/** 점선에서 뜯는 쿠폰 한 장. 왼쪽에 금액, 오른쪽 조각(stub)에 장수나 상태를 적는다. */
export function Ticket({ amount, text, stub, off = false, href }: { amount: string; text: string; stub: string; off?: boolean; href?: string }) {
  // 점선 위아래를 동그랗게 파낸다. 배경이 무엇이든 비쳐 보인다.
  const cut = "radial-gradient(circle 9px at calc(100% - 92px) 0, #0000 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 9px at calc(100% - 92px) 100%, #0000 98%, #000) bottom / 100% 51% no-repeat";
  const body = (
    <span className={`flex min-h-[92px] items-stretch rounded-[14px] ${off ? "bg-fill text-[#6B7684]" : "bg-[#FFE8D9] text-t2"}`} style={{ mask: cut, WebkitMask: cut }}>
      <span className="flex min-w-0 flex-1 flex-col justify-center py-3.5 pr-3 pl-5">
        <span className={`text-[24px] leading-tight font-extrabold tracking-[-0.8px] ${off ? "" : "text-t1"}`}>{amount}</span>
        <span className="mt-1 text-[14px] leading-snug font-semibold">{text}</span>
      </span>
      <span className={`my-4 flex w-[92px] shrink-0 items-center justify-center border-l-2 border-dashed text-center text-[16px] font-bold ${off ? "border-[#C4CAD1]" : "border-brand text-[#B4531D]"}`}>{stub}</span>
    </span>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    <div>{body}</div>
  );
}

/** 여러 장을 한 장으로 줄여 보여 준다. 누르면 쿠폰함으로 간다. */
export const CouponLink = ({ count }: { count: number }) => <Ticket href="/coupons" amount={COUPON.amount} text={`친구 초대 쿠폰, ${COUPON.until}까지`} stub={`${count}장`} />;

/** 못 불러오면 쿠폰만 안 보이고 화면은 그대로 나온다. */
export function useFreeCoupons(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    loadCoupons()
      .then((list) => setCount(list.filter((c) => c.state === "free").length))
      .catch((e: unknown) => console.error("쿠폰 불러오기 실패:", e));
  }, []);
  return count;
}

export function CouponPage() {
  const [list, setList] = useState<Coupon[] | "failed" | null>(null);
  useEffect(() => {
    loadCoupons()
      .then(setList)
      .catch((e: unknown) => {
        console.error("쿠폰 불러오기 실패:", e);
        setList("failed");
      });
  }, []);
  const free = Array.isArray(list) ? list.filter((c) => c.state === "free").length : 0;
  return (
    <StepPage back="/profile/info">
      <h1 className="text-[26px] leading-tight font-bold tracking-[-1px]">내 쿠폰{free > 0 && ` ${free}장`}</h1>
      {list === null ? (
        <Loading />
      ) : list === "failed" ? (
        <Failed />
      ) : list.length ? (
        <>
          <p className={`mt-1.5 ${sub}`}>매치를 신청하면 한 장이 저절로 빠져요</p>
          <ul className="mt-5 grid gap-3">
            {list.map((c) => (
              <li key={c.id}>
                <Ticket
                  off={c.state !== "free"}
                  amount={feeText(c.amount)}
                  text={c.state === "used" && c.match_at ? `${shortDay(c.match_at)} 매치에 썼어요` : `친구 초대 쿠폰, ${monthDay(Date.parse(c.expires_at) - 1)}까지`}
                  stub={{ free: "사용 가능", used: "썼어요", expired: "기한 지남" }[c.state]}
                />
              </li>
            ))}
          </ul>
          <LoginLine next="/coupons">로그인하면 휴대폰을 바꿔도 쿠폰이 남아요</LoginLine>
        </>
      ) : (
        <>
          <Notice title="아직 쿠폰이 없어요" text={`친구가 사전등록하면 ${COUPON.amount} 쿠폰이 생겨요`}>
            <Link href="/" className={cta}>
              친구 부르러 가기
            </Link>
          </Notice>
          <LoginLine next="/coupons">다른 휴대폰에서 받은 쿠폰이 있나요?</LoginLine>
        </>
      )}
    </StepPage>
  );
}
