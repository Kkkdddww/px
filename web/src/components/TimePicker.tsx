"use client";

import { timeOptions } from "@/lib/plans";

export function TimePicker({
  now,
  lightsOff,
  onClose,
  onPick,
}: {
  now: Date;
  lightsOff: string | null;
  onClose: () => void;
  onPick: (at: Date) => void;
}) {
  const opts = timeOptions(now, lightsOff);
  const rel = opts.filter((o) => !o.label.endsWith("시"));
  const fixed = opts.filter((o) => o.label.endsWith("시"));
  const chip = (o: (typeof opts)[number]) => (
    <button
      key={o.label}
      type="button"
      disabled={o.disabled}
      onClick={() => onPick(o.at)}
      className="h-12 rounded-[14px] bg-fill px-4 text-[15px] font-bold text-t1 active:bg-brand-tint active:text-brand-deep disabled:text-t4"
    >
      {o.label}
    </button>
  );
  return (
    <>
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        className="fixed inset-0 z-[60] mx-auto max-w-[480px] bg-black/30"
      />
      <section
        role="dialog"
        aria-label="언제 갈 거예요?"
        className="fixed inset-x-0 bottom-0 z-[70] mx-auto max-w-[480px] rounded-t-[26px] bg-white px-[22px] pt-2.5 pb-[max(28px,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mb-5 h-[5px] w-[38px] rounded-[3px] bg-line" />
        <h2 className="text-[22px] font-extrabold tracking-[-0.6px]">
          언제 갈 거예요?
        </h2>
        <p className="mt-1.5 text-sm font-medium text-t3">
          다른 사람들이 오늘 갈 예정에서 볼 수 있어요
        </p>
        {opts.length === 0 || opts.every((o) => o.disabled) ? (
          <p className="mt-6 text-[15px] font-semibold text-t2">
            오늘은 더 갈 수 있는 시간이 없어요
          </p>
        ) : (
          <>
            {rel.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">{rel.map(chip)}</div>
            )}
            {fixed.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">{fixed.map(chip)}</div>
            )}
          </>
        )}
      </section>
    </>
  );
}
