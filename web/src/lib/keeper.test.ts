import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createKeeper, settle, type Kept, type Opened } from "./keeper";
import * as m from "./manager";

const people: m.Person[] = Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, name: `연습 ${i + 1}`, level: null }));
const match: Opened["match"] = { id: "m1", starts_at: "2027-02-06T10:00:00Z", minutes: 120, status: "confirmed", place: "연습 체육관" };

/** 서버 흉내. DB의 manager_open, manager_save, manager_finish와 같은 규칙이다 */
function server() {
  const db = { rev: 0, data: null as m.Night | null, down: false, lose: false, closed: "", finished: 0 };
  const save = async (_: string, rev: number, night: m.Night) => {
    if (db.down) throw new Error("TypeError: Failed to fetch");
    if (db.closed) throw new Error(db.closed);
    if (rev !== db.rev) throw new Error("changed_elsewhere");
    db.rev++;
    db.data = structuredClone(night);
    if (db.lose) throw new Error("TypeError: Failed to fetch"); // 저장은 됐는데 답이 안 왔다
    return db.rev;
  };
  const api = {
    open: async (): Promise<Opened> => {
      if (db.down || db.lose) throw new Error("TypeError: Failed to fetch");
      if (db.closed) throw new Error(db.closed);
      return { match, people, rev: db.rev, data: structuredClone(db.data) };
    },
    save,
    finish: async (t: string, rev: number, night: m.Night) => {
      const next = await save(t, rev, night);
      db.finished++;
      return next;
    },
  };
  return { db, api };
}
/** 폰 하나: 저장소와 창 이벤트 */
function phone() {
  const store = new Map<string, string>();
  const box = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  const localStorage = new Proxy(box, { ownKeys: () => [...store.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
  const use = () => vi.stubGlobal("localStorage", localStorage);
  return { store, use };
}
const settleDown = () => vi.advanceTimersByTimeAsync(1500);
const note = (k: ReturnType<typeof createKeeper>, count: number) => k.set(m.checkAll(k.get().kept!.night, people.slice(0, count)));

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2027-02-06T10:00:00Z") });
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("document", { visibilityState: "visible", addEventListener() {}, removeEventListener() {} });
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("removeEventListener", () => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("처음 열면 빈 기록지가 나오고, 적으면 잠시 뒤 서버에 저장된다", async () => {
  const { db, api } = server();
  phone().use();
  const k = createKeeper("t", api);
  k.start();
  expect(k.get().kept).toBeNull();
  await settleDown();
  expect(k.get().kept).toMatchObject({ rev: 0, dirty: false, night: { stage: "come", here: [] } });
  note(k, 3);
  note(k, 5);
  expect(k.get().kept!.dirty).toBe(true);
  await settleDown();
  expect(db).toMatchObject({ rev: 1 }); // 잇달아 눌러도 한 번만 보낸다
  expect(db.data!.here).toHaveLength(5);
  expect(k.get().kept).toMatchObject({ rev: 1, dirty: false });
});

it("인터넷이 끊기면 폰에 적어 두고, 다시 열어도 남아 있고, 이어지면 보낸다", async () => {
  const { db, api } = server();
  const p = phone();
  p.use();
  const k = createKeeper("t", api);
  const stop = k.start();
  await settleDown();
  db.down = true;
  note(k, 7);
  await settleDown();
  expect(k.get()).toMatchObject({ offline: true, kept: { dirty: true } });
  stop();
  await vi.advanceTimersByTimeAsync(20_000);
  expect(vi.getTimerCount()).toBe(0); // 닫은 화면은 더 시도하지 않는다
  // 화면을 새로 열었다. 아직 끊겨 있다
  const again = createKeeper("t", api);
  again.start();
  expect(again.get().kept!.night.here).toHaveLength(7);
  await settleDown();
  expect(again.get().offline).toBe(true);
  db.down = false;
  await vi.advanceTimersByTimeAsync(6000);
  expect(again.get()).toMatchObject({ offline: false, kept: { dirty: false, rev: 1 } });
  expect(db.data!.here).toHaveLength(7);
});

it("저장은 됐는데 답을 못 받았으면, 묻지 않고 내 기록을 이어서 보낸다", async () => {
  const { db, api } = server();
  phone().use();
  const k = createKeeper("t", api);
  k.start();
  await settleDown();
  db.lose = true;
  note(k, 4);
  await settleDown();
  expect(db.rev).toBe(1);
  expect(k.get().kept).toMatchObject({ rev: 0, dirty: true });
  note(k, 6);
  db.lose = false;
  await vi.advanceTimersByTimeAsync(6000);
  expect(k.get()).toMatchObject({ other: null, offline: false, kept: { dirty: false, rev: 2 } });
  expect(db.data!.here).toHaveLength(6);
});

it("다른 폰이 먼저 저장했으면 어느 기록을 쓸지 묻고, 고르기 전에는 덮어쓰지 않는다", async () => {
  for (const which of ["mine", "other"] as const) {
    const { db, api } = server();
    const [one, two] = [phone(), phone()];
    one.use();
    const a = createKeeper("t", api);
    a.start();
    await settleDown();
    two.use();
    const b = createKeeper("t", api);
    b.start();
    await settleDown();
    note(b, 9);
    await settleDown();
    one.use();
    note(a, 2);
    await settleDown();
    expect(a.get().other!.here).toHaveLength(9);
    expect(a.get().kept!.night.here).toHaveLength(2);
    note(a, 3);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(db.data!.here).toHaveLength(9);
    a.choose(which);
    await settleDown();
    expect(a.get()).toMatchObject({ other: null, kept: { dirty: false } });
    expect(a.get().kept!.night.here).toHaveLength(which === "mine" ? 3 : 9);
    expect(db.data!.here).toHaveLength(which === "mine" ? 3 : 9);
  }
});

it("끝내면 폰에 이름을 남기지 않고, 고친 뒤 다시 보낼 수 있다", async () => {
  const { db, api } = server();
  const p = phone();
  p.use();
  const k = createKeeper("t", api);
  k.start();
  await settleDown();
  k.set(m.wrapUp(m.endGame(m.begin(m.deal(m.checkAll(k.get().kept!.night, people)), Date.now()), Date.now())));
  await k.finish();
  expect(db).toMatchObject({ finished: 1, data: { stage: "end" } });
  expect(k.get().kept).toMatchObject({ dirty: false, match: { status: "done" }, night: { stage: "end" } });
  expect([...p.store.keys()]).toEqual(["tapin.device"]);
  k.set(m.fixed(m.press(m.fix(k.get().kept!.night, 1), { team: 0, no: 1, kind: 2 }, Date.now())));
  expect(p.store.has("tapin.night.t")).toBe(true);
  await settleDown();
  expect(db.data).toMatchObject({ stage: "end", unsent: true });
  await k.finish();
  expect(db).toMatchObject({ finished: 2, data: { stage: "end", unsent: false } });
  expect([...p.store.keys()]).toEqual(["tapin.device"]);
});

it("끝낼 때 못 보내면 까닭을 알려 주고 기록은 그대로 둔다", async () => {
  const { db, api } = server();
  phone().use();
  const k = createKeeper("t", api);
  k.start();
  await settleDown();
  k.set(m.wrapUp(m.endGame(m.begin(m.deal(m.checkAll(k.get().kept!.night, people)), Date.now()), Date.now())));
  db.closed = "too_early";
  await expect(k.finish()).rejects.toThrow("too_early");
  expect(k.get().kept!.night.stage).toBe("done");
  db.closed = "";
  await k.finish();
  expect(db.finished).toBe(1);
});

it("닫힌 링크는 까닭을 보여 주고, 이틀 지난 기록지는 폰에서 지운다", async () => {
  const { db, api } = server();
  const p = phone();
  p.use();
  p.store.set("tapin.night.old", JSON.stringify({ at: Date.now() - 3 * 86400_000 }));
  p.store.set("tapin.night.yesterday", JSON.stringify({ at: Date.now() - 86400_000 }));
  p.store.set("tapin.other", "1");
  db.closed = "manager_closed";
  const k = createKeeper("t", api);
  k.start();
  await settleDown();
  expect(k.get()).toMatchObject({ kept: null, closed: "manager_closed", offline: false });
  expect([...p.store.keys()].sort()).toEqual(["tapin.device", "tapin.night.yesterday", "tapin.other"]);
});

it("서버를 열었을 때 어느 기록지를 쓸지", () => {
  const night = (by: string) => ({ ...m.newNight(120, by) });
  const mine = (dirty: boolean): Kept => ({ match, people, rev: 3, night: night("나"), dirty, at: 0 });
  const at = (rev: number, by: string): Opened => ({ match, people, rev, data: night(by) });
  expect(settle(null, at(0, "너"), "나")).toBe("server");
  expect(settle(mine(false), at(5, "너"), "나")).toBe("server");
  expect(settle(mine(true), at(3, "너"), "나")).toBe("mine");
  expect(settle(mine(true), at(4, "나"), "나")).toBe("mine");
  expect(settle(mine(true), at(4, "너"), "나")).toBe("ask");
  expect(settle(mine(true), { match, people, rev: 4, data: null }, "나")).toBe("mine");
});
