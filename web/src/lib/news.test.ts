import { expect, it } from "vitest";
import { splitLinks } from "./news";

it("글 속 주소만 골라내고, 뒤에 붙은 마침표는 뺀다", () => {
  expect(splitLinks("여기요 https://www.gotapin.kr/season. 꼭!")).toEqual(["여기요 ", "https://www.gotapin.kr/season", ". 꼭!"]);
  expect(splitLinks("javascript:alert(1)")).toEqual(["javascript:alert(1)"]);
});
