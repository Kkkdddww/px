"use client";

import { useMemo } from "react";
import { renderSVG } from "uqr";
import { cardTheme, levelText, regionText, serialText, YEARS_LABEL, type Card } from "@/lib/card";
import { TapinMark } from "./TapinMark";

/** 카드 뒷면 (앞면과 같은 350×580) */
export function CardBack({ card, url }: { card: Card; url: string }) {
  const t = cardTheme(card);
  const serial = serialText(card);
  const qr = useMemo(
    () =>
      url
        ? `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(url, { border: 1, whiteColor: "#ffffff", blackColor: "#191F28" }))}`
        : null,
    [url],
  );
  const items = [
    { label: "키", value: `${card.height}cm` },
    ...(card.weight ? [{ label: "몸무게", value: `${card.weight}kg` }] : []),
    { label: "농구한 지", value: YEARS_LABEL[card.years] },
    { label: "내가 고른 수준", value: levelText(card) },
  ];
  return (
    <div className="@container aspect-[350/580] w-full select-none">
      {/* 카드 크기에 맞춰 글자도 같이 커지고 작아진다: 1em = 카드 너비 / 21.875 (350일 때 16px) */}
      <div className="relative flex h-full flex-col overflow-hidden rounded-[1.75em] p-[1.5em] text-[4.571cqw]" style={{ background: t.bg, color: t.ink }}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[1.75em] leading-tight font-extrabold tracking-[-0.03em]">{card.name}</p>
            <p className="mt-1 text-[.95em] font-bold">{regionText(card)}</p>
          </div>
          <div className="text-right">
            <TapinMark width="4em" mono className="mb-[.2em] ml-auto" />
            {serial && (
              <p className="text-[.94em] font-extrabold" style={{ color: t.serial }}>
                {serial}
              </p>
            )}
          </div>
        </div>
        <dl className="mt-[2.2em] grid gap-[1.2em]">
          {items.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-[.9em] font-bold">{label}</dt>
              <dd className="text-[1.75em] leading-[1.25] font-extrabold tracking-[-0.03em]">{value}</dd>
            </div>
          ))}
        </dl>
        <p
          aria-hidden
          className="absolute leading-[.73] font-extrabold tracking-[-0.05em]"
          style={{ fontSize: card.jersey > 9 ? "8.5em" : "10.9em", bottom: ".17em", right: ".1em", color: t.number, opacity: Math.min(t.numberOpacity, 0.34) }}
        >
          {card.jersey}
        </p>
        <div className="relative mt-auto flex items-end gap-[1em]">
          <div className="h-[6.9em] w-[6.9em] rounded-[1em] bg-white p-[.4em]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {qr && <img src={qr} alt="내 카드로 가는 QR 코드" className="h-full w-full" />}
          </div>
          <p className="pb-1 text-[.95em] leading-snug font-bold">
            찍으면
            <br />이 카드가 열려요
          </p>
        </div>
      </div>
    </div>
  );
}
