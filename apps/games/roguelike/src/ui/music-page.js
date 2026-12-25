// 曲の試聴だけの開発用ページ（sprites.html?music。GD 168 章）。1 曲 1 行の一覧で、並びと絞り込みは music-list.js。
import { OLD_MUSIC_CATALOG } from "../data/music-catalog.js";
import { MUSIC_SHEET } from "../data/sound.js";
import { THEME } from "../data/view.js";
import { createChoiceSoundList } from "./choice-sound-list.js";
import { createJoinSoundList } from "./join-sound-list.js";
import { applyDesignVars } from "./design-vars.js";
import { MUSIC_ROWS, searchMusic } from "./music-list.js";
import { createMusicPreview } from "./music-preview.js";

/** @typedef {import("./music-list.js").MusicRow} MusicRow */
/** @typedef {import("./music-list.js").SongEntry | import("./music-list.js").OldEntry} Entry */

applyDesignVars();
document.title = MUSIC_SHEET.title;
document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: new URL("./music-page.css", import.meta.url).href }));
const root = /** @type {HTMLElement} */ (document.querySelector("#app"));
root.classList.add("music-page");
for (const [name, value] of Object.entries({
  background: THEME.background, surface: THEME.panel, foreground: THEME.text, line: THEME.border,
  muted: THEME.muted, accent: THEME.accent, font: THEME.font,
})) root.style.setProperty(`--music-${name}`, value);
document.body.style.background = THEME.background;

/** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {string} [className] @param {string} [text] */
function element(tag, className = "", text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

/** @param {string} className @param {string} text @param {() => void} run */
function pushButton(className, text, run) {
  const button = element("button", className, text);
  button.type = "button";
  button.addEventListener("click", run);
  return button;
}

/** 押すと box を開け閉めするボタン @param {string} className @param {string} text @param {HTMLElement} box @param {string} name 読み上げ用の曲名 */
function foldButton(className, text, box, name) {
  const button = pushButton(className, text, () => set(box.hidden !== false));
  button.setAttribute("aria-label", `${name} ${text}`);
  button.setAttribute("aria-controls", box.id);
  /** @param {boolean} open */
  const set = (open) => {
    box.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
  };
  set(false);
  return { button, set };
}

const status = element("p", "music-status", "停止中");
status.setAttribute("role", "status");
const stop = pushButton("", "停止", () => { preview.stop(); clearSelection(); });
stop.disabled = true;

/** 再生中の行。show はボタンの見た目を変える @type {{ line: HTMLElement, button: HTMLButtonElement, show: (on: boolean) => void } | undefined} */
let current;
function clearSelection() {
  current?.line.classList.remove("playing");
  current?.show(false);
  current = undefined;
  stop.disabled = true;
  status.textContent = "停止中";
}
const preview = createMusicPreview(clearSelection);

/**
 * 1 曲ぶんの行（今の曲も昔の版も同じ形）。
 * @param {Entry} entry
 * @param {(line: HTMLElement) => void} [more] 行にほかのボタンを足す
 */
function songLine(entry, more) {
  const old = "old" in entry;
  const name = `${entry.label} ${entry.title}`;
  const line = element("div", "music-line");
  line.id = entry.id;
  const muted = entry.parts.map(() => false);

  /** @param {"loop" | "seam"} mode @param {string} className @param {string} off @param {string} on */
  const playButton = (mode, className, off, on) => {
    /** @param {boolean} playing */
    const show = (playing) => {
      button.textContent = playing ? on : off;
      button.setAttribute("aria-label", `${name} ${playing ? on : off}`);
    };
    const button = pushButton(className, off, async () => {
      const again = current?.button === button;
      preview.stop();
      clearSelection();
      if (again) return;
      const selection = { line, button, show };
      current = selection;
      line.classList.add("playing");
      show(true);
      stop.disabled = false;
      status.textContent = `${name} · ${mode === "seam" ? "継ぎ目を準備中" : "再生中"}`;
      try {
        await preview.play(entry.song, mode, muted);
        if (current === selection && mode === "seam") status.textContent = `${name} · 継ぎ目を再生中`;
      } catch {
        if (current !== selection) return;
        preview.stop();
        clearSelection();
        status.textContent = "音声を再生できませんでした";
      }
    });
    show(false);
    return button;
  };

  const detail = element("div", "music-detail");
  detail.id = `music-detail-${entry.id}`;
  const parts = element("fieldset");
  parts.append(element("legend", "", "パートをミュート"));
  entry.parts.forEach((part, i) => {
    const label = element("label");
    const checkbox = element("input");
    checkbox.type = "checkbox";
    checkbox.addEventListener("change", () => {
      muted[i] = checkbox.checked;
      if (current?.line === line) preview.mute(i, checkbox.checked);
    });
    label.append(checkbox, `${part.role} · ${part.wave}`);
    parts.append(label);
  });
  detail.append(element("p", "", `${entry.seconds.toFixed(2)} 秒 · ${entry.song.bpm} BPM · ${entry.id}`),
    playButton("seam", "", "継ぎ目を再生", "継ぎ目を停止"), parts);

  line.append(playButton("loop", "music-play", "再生", "停止"), element("span", "music-no", old ? `旧${entry.old}` : entry.label),
    element(old ? "h3" : "h2", "music-title", entry.title), element("span", "music-scene", entry.scene),
    element("span", "music-time", `${Math.round(entry.seconds)} 秒`));
  const folds = element("div", "music-folds");
  more?.(folds);
  folds.append(foldButton("", "詳しく", detail, name).button);
  line.append(folds, detail);
  return line;
}

/** 今の曲の行と、その下に畳んだ昔の版 @param {MusicRow} row */
function songItem({ entry, olds }) {
  const item = element("li");
  const box = element("div", "music-olds");
  box.id = `music-olds-${entry.id}`;
  box.append(...olds.map((old) => songLine(old)));
  const fold = olds.length ? foldButton("", `昔の版 ${olds.length}`, box, `${entry.label} ${entry.title}`) : undefined;
  item.append(songLine(entry, (folds) => { if (fold) folds.append(fold.button); }));
  if (fold) item.append(box);
  return { item, box, fold };
}

const items = new Map(MUSIC_ROWS.map((row) => [row, songItem(row)]));
const list = element("ol", "music-list");
list.append(...[...items.values()].map(({ item }) => item));

const search = element("input", "music-search");
search.type = "search";
search.placeholder = "曲名か番号で絞り込む";
search.setAttribute("aria-label", search.placeholder);
const count = element("p", "music-count");
count.setAttribute("role", "status");
/** 絞り込みのために開いた曲。絞り込みを変えたら閉じる（自分で開いた曲はそのまま） @type {Set<MusicRow>} */
const opened = new Set();
function applySearch() {
  const found = new Map(searchMusic(search.value).map(({ row, open }) => [row, open]));
  for (const [row, { item, box, fold }] of items) {
    item.hidden = !found.has(row);
    if (found.get(row) && box.hidden) { fold?.set(true); opened.add(row); }
    else if (!found.get(row) && opened.delete(row)) fold?.set(false);
  }
  count.textContent = !found.size ? "当てはまる曲がありません" : search.value.trim() ? `${found.size} 曲` : `${found.size} 曲と昔の版 ${OLD_MUSIC_CATALOG.length} 件`;
}
search.addEventListener("input", applySearch);
applySearch();

const toolbar = element("div", "music-toolbar");
toolbar.append(search, count, status, stop);
root.append(element("h1", "", MUSIC_SHEET.title), createJoinSoundList(preview.duck), createChoiceSoundList(), toolbar, list);
