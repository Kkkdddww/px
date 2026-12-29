// 매치 관리 (운영자만). 서버의 admin_ 함수가 한 번 더 확인한다.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fixLevels, type Division, type Level } from "./card";
import type { EarlyRow } from "./early";
import type { Opened } from "./keeper";
import type { Night, Report } from "./manager";
import type { Gender, Match, MatchLevel, Venue } from "./match";
import { clock, feeText, placeText, shortDay, teamCount } from "./match";
import type { PersonDays } from "./records";

export interface Account {
  bank: string;
  number: string;
  holder: string;
}
export type AdminMatchRow = Match & { joined: number; paid: number; sent: number; refunds: number };
export interface AdminHomeData {
  account: Account | null;
  venues: Venue[];
  matches: AdminMatchRow[];
}
export interface Signup {
  id: string;
  name: string;
  phone: string;
  token: string;
  status: "waiting" | "expired" | "sent" | "paid" | "refund";
  hold_until: string | null;
  attended: boolean;
  /** 쿠폰으로 깎은 돈 */
  discount?: number;
  team: number | null;
  /** 환불 기한이 지나서 취소한 사람 */
  late: boolean;
  played: number;
  level: { level: Level; division: Division } | null;
}
export interface Game {
  a: number;
  b: number;
  winner: number | null;
}
export type AdminMatchData = Match & { signups: Signup[]; games: Game[] };
export interface MatchInput {
  venue_id: string;
  area: string;
  starts_at: string;
  minutes: number;
  fee: number;
  capacity: number;
  min_paid: number;
  level: MatchLevel;
  gender: Gender;
  note: string;
}

let client: SupabaseClient | null | undefined;
/** 손님 화면의 익명 계정과 섞이지 않도록 로그인을 따로 저장한다. */
function admin(): SupabaseClient {
  if (client === undefined) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    client = url && key ? createClient(url, key, { auth: { storageKey: "tapin.admin", detectSessionInUrl: false } }) : null;
  }
  if (!client) throw new Error("no_supabase");
  return client;
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await admin().rpc(name, args);
  if (error) throw new Error(error.message);
  return fixLevels(data as T);
}

export async function isAdmin(): Promise<boolean> {
  const { data } = await admin().auth.getSession();
  return data.session ? rpc<boolean>("is_admin") : false;
}
export async function signIn(email: string, password: string): Promise<"ok" | "wrong" | "not_admin"> {
  const { error } = await admin().auth.signInWithPassword({ email, password });
  if (error) {
    if (error.status === 400) return "wrong";
    throw new Error(error.message);
  }
  if (await rpc<boolean>("is_admin")) return "ok";
  await signOut();
  return "not_admin";
}
export const signOut = () => admin().auth.signOut({ scope: "local" });

export const loadHome = () => rpc<AdminHomeData>("admin_home");
export const loadAdminMatch = (id: string) => rpc<AdminMatchData>("admin_match", { p_id: id });
export const saveMatch = (id: string | null, p: MatchInput) => rpc<string>("admin_save_match", { p_id: id, p });
export const setMatchStatus = (id: string, status: "confirmed" | "canceled" | "done") => rpc<null>("admin_set_status", { p_id: id, p_status: status });
export const setSignup = (id: string, status: "sent" | "paid" | "canceled") => rpc<null>("admin_set_signup", { p_signup: id, p_status: status });
export const addSignup = (id: string, name: string, phone: string) => rpc<null>("admin_add_signup", { p_id: id, p_name: name, p_phone: phone });
export const savePeople = (id: string, people: Pick<Signup, "id" | "attended" | "team">[]) => rpc<null>("admin_save_people", { p_id: id, p: people });
export const saveGames = (id: string, games: Game[]) => rpc<null>("admin_save_games", { p_id: id, p: games });
export const saveVenue = ({ id, ...p }: Omit<Venue, "id"> & { id: string | null }) => rpc<string>("admin_save_venue", { p_id: id, p });
export const saveAccount = (a: Account) => rpc<null>("admin_save_account", { p_bank: a.bank, p_number: a.number, p_holder: a.holder });
export const loadEarlyRows = () => rpc<EarlyRow[]>("admin_early");
export const dropEarly = (id: string, fake = false) => rpc<null>("admin_drop_early", { p_id: id, ...(fake && { p_fake: true }) });
export const setLevel = (signup: string, level: Level, division: Division) =>
  rpc<null>("admin_set_level", { p_signup: signup, p_level: level, p_division: division });

// ───────────── 매니저 기록지와 레벨 ─────────────

/** 매니저가 여는 링크의 번호. renew면 새로 만들고, 앞에 보낸 링크는 열리지 않는다. */
export const managerToken = (id: string, renew = false) => rpc<string>("admin_manager", { p_id: id, p_new: renew });
// 아래 셋은 로그인 없이 링크 번호만으로 쓴다. 운영자로 로그인한 폰에서는 시간이 지나도 열린다.
export const openNight = async (token: string) => {
  if (!/^[\da-f-]{36}$/i.test(token)) throw new Error("link_not_found"); // 잘려서 온 링크
  return rpc<Opened>("manager_open", { p_token: token });
};
export const saveNight = (token: string, rev: number, night: Night) => rpc<number>("manager_save", { p_token: token, p_rev: rev, p_data: night });
export const finishNight = (token: string, rev: number, night: Night, p: Report) =>
  rpc<number>("manager_finish", { p_token: token, p_rev: rev, p_data: night, p });
/** 이 픽업에 온 사람들의 모든 날. 레벨이 바뀔 차례인지는 records.ts가 계산한다. */
export const loadDays = (id: string) => rpc<PersonDays[]>("admin_days", { p_id: id });
export const saveLevels = (p: { id: string; level?: Level; division?: Division; hold?: boolean }[]) => rpc<null>("admin_save_levels", { p });

/** 휴대폰 사진은 커서 긴 쪽을 1200px로 줄여 올린다. 줄이면서 사진 속 위치 정보도 빠진다. */
export async function uploadPhoto(file: File): Promise<string> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.82));
  if (!blob) throw new Error("photo_failed");
  const path = `${crypto.randomUUID()}.jpg`;
  const bucket = admin().storage.from("venues");
  const { error } = await bucket.upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}

// ───────────── 팀과 경기 ─────────────

export const TEAMS = ["주황", "검정", "흰색", "파랑"] as const;

/** 온 사람을 섞어서 인원이 비슷한 팀으로 나눈다. */
export function shuffleTeams<T extends { attended: boolean; team: number | null }>(people: T[], random: () => number = Math.random): T[] {
  const here = people.filter((p) => p.attended);
  for (let i = here.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [here[i], here[j]] = [here[j], here[i]];
  }
  const n = teamCount(here.length);
  const team = new Map(here.map((p, i) => [p, i % n]));
  return people.map((p) => ({ ...p, team: team.get(p) ?? null }));
}

/** 만날 수 있는 두 팀. 세 팀이면 주황-검정, 검정-흰색, 흰색-주황 */
export function pairs(teams: number): [number, number][] {
  if (teams === 3) return [[0, 1], [1, 2], [2, 0]];
  const all: [number, number][] = [];
  for (let a = 0; a < teams; a++) for (let b = a + 1; b < teams; b++) all.push([a, b]);
  return all;
}
/** 다음 경기: 순서대로 돌아간다. */
export function nextGame(games: Game[], teams: number): Game {
  const order = pairs(teams);
  const [a, b] = order[games.length % order.length];
  return { a, b, winner: null };
}
export function record(games: Game[], team: number): { wins: number; losses: number } {
  const mine = games.filter((g) => g.winner !== null && (g.a === team || g.b === team));
  const wins = mine.filter((g) => g.winner === team).length;
  return { wins, losses: mine.length - wins };
}

// ───────────── 보낼 문자 ─────────────

const where = (m: Match) => `${placeText(m)}${m.venue?.address ? ` (${m.venue.address})` : ""}`;
/** 모두에게 보낼 안내. 상태에 맞춰 내용이 바뀐다. */
export function noticeText(m: Match, origin: string): string {
  const head = `${shortDay(m.starts_at)} ${clock(m.starts_at)}`;
  if (m.status === "canceled")
    return `[탭인] ${head} 픽업이 취소됐어요. 죄송해요.${m.fee ? `\n참가비 ${feeText(m.fee)}은 전액 돌려드려요. 돌려받을 계좌를 답장으로 보내 주세요.` : ""}`;
  if (m.status === "confirmed")
    return [`[탭인] ${head} 픽업이 확정됐어요!`, `장소: ${where(m)}`, m.note, "못 오게 되면 꼭 알려 주세요.", `${origin}/match/${m.id}`].filter(Boolean).join("\n");
  return [`[탭인] ${head} 픽업 안내예요.`, `장소: ${where(m)}`, `${origin}/match/${m.id}`].join("\n");
}
export const payText = (m: Match, origin: string, discount = 0) =>
  `[탭인] ${shortDay(m.starts_at)} ${clock(m.starts_at)} 픽업 참가비 ${feeText(m.fee - discount)}이 아직 확인되지 않았어요. 계좌는 여기서 볼 수 있어요.\n${origin}/match/${m.id}`;
/** 끝난 뒤 한 사람에게 보내는 개인 링크 */
export const resultText = (m: Match, s: Signup, origin: string) =>
  `[탭인] ${s.name}님, 오늘 결과를 볼 수 있어요. 같이 뛴 사람에게 한마디도 남겨 주세요.\n${origin}/match/${m.id}/after?t=${s.token}`;
/** 문자 앱을 열고 내용을 채운다 (아이폰, 안드로이드 모두) */
export const smsLink = (phone: string, text: string) => `sms:${phone}?&body=${encodeURIComponent(text)}`;
