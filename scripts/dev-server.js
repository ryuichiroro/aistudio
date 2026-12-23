// リポジトリのルートを配信する開発サーバ。使い方: npm run dev [-- <port>]
// --site を付けると、公開用の _site を公開と同じ /aistudio/ の下で配信する（npm run site が _site を作ってから呼ぶ）
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, sep } from "node:path";
import { ROOT, listApps } from "./lib/workspace.js";

const args = process.argv.slice(2);
const SITE = args.includes("--site");
/** 配信元のフォルダと、その URL */
const DIR = SITE ? join(ROOT, "_site") : ROOT;
const BASE = SITE ? "/aistudio/" : "/";
const PORT = Number(args.find((a) => a !== "--site") ?? process.env.PORT ?? 8000);

/** @type {Record<string, string>} */
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

/** @returns {string} ルートに index.html がないときのアプリ一覧 */
function portal() {
  const items = listApps()
    .map((a) => `<li><a href="/${a.dir}/">${a.pkg.displayName ?? a.name}</a> — ${a.pkg.description ?? ""}</li>`)
    .join("\n");
  return `<!DOCTYPE html><html lang="ja"><meta charset="utf-8"><title>aistudio</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><ul>\n${items}\n</ul></html>`;
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (!url.pathname.startsWith(BASE)) { res.writeHead(302, { Location: BASE }).end(); return; }
  let rel;
  try { rel = decodeURIComponent(url.pathname.slice(BASE.length)); } catch { rel = ""; }
  const file = join(DIR, rel);
  if (!file.startsWith(DIR + sep) && file !== DIR) { res.writeHead(403).end(); return; }

  let target = file;
  if (existsSync(target) && statSync(target).isDirectory()) {
    if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: `${url.pathname}/` }).end(); return; }
    target = join(target, "index.html");
  }
  if (!existsSync(target)) {
    if (url.pathname === "/" && !SITE) {
      res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" }).end(portal());
      return;
    }
    res.writeHead(404, { "Content-Type": MIME[".txt"] }).end("404 Not Found");
    console.log(`404 ${url.pathname}`);
    return;
  }
  res.writeHead(200, {
    "Content-Type": MIME[extname(target).toLowerCase()] ?? "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(target).pipe(res);
});

server.listen(PORT, () => console.log(`dev: http://localhost:${PORT}${BASE}`));
