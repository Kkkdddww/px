// 매니저 기록지를 폰과 서버에 함께 둔다. 체육관 인터넷이 끊겨도 계속 적을 수 있게 폰에 먼저 적고, 이어지면 보낸다.
import { finishNight, openNight, saveNight } from "./admin";
import { finished, newNight, readNight, report, type Night, type Person } from "./manager";
import type { MatchStatus } from "./match";

export interface Opened {
  match: { id: string; starts_at: string; minutes: number; /** 20270115000000_gyms.sql을 실행하기 전에는 없다 */ capacity?: number; status: MatchStatus; place: string };
  /** 저장할 때마다 1씩 는다 */
  rev: number;
  data: unknown;
  people: Person[];
}
export interface Kept extends Omit<Opened, "data"> {
  night: Night;
  /** 아직 서버에 보내지 못한 것이 있다 */
  dirty: boolean;
  /** 마지막으로 적은 때 */
  at: number;
}
export interface View {
  /** 아직 불러오는 중이면 null */
  kept: Kept | null;
  /** 열 수 없는 까닭: link_not_found, match_closed, manager_closed */
  closed: string | null;
  /** 인터넷이 끊겨서 폰에만 적고 있다 */
  offline: boolean;
  /** 다른 폰이 적은 기록지. 어느 쪽을 쓸지 매니저가 고를 때까지 보내지 않는다 */
  other: Night | null;
}
const CLOSED = ["link_not_found", "match_closed", "manager_closed"];
const PREFIX = "tapin.night.";
const FORGET = 2 * 86400_000;
const codeOf = (e: unknown) => (e instanceof Error ? e.message : "");

/** 서버를 열었을 때 어느 기록지를 쓸지. 내가 보냈는데 답을 못 받은 것이면 이어서 내 것을 쓴다. */
export function settle(mine: Kept | null, server: Opened, device: string): "mine" | "server" | "ask" {
  if (!mine?.dirty) return "server";
  if (server.rev === mine.rev) return "mine";
  const other = readNight(server.data);
  return !other || other.by === device ? "mine" : "ask";
}

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null; // 저장소를 막아 둔 브라우저
  }
}
function write(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {} // 폰에 못 적어도 서버에는 보낸다
}
function deviceId(): string {
  const id = read<string>("tapin.device") ?? crypto.randomUUID();
  write("tapin.device", id);
  return id;
}

export function createKeeper(token: string, api = { open: openNight, save: saveNight, finish: finishNight }, pause = { save: 700, retry: 5000, wait: 12_000 }) {
  const key = PREFIX + token;
  const listeners = new Set<() => void>();
  let view: View = { kept: null, closed: null, offline: false, other: null };
  let device = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false; // 화면을 닫은 뒤에는 다시 시도하지 않는다
  let reopen = true; // 다음에 이야기할 때 서버 것을 먼저 본다
  let line: Promise<unknown> = Promise.resolve(); // 서버와는 한 번에 하나씩 이야기한다

  const show = (next: Partial<View>) => {
    view = { ...view, ...next };
    listeners.forEach((tell) => tell());
  };
  const keep = (kept: Kept, more: Partial<View> = {}) => {
    // 다 보낸 기록지는 이름이 들어 있어서 폰에 남기지 않는다
    write(key, kept.night.stage === "end" && !kept.dirty ? null : kept);
    show({ kept, ...more });
  };
  const inLine = <T>(work: () => Promise<T>): Promise<T> => {
    const next = line.then(work);
    line = next.catch(() => {});
    return next;
  };
  /** 답이 너무 늦으면 끊긴 것으로 본다. 늦게라도 저장됐으면 다음에 열 때 내 기록지인 걸 알아본다 */
  const soon = <T>(work: Promise<T>) => {
    let t: ReturnType<typeof setTimeout>;
    return Promise.race([work, new Promise<never>((_, no) => (t = setTimeout(() => no(new Error("timeout")), pause.wait)))]).finally(() => clearTimeout(t));
  };

  const open = async () => {
    const { data, ...server } = await soon(api.open(token));
    reopen = false;
    const mine = view.kept;
    const other = readNight(data);
    const how = settle(mine, { ...server, data }, device);
    if (how === "server") keep({ ...server, night: other ?? newNight(server.match.minutes, device, server.match.capacity), dirty: false, at: Date.now() }, { other: null });
    else keep({ ...mine!, ...server }, { other: how === "ask" ? other : null });
  };
  const push = async () => {
    while (view.kept?.dirty && !view.other) {
      const sent = view.kept;
      try {
        const rev = await soon(api.save(token, sent.rev, sent.night));
        keep({ ...view.kept, rev, dirty: view.kept.night !== sent.night });
      } catch (e) {
        if (codeOf(e) !== "changed_elsewhere") throw e;
        await open();
      }
    }
  };
  const sync = () =>
    inLine(async () => {
      try {
        if (reopen) await open();
        await push();
        if (view.offline || view.closed) show({ offline: false, closed: null });
      } catch (e) {
        if (CLOSED.includes(codeOf(e))) return show({ closed: codeOf(e) });
        console.error("기록지 저장 실패:", e);
        reopen = true;
        show({ offline: true });
        later(pause.retry);
      }
    });
  const later = (ms: number) => {
    clearTimeout(timer);
    if (running) timer = setTimeout(sync, ms);
  };

  return {
    get: () => view,
    subscribe: (tell: () => void) => {
      listeners.add(tell);
      return () => void listeners.delete(tell);
    },
    /** 화면이 열려 있는 동안 서버와 맞춘다. 돌려준 함수를 부르면 멈춘다 */
    start() {
      running = true;
      device = deviceId();
      try {
        for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX) && !((read<Kept>(k)?.at ?? 0) > Date.now() - FORGET)) localStorage.removeItem(k);
      } catch {}
      const kept = read<Kept>(key);
      if (!view.kept && kept && readNight(kept.night)) show({ kept });
      const again = () => {
        reopen = true;
        later(0);
      };
      const onHide = () => (document.visibilityState === "hidden" ? later(0) : again());
      // 같은 폰에서 두 창을 열었으면 다른 창이 적은 것을 따라간다
      const onStorage = (e: StorageEvent) => {
        const next = e.key === key ? read<Kept>(key) : null;
        if (next && !view.kept?.dirty) show({ kept: next });
      };
      document.addEventListener("visibilitychange", onHide);
      addEventListener("online", again);
      addEventListener("storage", onStorage);
      again();
      return () => {
        document.removeEventListener("visibilitychange", onHide);
        removeEventListener("online", again);
        removeEventListener("storage", onStorage);
        running = false;
        clearTimeout(timer);
        if (view.kept?.dirty) void sync();
      };
    },
    set(night: Night) {
      keep({ ...view.kept!, night: { ...night, by: device }, dirty: true, at: Date.now() });
      later(pause.save);
    },
    /** 두 폰의 기록이 갈렸을 때 하나를 고른다 */
    choose(which: "mine" | "other") {
      if (which === "mine") keep({ ...view.kept!, dirty: true }, { other: null });
      else keep({ ...view.kept!, night: view.other!, dirty: false }, { other: null });
      later(0);
    },
    /** 기록을 넣고 원픽 뽑기를 연다. 고친 뒤 다시 불러도 된다. 못 보내면 까닭을 던진다 */
    finish: () =>
      inLine(async () => {
        clearTimeout(timer);
        keep({ ...view.kept!, dirty: true }); // 다른 폰의 기록으로 바뀐 채 끝나지 않게 한다
        for (let i = 0; i < 2 && !view.other; i++) {
          const kept = view.kept!;
          const night = finished(kept.night);
          try {
            const rev = await soon(api.finish(token, kept.rev, night, report(kept.night)));
            return keep({ ...kept, match: { ...kept.match, status: "done" }, night, rev, dirty: false }, { offline: false });
          } catch (e) {
            if (codeOf(e) !== "changed_elsewhere") throw e;
            await open();
          }
        }
      }),
  };
}
export type Keeper = ReturnType<typeof createKeeper>;
