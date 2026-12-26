"use client";

import { useCallback, useEffect, useState } from "react";
import { loadHome, saveAccount, saveVenue, uploadPhoto, type Account, type AdminHomeData } from "@/lib/admin";
import { FACILITIES, type Facility, type Venue } from "@/lib/match";
import { Chip, cta, ctaGray, Failed, field, Loading, StepPage, sub, useToast, VenuePhoto } from "../MatchUi";
import { Sheet } from "../Sheet";

type Draft = Omit<Venue, "id"> & { id: string | null };
const EMPTY: Draft = { id: null, name: "", area: "", address: "", photo_url: null, size: "", facilities: [], guide: "" };

export function AdminSettings() {
  const [home, setHome] = useState<AdminHomeData | "failed" | null>(null);
  const [account, setAccount] = useState<Account>({ bank: "", number: "", holder: "" });
  const [venue, setVenue] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast, say } = useToast();

  const load = useCallback(() => loadHome().then((h) => { setHome(h); return h; }), []);
  useEffect(() => {
    load()
      .then((h) => h.account && setAccount(h.account))
      .catch((e: unknown) => {
        console.error("설정 불러오기 실패:", e);
        setHome("failed");
      });
  }, [load]);

  if (home === null || home === "failed") return <StepPage back="/admin">{home ? <Failed /> : <Loading />}</StepPage>;

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      await load();
      setVenue(null);
      say(done);
    } catch (e) {
      console.error("설정 저장 실패:", e);
      say("저장하지 못했어요. 적은 내용을 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  };
  const pickPhoto = async (file: File | undefined) => {
    if (!file || !venue) return;
    setBusy(true);
    try {
      setVenue({ ...venue, photo_url: await uploadPhoto(file) });
    } catch (e) {
      console.error("사진 올리기 실패:", e);
      say("사진을 올리지 못했어요. 다른 사진으로 해 보세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepPage back="/admin">
      <h1 className="text-[28px] font-extrabold tracking-[-0.9px]">계좌와 체육관</h1>
      <form
        className="mt-7"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveAccount(account), "계좌를 저장했어요");
        }}
      >
        <h2 className="text-[18px] font-extrabold">입금받을 계좌</h2>
        <p className={`mt-0.5 ${sub}`}>신청한 사람에게만 보여요</p>
        <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-4">
          <label className="text-[15px] font-bold">
            은행
            <input required maxLength={20} value={account.bank} onChange={(e) => setAccount({ ...account, bank: e.target.value })} className={field} />
          </label>
          <label className="text-[15px] font-bold">
            받는 사람
            <input required maxLength={20} value={account.holder} onChange={(e) => setAccount({ ...account, holder: e.target.value })} className={field} />
          </label>
          <label className="col-span-2 text-[15px] font-bold">
            계좌번호
            <input required inputMode="numeric" pattern="[0-9\-]{6,25}" value={account.number} onChange={(e) => setAccount({ ...account, number: e.target.value.replace(/[^\d-]/g, "") })} className={field} />
          </label>
        </div>
        <button type="submit" disabled={busy} className={`mt-4 ${ctaGray}`}>
          계좌 저장
        </button>
      </form>

      <section className="mt-10">
        <h2 className="text-[18px] font-extrabold">체육관</h2>
        <p className={`mt-0.5 ${sub}`}>사진은 한 번만 넣으면 매치마다 나와요</p>
        <ul className="mt-2 divide-y divide-line">
          {home.venues.map((v) => (
            <li key={v.id}>
              <button type="button" onClick={() => setVenue(v)} className="flex w-full items-center gap-3.5 py-3 text-left">
                <VenuePhoto url={v.photo_url} className="h-[58px] w-[82px] rounded-xl" icon={22} />
                <span className="min-w-0">
                  <span className="block text-[17px] font-bold">{v.name}</span>
                  <span className="block truncate text-[14px] font-medium text-[#6B7684]">{v.address || v.area}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setVenue(EMPTY)} className={`mt-3 ${ctaGray}`}>
          체육관 추가
        </button>
      </section>

      {venue && (
        <Sheet label="체육관" onClose={() => setVenue(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveVenue(venue), "체육관을 저장했어요");
            }}
          >
            <h2 className="text-[22px] font-extrabold tracking-[-0.5px]">{venue.id ? "체육관 고치기" : "체육관 추가"}</h2>
            <label className="mt-4 block cursor-pointer">
              <VenuePhoto url={venue.photo_url} icon={34} className="h-[180px] w-full rounded-2xl" />
              <span className="mt-2 block text-center text-[15px] font-bold text-[#6B7684]">{busy ? "잠깐만요…" : venue.photo_url ? "사진 바꾸기" : "사진 넣기"}</span>
              <input type="file" accept="image/*" disabled={busy} onChange={(e) => pickPhoto(e.target.files?.[0])} className="sr-only" />
            </label>
            <label className="mt-3 block text-[15px] font-bold">
              이름
              <input required maxLength={40} value={venue.name} onChange={(e) => setVenue({ ...venue, name: e.target.value })} className={field} />
            </label>
            <label className="mt-4 block text-[15px] font-bold">
              동네
              <input required maxLength={20} placeholder="영등포구" value={venue.area} onChange={(e) => setVenue({ ...venue, area: e.target.value })} className={field} />
            </label>
            <label className="mt-4 block text-[15px] font-bold">
              주소
              <input maxLength={100} value={venue.address} onChange={(e) => setVenue({ ...venue, address: e.target.value })} className={field} />
            </label>
            <label className="mt-4 block text-[15px] font-bold">
              코트 크기
              <input maxLength={30} placeholder="28m × 15m" value={venue.size} onChange={(e) => setVenue({ ...venue, size: e.target.value })} className={field} />
            </label>
            <fieldset className="mt-5">
              <legend className="text-[15px] font-bold">있는 것만 눌러 주세요</legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {(Object.keys(FACILITIES) as Facility[]).map((f) => {
                  const on = venue.facilities.includes(f);
                  return (
                    <Chip key={f} on={on} onClick={() => setVenue({ ...venue, facilities: on ? venue.facilities.filter((x) => x !== f) : [...venue.facilities, f] })}>
                      {FACILITIES[f]}
                    </Chip>
                  );
                })}
              </div>
            </fieldset>
            <label className="mt-5 block text-[15px] font-bold">
              가는 길과 주차
              <textarea maxLength={600} rows={4} placeholder={"2번 출구에서 5분 걸어요.\n주차는 건물 뒤에 해요."} value={venue.guide} onChange={(e) => setVenue({ ...venue, guide: e.target.value })} className="mt-2 w-full rounded-2xl bg-fill p-4 text-[16px] font-medium outline-brand placeholder:text-t4" />
            </label>
            <button type="submit" disabled={busy} className={`mt-6 ${cta}`}>
              저장
            </button>
          </form>
        </Sheet>
      )}
      {toast}
    </StepPage>
  );
}
