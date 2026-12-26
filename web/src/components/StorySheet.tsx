"use client";

import { useEffect, useState } from "react";
import { cardVersion, EXAMPLE_CARDS, type Card } from "@/lib/card";
import { isSampleMode } from "@/lib/cards";
import { Sheet } from "./Sheet";

/** 스토리용 세로 이미지를 미리 보고, 휴대폰 공유 창으로 보내거나 저장한다. */
export function StorySheet({ card, onClose }: { card: Card; onClose: () => void }) {
  const sample = isSampleMode();
  const src = `/og/story/${sample ? EXAMPLE_CARDS[0].slug : card.slug}?v=${cardVersion(card)}`;
  // 공유 창은 누른 직후에만 열 수 있어서 그림을 미리 받아 둔다.
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let on = true;
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.blob();
      })
      .then((b) => on && setFile(new File([b], "tapin-card.png", { type: "image/png" })))
      .catch((e: unknown) => {
        console.error("스토리 이미지 실패:", e);
        if (on) setFailed(true);
      });
    return () => {
      on = false;
    };
  }, [src]);

  const canShare = !!file && !!navigator.canShare?.({ files: [file] });
  const go = async () => {
    if (!file) return;
    if (canShare) {
      try {
        return await navigator.share({ files: [file] });
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // 공유 창을 그냥 닫음
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <Sheet label="스토리에 올리기" onClose={onClose}>
      <h2 className="text-center text-[22px] font-extrabold tracking-[-0.5px]">스토리에 올릴 이미지예요</h2>
      {sample && <p className="mt-1 text-center text-sm font-medium text-[#6B7684]">연습 모드라서 예시 카드로 보여요</p>}
      <div className="mx-auto mt-4 aspect-[9/16] h-[46dvh] overflow-hidden rounded-[18px] bg-fill">
        {failed ? (
          <p className="flex h-full items-center justify-center p-5 text-center text-[15px] font-semibold text-t2">이미지를 만들지 못했어요. 닫고 다시 열어 주세요.</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`${card.name}의 농구 카드 세로 이미지`} className="h-full w-full object-cover" />
        )}
      </div>
      <button
        type="button"
        disabled={!file}
        onClick={go}
        className="mt-5 h-14 w-full rounded-2xl bg-brand text-[17px] font-bold text-white active:bg-brand-press disabled:bg-fill disabled:text-t3"
      >
        {failed ? "만들지 못했어요" : !file ? "이미지 만드는 중…" : canShare ? "저장하거나 올리기" : "이미지 저장"}
      </button>
      <p className="mt-3 text-center text-sm font-medium text-[#6B7684]">버튼이 안 되면 그림을 길게 눌러 저장해 주세요</p>
    </Sheet>
  );
}
