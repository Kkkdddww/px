"use client";

import { useState } from "react";
import { REGIONS, SIDO } from "@/lib/regions";
import { Sheet } from "./Sheet";

export function RegionPicker({ sido: initial, sigungu, onPick, onClose }: { sido: string; sigungu: string; onPick: (sido: string, sigungu: string) => void; onClose: () => void }) {
  const [sido, setSido] = useState(initial || "서울");
  return (
    <Sheet label="동네 고르기" onClose={onClose}>
      <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">주로 어디서 뛰어요?</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {SIDO.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === sido}
            onClick={() => (REGIONS[s].length === 1 ? onPick(s, REGIONS[s][0][0]) : setSido(s))}
            className={`h-10 rounded-full px-3.5 text-[15px] font-bold ${s === sido ? "bg-t1 text-white" : "bg-fill text-t2"}`}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-5">
        {REGIONS[sido].map(([name]) => {
          const on = sido === initial && name === sigungu;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(sido, name)}
              className={`h-12 rounded-[14px] text-[15px] font-bold ${on ? "bg-brand-tint ring-2 ring-brand ring-inset" : "bg-fill"}`}
            >
              {name}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
