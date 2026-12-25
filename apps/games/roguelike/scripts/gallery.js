// 公開用のモンスター素材一覧（monster-gallery/）を作り直す。Chrome か Edge を画面なしで使う（場所を変えるときは環境変数 BROWSER）。
// npm run gallery        … 絵・名前・ID が変わった系統の PNG と index.html
// npm run gallery -- all … 全系統
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { galleryHtml, gallerySections, sheetPage } from "./gallery-data.js";

const DIR = fileURLToPath(new URL("../monster-gallery/", import.meta.url));
const TIMEOUT_MS = 45000;
const BROWSERS = [
  process.env.BROWSER,
  ...[process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA].flatMap((dir) =>
    dir ? [join(dir, "Google/Chrome/Application/chrome.exe"), join(dir, "Microsoft/Edge/Application/msedge.exe")] : []),
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

/** @param {number} ms */
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** ブラウザの操作口につなぐ @param {string} url */
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = () => fail(new Error("ブラウザにつながりません")); });
  /** @type {Map<number, { done: (value: any) => void, fail: (error: Error) => void }>} */
  const waiting = new Map();
  let last = 0;
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const wait = waiting.get(id);
    waiting.delete(id);
    if (error) wait?.fail(new Error(error.message)); else wait?.done(result);
  };
  return (/** @type {string} */ method, /** @type {object} */ params = {}) => new Promise((done, fail) => {
    waiting.set(++last, { done, fail });
    socket.send(JSON.stringify({ id: last, method, params }));
  });
}

/** 系統ごとの PNG を作る @param {readonly import("./gallery-data.js").Section[]} sections @returns {Promise<Buffer[]>} */
async function renderSheets(sections) {
  const browser = BROWSERS.find((path) => path && existsSync(path));
  if (!browser) throw new Error("Chrome か Edge が見つかりません。環境変数 BROWSER に場所を入れてください");
  const temp = mkdtempSync(join(tmpdir(), "gallery-"));
  const page = join(temp, "sheet.html");
  writeFileSync(page, sheetPage(sections));
  const child = spawn(browser, ["--headless=new", "--remote-debugging-port=0", "--no-first-run", "--mute-audio", "--hide-scrollbars", `--user-data-dir=${join(temp, "profile")}`, pathToFileURL(page).href], { stdio: "ignore" });
  const exited = new Promise((done) => { child.once("exit", done); child.once("error", done); });
  const timer = setTimeout(() => { console.error("gallery: 時間切れ"); child.kill(); process.exit(1); }, TIMEOUT_MS);
  try {
    const portFile = join(temp, "profile", "DevToolsActivePort");
    while (!existsSync(portFile) || !readFileSync(portFile, "utf8").includes("\n")) await sleep(100);
    const port = readFileSync(portFile, "utf8").split("\n")[0];
    /** @type {{ type: string, webSocketDebuggerUrl: string } | undefined} */
    let tab;
    while (!(tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((/** @type {{ type: string }} */ t) => t.type === "page"))) await sleep(100);
    const send = await connect(tab.webSocketDebuggerUrl);
    const ready = "document.readyState === 'complete' && document.querySelectorAll('.sheet').length";
    while ((await send("Runtime.evaluate", { expression: ready })).result.value !== sections.length) await sleep(100);
    const images = [];
    let y = 0;
    for (const { width, height } of sections) {
      const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y, width, height, scale: 1 } });
      const image = Buffer.from(data, "base64");
      if (image.readUInt32BE(16) !== width || image.readUInt32BE(20) !== height) throw new Error("画像の大きさが合いません");
      images.push(image);
      y += height;
    }
    await send("Browser.close").catch(() => {});
    return images;
  } finally {
    clearTimeout(timer);
    child.kill();
    await exited;
    rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

const file = join(DIR, "index.html");
const html = readFileSync(file, "utf8");
const sections = gallerySections();
const changed = sections.filter((s) => process.argv[2] === "all" || !html.includes(`id="${s.id}" data-art="${s.art}"`) || !existsSync(join(DIR, `${s.id}.png`)));
if (changed.length > 0) {
  const images = await renderSheets(changed);
  changed.forEach((s, i) => writeFileSync(join(DIR, `${s.id}.png`), images[i]));
}
writeFileSync(file, galleryHtml(html, sections));
console.log(changed.length > 0 ? `gallery: ${changed.map((s) => s.name).join("・")} を作り直しました` : "gallery: 変更なし");
