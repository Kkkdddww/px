// 카드 저장·불러오기. Supabase가 없으면(샘플 모드) 이 브라우저에만 저장한다.
import { EXAMPLE_CARDS, fixLevels, type Card, type CardInput, type Position } from "./card";
import { ensureAnonymousSession, getSupabase } from "./supabase";

export interface RegionCount {
  sido: string;
  sigungu: string;
  total: number;
  /** 공개한 카드만 센다. 20270113000000_people_map.sql을 실행하기 전에는 5명이 안 되는 동네가 null이다. */
  positions: Record<Position, number> | null;
}

const LOCAL_KEY = "tapin.card";
export const isSampleMode = () => !getSupabase();

function readLocal(): Card | null {
  try {
    return fixLevels(JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "null") as Card | null);
  } catch {
    return null;
  }
}
function writeLocal(card: Card): Card {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(card));
  return card;
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabase()!.rpc(name, args);
  if (error) throw new Error(error.message);
  return fixLevels(data as T);
}

/** 내 카드. 처음 온 사람에게 계정을 만들지 않도록, 이미 로그인된 경우에만 묻는다. */
export async function loadMyCard(): Promise<Card | null> {
  const supabase = getSupabase();
  if (!supabase) return readLocal();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  return rpc<Card | null>("my_card");
}

export async function saveCard(input: CardInput): Promise<Card> {
  if (isSampleMode()) {
    const old = readLocal();
    return writeLocal({ slug: "my-sample", serial: 1, white: false, is_public: false, ...old, ...input });
  }
  await ensureAnonymousSession();
  return rpc<Card>("save_card", {
    p_name: input.name,
    p_jersey: input.jersey,
    p_position: input.position,
    p_height: input.height,
    p_weight: input.weight,
    p_sido: input.sido,
    p_sigungu: input.sigungu,
    p_years: input.years,
    p_level: input.level,
    p_division: input.division,
    p_stats: input.stats,
  });
}

export async function setCardOptions(card: Card, options: { is_public?: boolean; white?: boolean }): Promise<Card> {
  const next = { is_public: card.is_public, white: card.white, ...options };
  if (isSampleMode()) return writeLocal({ ...card, ...next });
  return rpc<Card>("set_card_options", { p_public: next.is_public, p_white: next.white });
}

export async function deleteCard(): Promise<void> {
  if (isSampleMode()) return localStorage.removeItem(LOCAL_KEY);
  await rpc<null>("delete_card");
}

/** 링크로 받은 카드. 서버에서도 쓴다. 없으면 null */
export async function loadCard(slug: string): Promise<Card | null> {
  if (isSampleMode()) return EXAMPLE_CARDS.find((c) => c.slug === slug) ?? null;
  return rpc<Card | null>("card_by_slug", { p_slug: slug });
}

export async function loadPeople(): Promise<RegionCount[]> {
  if (isSampleMode()) return samplePeople();
  return rpc<RegionCount[]>("people_map");
}

export async function loadRegionCards(sido: string, sigungu: string): Promise<Card[]> {
  if (isSampleMode()) return EXAMPLE_CARDS.map((c) => ({ ...c, sido, sigungu }));
  return rpc<Card[]>("region_cards", { p_sido: sido, p_sigungu: sigungu });
}

/** 내 동네 인원과, 거기서 몇 번째 포지션인지. 비공개면 rank는 null */
export interface Spot {
  total: number;
  rank: number | null;
}
export async function loadMySpot(): Promise<Spot | null> {
  if (isSampleMode()) return { total: 1, rank: readLocal()?.is_public ? 1 : null };
  return rpc<Spot | null>("my_spot");
}

/** Supabase를 연결하기 전 화면 확인용. 화면에 예시라고 적는다. */
function samplePeople(): RegionCount[] {
  const n: Record<string, number> = { 동대문구: 37, 노원구: 28, 성북구: 21, 중랑구: 16, 은평구: 11, 종로구: 3, 마포구: 31, 광진구: 24, 강남구: 26, 송파구: 33, 관악구: 18 };
  return Object.entries(n).map(([sigungu, total]) => ({
    sido: "서울",
    sigungu,
    total,
    positions: { PG: Math.round(total * 0.25), SG: Math.round(total * 0.3), SF: Math.round(total * 0.2), PF: Math.round(total * 0.15), C: Math.floor(total * 0.1) },
  }));
}
