"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { loadMyCard } from "@/lib/cards";

/** 카드가 없으면 "내 카드 만들기", 있으면 "내 카드 보기" */
export function CardCta({ className }: { className: string }) {
  const [has, setHas] = useState(false);
  useEffect(() => {
    loadMyCard().then((c) => setHas(!!c)).catch(() => {});
  }, []);
  return (
    <Link href={has ? "/me" : "/card/new"} className={`inline-flex h-14 items-center justify-center rounded-2xl px-8 text-[17px] font-bold ${className}`}>
      {has ? "내 카드 보기" : "내 카드 만들기"}
    </Link>
  );
}
