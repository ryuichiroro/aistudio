// Chromium の Web Audio でゲームの BGM を合成する。node scripts/export-music.js [空の出力先] [曲の id…]（id を書くと、その曲だけ）
import { spawn } from "node:child_process";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { ROOT } from "./lib/workspace.js";

const { MUSIC_BROWSER, ProgramFiles, "ProgramFiles(x86)": programFiles86, LOCALAPPDATA } = process.env;
const chrome = MUSIC_BROWSER ?? [
  ProgramFiles && join(ProgramFiles, "Google/Chrome/Application/chrome.exe"),
  LOCALAPPDATA && join(LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  programFiles86 && join(programFiles86, "Microsoft/Edge/Application/msedge.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/chromium", "/usr/bin/google-chrome",
].find((file) => file && existsSync(file));
if (!chrome) throw new Error("Chromium 系ブラウザの実行ファイルを MUSIC_BROWSER で指定してください。");

const app = "apps/games/roguelike";
const sprites = await readFile(join(ROOT, app, "sprites.html"), "utf8");
const importMap = sprites.match(/<script type="importmap">[\s\S]+?<\/script>/)?.[0];
if (!importMap) throw new Error("sprites.html の import map がありません。");

const target = process.argv[2] ? resolve(process.argv[2]) : await mkdtemp(join(tmpdir(), "roguelike-wav-"));
await mkdir(target, { recursive: true });
const temp = resolve(tmpdir());
const profile = await mkdtemp(join(temp, "roguelike-music-browser-"));
const results = Promise.withResolvers();
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    const wav = /^\/out\/([\w-]+\.wav)$/.exec(path);
    if (req.method === "POST" && (wav || path === "/out/report.json")) {
      const file = wav?.[1] ?? "report.json";
      await pipeline(req, createWriteStream(join(target, file), { flags: "wx" }));
      res.writeHead(201).end();
      if (wav) console.log(file);
      else results.resolve();
    } else if (req.method === "POST" && path === "/error") {
      const body = await Array.fromAsync(req);
      res.writeHead(200).end();
      results.reject(new Error(Buffer.concat(body).toString("utf8")));
    } else if (req.method === "GET" && path === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(`<!doctype html><meta charset="utf-8">
        ${importMap}<script type="module">
          import("/scripts/lib/music-wav.js").then(m => m.exportAll(${JSON.stringify(process.argv.slice(3))}))
            .catch(error => fetch("/error", { method: "POST", body: error.stack ?? String(error) }));
        </script>`);
    } else if (req.method === "GET" && /^\/(?:packages\/|apps\/games\/roguelike\/src\/|scripts\/lib\/music-)[\w/.-]+\.js$/.test(path)) {
      const file = resolve(ROOT, `.${path}`);
      if (!file.startsWith(ROOT + sep) || !existsSync(file)) { res.writeHead(404).end(); return; }
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" });
      await pipeline(createReadStream(file), res);
    } else {
      res.writeHead(404).end();
    }
  } catch (error) {
    if (!res.headersSent) res.writeHead(500).end();
    results.reject(error);
  }
});

let browser;
let exit;
let timeout;
try {
  await new Promise((ready, fail) => server.once("error", fail).listen(0, "127.0.0.1", ready));
  const url = `http://127.0.0.1:${server.address().port}/`;
  browser = spawn(chrome, [
    "--headless", "--mute-audio", "--disable-gpu", "--disable-extensions", "--no-first-run", "--no-default-browser-check",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    `--user-data-dir=${profile}`, url,
  ], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  browser.stderr.on("data", (chunk) => { stderr = (stderr + chunk).slice(-3000); });
  exit = new Promise((done) => browser.once("close", done));
  browser.once("error", results.reject);
  browser.once("exit", (code) => results.reject(new Error(`ブラウザが終了しました (${code})\n${stderr}`)));
  timeout = setTimeout(() => results.reject(new Error(`書き出しが5分で終わりませんでした。\n${stderr}`)), 300_000);
  await results.promise;
  console.log(`WAV と計測結果: ${target}`);
} finally {
  clearTimeout(timeout);
  server.close();
  server.closeAllConnections();
  if (browser) { browser.kill(); await exit; }
  if (dirname(profile) === temp && profile.startsWith(join(temp, "roguelike-music-browser-"))) {
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch((error) => {
      console.warn(`一時プロファイルの後片付け: ${error.message}`);
    });
  }
}
