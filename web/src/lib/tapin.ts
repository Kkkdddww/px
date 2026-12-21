import { ensureAnonymousSession, getSupabase } from "./supabase";
import type { HeadcountBucket } from "./status";
import type { Position } from "./geo";

export type TapinCondition = "wet" | "lights_out" | "event" | "no_net";

export type TapinResult =
  | { ok: true; id: string; weight: number; verifiedBy: "gps" | "qr" | "beacon" }
  | { ok: false; reason: "too_far"; distanceM: number }
  | { ok: false; reason: "location_required" | "rate_limited" | "court_not_found" | "not_configured" | "unknown" };

/**
 * 탭인 보내기. 현장 확인은 서버 tapin()이 한다 (docs/tapin-checkin-trust.md).
 * QR 키가 있으면 위치 없이도 된다.
 */
export async function submitTapin(input: {
  courtId: string;
  headcount: HeadcountBucket;
  conditions?: TapinCondition[];
  position?: Position | null;
  qrKey?: string | null;
}): Promise<TapinResult> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reason: "not_configured" };
  await ensureAnonymousSession();

  const { data, error } = await supabase.rpc("tapin", {
    p_court_id: input.courtId,
    p_headcount: input.headcount,
    p_conditions: input.conditions ?? [],
    p_lat: input.position?.lat ?? null,
    p_lng: input.position?.lng ?? null,
    p_accuracy: input.position?.accuracy ?? null,
    p_qr_key: input.qrKey ?? null,
  });

  if (error) {
    if (error.message === "too_far") return { ok: false, reason: "too_far", distanceM: Number(error.details) || 0 };
    if (error.message === "location_required" || error.message === "rate_limited" || error.message === "court_not_found")
      return { ok: false, reason: error.message };
    return { ok: false, reason: "unknown" };
  }
  return { ok: true, id: data.id, weight: Number(data.weight), verifiedBy: data.verified_by };
}
