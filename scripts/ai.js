// Windows Terminal を 1 窓 2 画面で開き、左で Claude Code、右で Codex を起動する。使い方: npm run ai
import { spawn } from "node:child_process";
import { ROOT } from "./lib/workspace.js";

/**
 * 終了後もシェルが残るよう pwsh 経由で起動するペインの引数を作る。
 * @param {string} title タブ・ペインの題
 * @param {string} command 実行するコマンド
 * @returns {string[]}
 */
function pane(title, command) {
  return ["-d", ROOT, "--title", title, "pwsh", "-NoLogo", "-NoExit", "-Command", command];
}

const args = [
  "-w", "new", "new-tab", ...pane("Claude", "claude"),
  ";", "split-pane", "-V", ...pane("Codex", "codex"),
  ";", "move-focus", "left",
];

const child = spawn("wt", args, { detached: true, stdio: "ignore" });
child.on("error", (err) => {
  console.error(`Windows Terminal (wt) を起動できません: ${err.message}`);
  process.exitCode = 1;
});
child.unref();
