import { expect, it } from "vitest";
import { safeNext } from "./login";

it("로그인 뒤에는 우리 사이트 안으로만 간다", () => {
  expect(safeNext("/match/ab12")).toBe("/match/ab12");
  expect(safeNext("/match/ab12/after?t=1-2")).toBe("/match/ab12/after?t=1-2");
  for (const bad of [null, "", "profile", "//evil.com", "/\\evil.com", "/a\\b", "https://evil.com", "javascript:alert(1)", "/\n/evil.com"]) expect(safeNext(bad)).toBe("/profile");
});
