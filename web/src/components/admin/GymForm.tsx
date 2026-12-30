"use client";

import { useState } from "react";
import type { GymInput } from "@/lib/gyms";
import { Chip, cta, field } from "../MatchUi";

const EMPTY: GymInput = { name: "", region: "", area: "", address: "", five: null, three: null, shape: "", phone: "", url: "" };

/** 코트의 이름과 연락처를 넣거나 고친다 */
export function GymForm({ title, from = EMPTY, save }: { title: string; from?: GymInput; save: (p: GymInput) => Promise<void> }) {
  const [g, setG] = useState<GymInput>(() => ({ name: from.name, region: from.region, area: from.area, address: from.address, five: from.five, three: from.three, shape: from.shape, phone: from.phone, url: from.url }));
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const text = (k: "name" | "region" | "area" | "address" | "phone" | "url" | "shape", label: string, max: number, placeholder = "", required = false) => (
    <label className="block min-w-0 text-[15px] font-bold">
      {label}
      <input required={required} type={k === "url" ? "url" : "text"} maxLength={max} placeholder={placeholder} value={g[k]} onChange={(e) => setG({ ...g, [k]: e.target.value })} className={field} />
    </label>
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setState("busy");
        save(g).catch((err: unknown) => {
          console.error("코트 저장 실패:", err);
          setState("failed");
        });
      }}
    >
      <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">{title}</h2>
      <div className="mt-4 grid gap-4">
        {text("name", "이름", 60, "", true)}
        <div className="grid grid-cols-2 gap-2.5">
          {text("region", "지역", 10, "서울", true)}
          {text("area", "동네", 20, "영등포구", true)}
        </div>
        {text("address", "주소", 200)}
        {text("phone", "전화번호", 120, "여러 개면 쉼표로 나눠요")}
        {text("url", "예약 페이지", 300, "https://")}
        {text("shape", "크기와 시설", 400, "28m × 15m, 샤워실, 주차 10대")}
        <fieldset>
          <legend className="text-[15px] font-bold">할 수 있는 경기</legend>
          <div className="mt-2.5 flex gap-2">
            <Chip on={g.five === true} onClick={() => setG({ ...g, five: g.five === true ? false : true })}>
              5대5
            </Chip>
            <Chip on={g.three === true} onClick={() => setG({ ...g, three: g.three === true ? false : true })}>
              3대3
            </Chip>
          </div>
        </fieldset>
      </div>
      <p role="alert" className="mt-2 min-h-6 text-[15px] font-semibold text-[#D04545]">
        {state === "failed" && "저장하지 못했어요. 적은 내용을 확인해 주세요."}
      </p>
      <button type="submit" disabled={state === "busy"} className={`mt-1 ${cta}`}>
        저장
      </button>
    </form>
  );
}
