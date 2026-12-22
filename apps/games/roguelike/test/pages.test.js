import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSite } from "../../../../scripts/pages.js";

test("公開用ビルドに art-archive（使っていない旧素材）が入らず、ゲームと素材一覧は入る", () => {
  const dir = mkdtempSync(join(tmpdir(), "pages-"));
  try {
    const app = join(buildSite(join(dir, "site")), "apps", "games", "roguelike");
    assert.equal(existsSync(join(app, "art-archive")), false);
    assert.equal(existsSync(join(app, "index.html")), true);
    assert.equal(existsSync(join(app, "monster-gallery", "index.html")), true);
    assert.equal(existsSync(join(app, "test")), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
