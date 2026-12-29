"use client";

import { LEVEL_STEPS, levelText, type LevelStep } from "@/lib/card";
import { LevelBadge } from "./LevelBadge";
import { Option } from "./MatchUi";

/** 레벨 10단계 고르기. 낮은 것부터 나온다. */
export function LevelList({ value, onChange }: { value: LevelStep | null; onChange: (s: LevelStep) => void }) {
  return (
    <ul>
      {LEVEL_STEPS.map((s) => (
        <Option key={levelText(s)} on={value?.level === s.level && value.division === s.division} onClick={() => onChange({ level: s.level, division: s.division })}>
          <span className="flex min-w-0 flex-1 items-center gap-3.5">
            <LevelBadge level={s.level} division={s.division} small className="w-8" />
            <span className="text-[17px] leading-snug">
              {s.text}
              <span className="block text-[14px] font-medium text-[#6B7684]">{levelText(s)}</span>
            </span>
          </span>
        </Option>
      ))}
    </ul>
  );
}
