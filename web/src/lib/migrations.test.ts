import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// Supabase는 앱에서 온 요청이 where 없이 update·delete하면 막는다 (함수 안에서도).
// 20270103은 20270104에서 고쳤고, 이미 실행한 파일이라 그대로 둔다.
const FIXED_LATER = ["20270103000000_cards.sql"];

it("SQL의 update·delete에는 where가 있다", () => {
  const dir = join(process.cwd(), "supabase/migrations");
  const bad: string[] = [];
  for (const file of readdirSync(dir).filter((f) => !FIXED_LATER.includes(f))) {
    const sql = readFileSync(join(dir, file), "utf8").replace(/--.*$/gm, "");
    for (const statement of sql.split(";")) {
      const m = statement.match(/\b(update\s+public\.\w+[\s\S]*?\bset\b|delete\s+from)[\s\S]*/i);
      if (m && !/\bwhere\b/i.test(m[0])) bad.push(`${file}: ${m[0].slice(0, 60)}`);
    }
  }
  expect(bad).toEqual([]);
});
