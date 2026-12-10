// リポジトリのルートを配信する開発サーバ。使い方: npm run dev [-- <port>]
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize, sep } from "node:path";
import { ROOT, listApps } from "./lib/workspace.js";

const PORT = Number(process.argv[2] ?? process.env.PORT ?? 8000);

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
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch { rel = ""; }
  const file = normalize(join(ROOT, rel));
  if (!file.startsWith(ROOT + sep) && file !== ROOT) { res.writeHead(403).end(); return; }

  let target = file;
  if (existsSync(target) && statSync(target).isDirectory()) {
    if (!url.pathname.endsWith("/")) { res.writeHead(301, { Location: `${url.pathname}/` }).end(); return; }
    target = join(target, "index.html");
  }
  if (!existsSync(target)) {
    if (url.pathname === "/") {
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

server.listen(PORT, () => console.log(`dev: http://localhost:${PORT}/`));
