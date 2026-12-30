"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { finishTo } from "@/lib/back";
import { loadHome, saveMatch, type AdminHomeData, type MatchInput } from "@/lib/admin";
import { clock, dayKey, errorText, GENDERS, isThree, MATCH_LEVELS } from "@/lib/match";
import { cta, Failed, Loading, Rows, StepPage, sub, useToast } from "../MatchUi";

type Form = Omit<MatchInput, "starts_at"> & { date: string; time: string };
const LENGTHS: Record<number, string> = { 60: "1시간", 90: "1시간 30분", 120: "2시간", 150: "2시간 30분", 180: "3시간" };
const input = "h-11 min-w-0 max-w-[220px] bg-transparent text-right text-[16px] font-bold outline-none";

export function MatchForm({ id = null }: { id?: string | null }) {
  const router = useRouter();
  const [home, setHome] = useState<AdminHomeData | "failed" | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [filled, setFilled] = useState(false);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();
  const back = id ? `/admin/${id}` : "/admin";

  useEffect(() => {
    loadHome()
      .then((h) => {
        // 새로 올릴 때는 지난번 내용을 채워 두고 날짜만 한 주 뒤로 민다.
        const from = id ? h.matches.find((m) => m.id === id) : h.matches[h.matches.length - 1];
        if (id && !from) throw new Error("match_not_found");
        let at = from ? Date.parse(from.starts_at) : 0;
        if (from && !id) do at += 7 * 86400_000; while (at < Date.now());
        // 코트 화면에서 왔으면 그 체육관을 골라 둔다.
        const venue = !id && h.venues.find((v) => v.id === new URLSearchParams(location.search).get("venue"));
        setHome(h);
        setFilled(!id && !!from);
        setForm({
          venue_id: (venue || from?.venue)?.id ?? "",
          area: from?.area ?? "",
          date: from ? dayKey(at) : "",
          time: from ? clock(at) : "18:00",
          minutes: from?.minutes ?? 120,
          fee: from?.fee ?? 12000,
          capacity: from?.capacity ?? 18,
          min_paid: from?.min_paid ?? 10,
          level: from?.level ?? "any",
          gender: from?.gender ?? "all",
          note: from?.note ?? "",
        });
      })
      .catch((e: unknown) => {
        console.error("매치 양식 불러오기 실패:", e);
        setHome("failed");
      });
    // 떠난 화면이 그대로 남아 있다가 다시 보일 수 있어서 버튼을 되돌린다.
    return () => setBusy(false);
  }, [id]);

  if (home === "failed") return <StepPage back={back}><Failed /></StepPage>;
  if (!home || !form) return <StepPage back={back}><Loading /></StepPage>;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...form, [k]: v });
  const number = (k: "fee" | "capacity" | "min_paid", label: string, unit: string, min: number, max: number, step = 1) => (
    <Line label={label}>
      <input type="number" inputMode="numeric" required min={min} max={max} step={step} value={form[k]} onChange={(e) => set(k, e.target.valueAsNumber || 0)} onFocus={(e) => e.target.select()} className={`${input} w-24`} />
      {unit}
    </Line>
  );
  const venue = home.venues.find((v) => v.id === form.venue_id);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const { date, time, ...rest } = form;
    setBusy(true);
    try {
      const saved = await saveMatch(id, { ...rest, area: venue?.area ?? form.area.trim(), starts_at: `${date}T${time}:00+09:00` });
      finishTo(router, `/admin/${saved}`);
    } catch (err) {
      console.error("매치 올리기 실패:", err);
      say(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <StepPage back={back} foot={<button type="submit" disabled={busy} className={cta}>{id ? "저장하기" : "올리기"}</button>}>
        <h1 className="mb-6 text-[28px] font-extrabold tracking-[-0.9px]">{id ? "픽업 고치기" : "픽업 올리기"}</h1>
        <Rows>
          <Line label="장소">
            <Select value={form.venue_id} onChange={(v) => set("venue_id", v)} options={{ "": "아직 미정", ...Object.fromEntries(home.venues.map((v) => [v.id, v.name])) }} />
          </Line>
          {!venue && (
            <Line label="동네">
              <input required maxLength={20} placeholder="영등포구" value={form.area} onChange={(e) => set("area", e.target.value)} className={input} />
            </Line>
          )}
          <Line label="날짜">
            <input type="date" required value={form.date} onChange={(e) => set("date", e.target.value)} className={input} />
          </Line>
          <Line label="시작">
            <input type="time" required step={600} value={form.time} onChange={(e) => set("time", e.target.value)} className={input} />
          </Line>
          <Line label="길이">
            <Select value={String(form.minutes)} onChange={(v) => set("minutes", Number(v))} options={LENGTHS} />
          </Line>
          <Line label="방식">
            <Select value={isThree(form.capacity) ? "3" : "5"} onChange={(v) => setForm({ ...form, ...(v === "3" ? { capacity: 12, min_paid: 9 } : { capacity: 18, min_paid: 10 }) })} options={{ 5: "5대5, 18명", 3: "3대3, 12명" }} />
          </Line>
          {number("fee", "참가비", "원", 0, 100000, 500)}
          {number("capacity", "인원", "명", 4, 40)}
          {number("min_paid", "코트 결제", "명 입금하면", 1, 40)}
          <Line label="수준">
            <Select value={form.level} onChange={(v) => set("level", v as Form["level"])} options={MATCH_LEVELS} />
          </Line>
          <Line label="성별">
            <Select value={form.gender} onChange={(v) => set("gender", v as Form["gender"])} options={GENDERS} />
          </Line>
        </Rows>
        <label className="mt-5 block text-[15px] font-bold">
          안내할 말
          <textarea value={form.note} onChange={(e) => set("note", e.target.value)} maxLength={300} rows={3} placeholder="지하 2층이에요. 실내용 농구화를 신어 주세요." className="mt-2 w-full rounded-2xl bg-fill p-4 text-[16px] font-medium outline-brand placeholder:text-t4" />
        </label>
        {filled && <p className={`mt-3 ${sub}`}>지난번에 올린 내용을 채워 뒀어요. 바뀐 것만 고치세요.</p>}
        <Link href="/admin/settings" className="mt-3 inline-block py-2 text-[15px] font-semibold text-[#6B7684] underline underline-offset-4">
          체육관 추가하기
        </Link>
      </StepPage>
      {toast}
    </form>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-[54px] items-center justify-between gap-4 text-[16px]">
      <span className="shrink-0 font-medium text-[#6B7684]">{label}</span>
      <span className="flex min-w-0 items-center gap-1 font-bold">{children}</span>
    </label>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: Record<string, string> }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${input} [text-align-last:right]`}>
      {Object.entries(options).map(([k, v]) => (
        <option key={k} value={k}>
          {v}
        </option>
      ))}
    </select>
  );
}
