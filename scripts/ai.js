// Windows Terminal を 1 窓 2 画面で開き、左で Claude Code、右で Codex を起動する。使い方: npm run ai
// 左の画面は dev サーバ (port 8000) が動いていなければ裏で起動し、claude を終えたら止める。
import { spawn } from "node:child_process";
import { ROOT } from "./lib/workspace.js";

const CLAUDE = [
  "if (-not (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue)) {",
  "  $dev = Start-Process node 'scripts/dev-server.js' -WindowStyle Hidden -PassThru",
  "  Write-Host 'dev server: http://localhost:8000'",
  "}",
  "claude",
  "if ($dev) { Stop-Process -Id $dev.Id -ErrorAction SilentlyContinue }",
].join("\n");

/**
 * 終了後もシェルが残るよう pwsh 経由で起動するペインの引数を作る。
 * wt は引数中の `;` を区切りとみなすので、コマンドは -EncodedCommand で渡す。
 * @param {string} title ペインの題
 * @param {string} script pwsh で実行するスクリプト
 * @returns {string[]}
 */
function pane(title, script) {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  return ["-d", ROOT, "--title", title, "pwsh", "-NoLogo", "-NoExit", "-EncodedCommand", encoded];
}

const args = [
  "-w", "new", "new-tab", ...pane("Claude", CLAUDE),
  ";", "split-pane", "-V", ...pane("Codex", "codex"),
  ";", "move-focus", "left",
];

const child = spawn("wt", args, { detached: true, stdio: "ignore" });
child.on("error", (err) => {
  console.error(`Windows Terminal (wt) を起動できません: ${err.message}`);
  process.exitCode = 1;
});
child.unref();
