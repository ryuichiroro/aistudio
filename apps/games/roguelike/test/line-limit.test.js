// npm run check の「1 ファイル 300 行以内」の検査（scripts/lib/line-limit.js）。
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { countLines, findLongFiles, longFilesReport } from "../../../../scripts/lib/line-limit.js";

test("行数の検査: 301 行は落ち、300 行は通り、src/data/sprites/ は対象外。ファイル名と行数が出る", () => {
  const root = mkdtempSync(join(tmpdir(), "line-limit-"));
  /** @param {string} file @param {number} lines */
  const put = (file, lines) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), "x;\n".repeat(lines));
  };
  try {
    put("apps/games/a/src/core/long.js", 301);
    put("apps/games/a/src/ok.js", 300);
    put("apps/games/a/src/data/sprites/big.js", 900);
    put("apps/games/a/src/style.css", 900);
    put("apps/games/a/test/long.test.js", 900);
    put("packages/p/src/data/longer.js", 400);
    mkdirSync(join(root, "packages/empty"), { recursive: true });
    const found = findLongFiles(root, ["apps/games/a", "packages/p", "packages/empty"]);
    assert.deepEqual(found, [{ file: "packages/p/src/data/longer.js", lines: 400 }, { file: "apps/games/a/src/core/long.js", lines: 301 }]);
    const report = longFilesReport(found);
    assert.match(report, /2 件/);
    assert.match(report, /apps\/games\/a\/src\/core\/long\.js: 301 行/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("行数の数え方: 最後の改行の有無で変わらない", () => {
  assert.deepEqual(["", "a", "a\n", "a\nb", "a\nb\n", "a\n\n"].map(countLines), [0, 1, 1, 2, 2, 2]);
});
