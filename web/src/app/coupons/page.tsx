import type { Metadata } from "next";
import { CouponPage } from "@/components/Coupon";

export const metadata: Metadata = { title: "내 쿠폰 | 탭인", robots: { index: false } };

export default function Page() {
  return <CouponPage />;
}
