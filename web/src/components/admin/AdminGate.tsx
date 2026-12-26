"use client";

import { useEffect, useState } from "react";
import { isAdmin, signIn } from "@/lib/admin";
import { cta, field, Loading, Notice } from "../MatchUi";

/** 운영자로 로그인해야 안쪽 화면이 나온다. 실제 보호는 서버 함수가 한다. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "login" | "in" | "off">("loading");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    isAdmin().then(
      (ok) => setState(ok ? "in" : "login"),
      (e: unknown) => setState(e instanceof Error && e.message === "no_supabase" ? "off" : "login"),
    );
  }, []);

  if (state === "in") return children;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await signIn(email.trim(), password);
      if (result === "ok") setState("in");
      else setError(result === "wrong" ? "이메일이나 비밀번호가 달라요" : "운영자로 등록되지 않은 계정이에요");
    } catch (err) {
      console.error("로그인 실패:", err);
      setError("로그인하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto min-h-dvh max-w-[440px] bg-white px-5 pt-[max(20px,env(safe-area-inset-top))]">
      {state === "loading" ? (
        <Loading />
      ) : state === "off" ? (
        <Notice title="데이터베이스를 연결해 주세요" text="연습 모드에서는 매치를 관리할 수 없어요" />
      ) : (
        <form onSubmit={submit} className="pt-16">
          <h1 className="text-[28px] font-extrabold tracking-[-0.9px]">매치 관리</h1>
          <label className="mt-8 block text-[15px] font-bold">
            이메일
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
          </label>
          <label className="mt-5 block text-[15px] font-bold">
            비밀번호
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
          </label>
          <p role="alert" className="mt-3 min-h-6 text-[15px] font-semibold text-[#D04545]">
            {error}
          </p>
          <button type="submit" disabled={busy} className={`mt-3 ${cta}`}>
            로그인
          </button>
        </form>
      )}
    </main>
  );
}
