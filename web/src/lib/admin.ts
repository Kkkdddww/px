// 매치 관리 (운영자만). 서버의 admin_ 함수가 한 번 더 확인한다.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fixLevels, type Division, type Level } from "./card";
import type { EarlyRow } from "./early";
import type { Contact, Costs, GymDetail, GymInput, GymList } from "./gyms";
import type { Opened } from "./keeper";
import type { Night, Report } from "./manager";
import type { Gender, Match, MatchLevel, Venue } from "./match";
import { clock, feeText, placeText, shortDay } from "./match";
import { personOf, type PersonDays, type PersonRow } from "./records";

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
  /** 조끼 번호 */
  no?: number | null;
  /** 환불 기한이 지나서 취소한 사람 */
  late: boolean;
  played: number;
  level: { level: Level; division: Division } | null;
}
/** recorded: 매니저가 적은 기록이 있다. rule: 새 평점을 담을 수 있는 DB다. 20270116000000_rating.sql을 실행하기 전에는 없는 값이다. */
export type AdminMatchData = Match & { signups: Signup[]; recorded?: boolean; rule?: number };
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
export const setMatchStatus = (id: string, status: "confirmed" | "canceled") => rpc<null>("admin_set_status", { p_id: id, p_status: status });
export const setSignup = (id: string, status: "sent" | "paid" | "canceled") => rpc<null>("admin_set_signup", { p_signup: id, p_status: status });
export const addSignup = (id: string, name: string, phone: string) => rpc<null>("admin_add_signup", { p_id: id, p_name: name, p_phone: phone });
export const saveVenue = ({ id, ...p }: Omit<Venue, "id"> & { id: string | null }) => rpc<string>("admin_save_venue", { p_id: id, p });
export const saveAccount = (a: Account) => rpc<null>("admin_save_account", { p_bank: a.bank, p_number: a.number, p_holder: a.holder });
export const loadEarlyRows = () => rpc<EarlyRow[]>("admin_early");
export const dropEarly = (id: string, fake = false) => rpc<null>("admin_drop_early", { p_id: id, ...(fake && { p_fake: true }) });

// ───────────── 코트 관리 (20270115000000_gyms.sql) ─────────────

export const loadGyms = () => rpc<GymList>("admin_gyms");
export const loadGym = (id: string) => rpc<GymDetail>("admin_gym", { p_id: id });
export const saveGym = (id: string | null, p: GymInput) => rpc<string>("admin_save_gym", { p_id: id, p });
export const logGym = (id: string, p: Contact) => rpc<null>("admin_log_gym", { p_id: id, p });
/** 픽업을 올릴 때 고르는 체육관으로 만든다 */
export const openGym = (id: string) => rpc<string>("admin_gym_venue", { p_id: id });
export const saveCosts = (c: Costs) => rpc<null>("admin_save_costs", { p_fee: c.fee, p_manager: c.manager });
/** 오늘 연락하거나 정할 코트의 수. SQL을 실행하기 전이면 0 */
export const gymsDue = () => rpc<number>("admin_gym_due").catch(() => 0);

// ───────────── 매니저 기록지와 레벨 ─────────────

/** 매니저가 여는 링크의 번호. renew면 새로 만들고, 앞에 보낸 링크는 열리지 않는다. */
export const managerToken = (id: string, renew = false) => rpc<string>("admin_manager", { p_id: id, p_new: renew });
// 아래 셋은 로그인 없이 링크 번호만으로 쓴다. 운영자로 로그인한 폰에서는 시간이 지나도 열린다.
export const openNight = async (token: string): Promise<Opened> => {
  if (!/^[\da-f-]{36}$/i.test(token)) throw new Error("link_not_found"); // 잘려서 온 링크
  const [opened, days] = await Promise.all([
    rpc<Omit<Opened, "people"> & { people: PersonRow[] }>("manager_open", { p_token: token }),
    rpc<Record<string, PersonRow["days"]>>("manager_days", { p_token: token }),
  ]);
  return { ...opened, people: opened.people.map((p) => personOf({ ...p, days: days[p.id] })) };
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
/** 매니저에게 보내는 기록지 링크 */
export const managerText = (m: Match, url: string) =>
  `[탭인] ${shortDay(m.starts_at)} ${clock(m.starts_at)} 픽업 기록지예요. 시작 10분 전에 열어서 온 사람부터 눌러 주세요.\n${url}\n이 링크는 다른 사람에게 보내지 말아 주세요.`;
/** 끝난 뒤 한 사람에게 보내는 개인 링크 */
export const resultText = (m: Match, s: Signup, origin: string) =>
  `[탭인] ${s.name}님, 오늘 기록이 나왔어요. 함께 뛴 세 명을 칭찬하면 바로 열려요.\n${origin}/match/${m.id}/after?t=${s.token}`;
/** 문자 앱을 열고 내용을 채운다 (아이폰, 안드로이드 모두) */
export const smsLink = (phone: string, text: string) => `sms:${phone}?&body=${encodeURIComponent(text)}`;
