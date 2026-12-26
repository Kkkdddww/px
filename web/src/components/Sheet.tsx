"use client";

import { useEffect } from "react";

/** 아래에서 올라오는 창. 바깥을 누르거나 Esc로 닫는다. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 h-full w-full bg-black/40" />
      <div className="absolute inset-x-0 bottom-0 mx-auto max-h-[85dvh] max-w-[480px] overflow-y-auto rounded-t-[26px] bg-white px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-5 h-1 w-9 rounded-full bg-line" />
        {children}
      </div>
    </div>
  );
}
