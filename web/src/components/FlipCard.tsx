"use client";

import { useEffect, useState } from "react";
import type { Card } from "@/lib/card";
import { CardBack } from "./CardBack";
import { PlayerCard } from "./PlayerCard";

/** 누르면 뒤집히는 카드 */
export function FlipCard({ card, flipped, onFlip }: { card: Card; flipped: boolean; onFlip: () => void }) {
  const [url, setUrl] = useState("");
  // 주소는 브라우저에서만 알 수 있다.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setUrl(`${location.origin}/p/${card.slug}`), [card.slug]);
  return (
    <button type="button" onClick={onFlip} aria-label={flipped ? "카드 앞면 보기" : "카드 뒷면 보기"} className="block w-full text-left [perspective:1400px]">
      <div
        className="relative transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none"
        style={{ transform: flipped ? "rotateY(180deg)" : undefined }}
      >
        <div className="[backface-visibility:hidden]" aria-hidden={flipped}>
          <PlayerCard card={card} />
        </div>
        <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]" aria-hidden={!flipped}>
          <CardBack card={card} url={url} />
        </div>
      </div>
    </button>
  );
}
