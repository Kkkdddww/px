// 카카오 로그인. 로그인 없이 쌓은 기록(익명 계정)은 로그인할 때 카카오 계정으로 옮긴다.
import { getSupabase } from "./supabase";

const MOVE_KEY = "tapin.move";
const NEXT_KEY = "tapin.next";

export interface LoginState {
  /** Supabase에서 카카오 로그인을 켰는지. 꺼져 있으면 버튼을 숨긴다. */
  ready: boolean;
  /** 카카오로 로그인했는지 */
  on: boolean;
  name: string | null;
}

/** 우리 사이트 안의 주소만 허락한다. */
export function safeNext(next: string | null): string {
  return next && /^\/(?![/\\])[^\\\s]*$/.test(next) ? next : "/profile";
}

export const loginUrl = (next: string) => `/login?next=${encodeURIComponent(next)}`;
/** 로그인해야 볼 수 있는 화면. 로그인하지 않고 닫으면 이리로 보내지 않는다 (다시 로그인 창이 뜬다). */
export const needsLogin = (path: string) => /^\/(profile|card\/new|start)(?![\w-])/.test(path);
/** 카카오에 다녀오기 전에 가려던 곳 */
export const savedNext = () => safeNext(localStorage.getItem(NEXT_KEY));

let ready: Promise<boolean> | null = null;
function kakaoReady(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return Promise.resolve(false);
  return (ready ??= fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`settings ${r.status}`))))
    .then((s: { external?: { kakao?: boolean } }) => s.external?.kakao === true)
    .catch((e: unknown) => {
      console.error("로그인 설정 확인 실패:", e);
      ready = null;
      return false;
    }));
}

async function currentUser() {
  const { data } = (await getSupabase()?.auth.getSession()) ?? { data: { session: null } };
  return data.session?.user ?? null;
}

export async function loadLogin(): Promise<LoginState> {
  const [user, isReady] = await Promise.all([currentUser(), kakaoReady()]);
  const on = !!user && !user.is_anonymous;
  const name: unknown = user?.user_metadata?.name;
  return { ready: isReady, on, name: on && typeof name === "string" && name ? name : null };
}

/** 카카오 화면으로 넘어간다. 기록을 옮길 번호를 못 받으면 넘어가지 않는다. */
export async function startKakao(next: string): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("no_supabase");
  const user = await currentUser();
  if (user?.is_anonymous) {
    const { data, error } = await supabase.rpc("login_start");
    if (error) throw new Error(error.message);
    localStorage.setItem(MOVE_KEY, data as string);
  }
  localStorage.setItem(NEXT_KEY, safeNext(next));
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "kakao",
    // Supabase는 이메일까지 묻는 게 기본이다. scope를 직접 보내 닉네임만 묻는다.
    options: { redirectTo: `${location.origin}/login`, queryParams: { scope: "profile_nickname" } },
  });
  if (error) throw error;
}

/** 로그인하기 전 기록을 옮긴다. 실패하면 번호를 남겨 두고 다음에 다시 한다. */
export async function moveRecords(): Promise<void> {
  const code = localStorage.getItem(MOVE_KEY);
  if (!code) return;
  const user = await currentUser();
  if (!user || user.is_anonymous) return;
  const { error } = await getSupabase()!.rpc("login_finish", { p_code: code });
  if (error) throw new Error(error.message);
  localStorage.removeItem(MOVE_KEY);
}

let finishing: Promise<string> | null = null;
/** 카카오에서 돌아온 주소를 처리하고, 이어서 갈 주소를 돌려준다. 번호는 한 번만 쓸 수 있어 한 번만 부른다. */
export function finishKakao(code: string): Promise<string> {
  return (finishing ??= (async () => {
    const { error } = await getSupabase()!.auth.exchangeCodeForSession(code);
    if (error) throw error;
    await moveRecords().catch((e: unknown) => console.error("기록 옮기기 실패, 다음에 다시 해요:", e));
    const next = safeNext(localStorage.getItem(NEXT_KEY));
    localStorage.removeItem(NEXT_KEY);
    return next;
  })());
}

export async function logout(): Promise<void> {
  const { error } = await getSupabase()!.auth.signOut({ scope: "local" });
  if (error) throw error;
  localStorage.removeItem(MOVE_KEY); // 다음에 다른 사람이 로그인해도 기록이 섞이지 않게
}

export async function deleteAccount(): Promise<void> {
  const supabase = getSupabase()!;
  const { error } = await supabase.rpc("delete_account");
  if (error) throw new Error(error.message);
  await logout();
}
