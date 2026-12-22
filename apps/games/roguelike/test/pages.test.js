import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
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

test("公開用ビルドに試遊の絵とその入口が入らず、どのファイルの読み込み先も実在する", () => {
  const dir = mkdtempSync(join(tmpdir(), "pages-"));
  try {
    const site = buildSite(join(dir, "site")), app = join(site, "apps", "games", "roguelike");
    const scripts = readdirSync(site, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".js")).map((f) => join(site, f));
    assert.ok(scripts.length > 200);
    assert.deepEqual(scripts.filter((f) => f.endsWith("vinnagi-trial.js") || f.endsWith(".public.js")), []);
    assert.match(readFileSync(join(app, "src", "data", "trial-art.js"), "utf8"), /TRIAL_FORMS = Object\.freeze\(\[\]\)/);

    const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(readFileSync(join(app, "index.html"), "utf8"));
    /** @type {Record<string, string>} */
    const kits = JSON.parse(map?.[1] ?? "{}").imports;
    let checked = 0;
    for (const file of scripts) {
      const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const [, name] of code.matchAll(/(?:[\s}*]from |^import |\bimport\()"((?:\.{1,2}\/|@kit\/)[^"\n]+)"/gm)) {
        const target = name.startsWith("@kit/") ? join(app, kits[name] ?? "import map にない") : join(dirname(file), name);
        assert.ok(existsSync(target), `${file} → ${name}`);
        checked++;
      }
      assert.ok(!code.includes("sprites/vinnagi-trial.js"), file);
    }
    assert.ok(checked > 500, `調べた読み込み ${checked}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("試遊の絵が空なら、試遊の URL でもふつうの冒険になる", async () => {
  const art = await import("../src/data/trial-art.public.js");
  assert.equal(art.TRIAL_FORMS.length, 0);
  assert.deepEqual(Object.keys(art).sort(), Object.keys(await import("../src/data/trial-art.js")).sort());
  assert.match(readFileSync(new URL("../src/start.js", import.meta.url), "utf8"), /vinnagi = TRIAL_FORMS\.length > 0 && /);
});
