import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

/** 환경 변수가 없으면 null을 돌려준다 (샘플 모드). */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // 카카오에서 돌아온 주소는 /login 화면에서만 처리한다 (lib/login.ts).
  client = url && key ? createClient(url, key, { auth: { flowType: "pkce", detectSessionInUrl: false } }) : null;
  return client;
}

/**
 * 가입 없이 쓰기 위해 기기마다 익명 로그인을 한다.
 * Supabase 대시보드 > Authentication > Sign In / Providers 에서 Anonymous Sign-Ins를 켜야 한다.
 */
export async function ensureAnonymousSession(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return signed.user?.id ?? null;
}
