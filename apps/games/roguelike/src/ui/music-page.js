// 曲の試聴だけの開発用ページ（sprites.html?music。GD 168 章）。
import { MUSIC_CATALOG, OLD_MUSIC_CATALOG } from "../data/music-catalog.js";
import { MUSIC_SHEET } from "../data/sound.js";
import { THEME } from "../data/view.js";
import { applyDesignVars } from "./design-vars.js";
import { createMusicPreview } from "./music-preview.js";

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

/** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {string} [label] */
function element(tag, label = "") {
  const node = document.createElement(tag);
  node.textContent = label;
  return node;
}

const status = element("p", "停止中");
status.setAttribute("role", "status");
const stop = element("button", "停止");
stop.type = "button";
stop.disabled = true;
const toolbar = element("div");
toolbar.className = "music-toolbar";
toolbar.append(status, stop);
const title = element("h1", MUSIC_SHEET.title);
const summary = element("p", `${MUSIC_CATALOG.length} 曲と昔の版 ${OLD_MUSIC_CATALOG.length} 件 · 継ぎ目は曲末と曲頭の前後2秒`);
summary.className = "music-summary";
root.append(title, summary, toolbar);

/** @type {{ card: HTMLElement, button: HTMLButtonElement } | undefined} */
let current;
function clearSelection() {
  current?.card.classList.remove("playing");
  current?.button.setAttribute("aria-pressed", "false");
  current = undefined;
  stop.disabled = true;
  status.textContent = "停止中";
}
const preview = createMusicPreview(clearSelection);
stop.addEventListener("click", () => { preview.stop(); clearSelection(); });

/**
 * 1 曲ぶんの札を作る。
 * @param {typeof MUSIC_CATALOG[number] | typeof OLD_MUSIC_CATALOG[number]} entry
 */
function songCard(entry) {
  const old = "of" in entry;
  const name = `${entry.label} ${entry.title}`;
  const card = element("article");
  card.className = old ? "music-track music-old" : "music-track";
  card.id = entry.id;
  const heading = element(old ? "h4" : "h3", name);
  heading.id = `music-title-${entry.id}`;
  card.setAttribute("aria-labelledby", heading.id);
  const scene = element("p", entry.scene);
  const info = element("p", `${entry.seconds.toFixed(2)} 秒 · ${entry.song.bpm} BPM · ${entry.id}`);
  info.className = "music-detail";
  const controls = element("div");
  controls.className = "music-controls";
  const muted = entry.parts.map(() => false);
  for (const [mode, label] of /** @type {const} */ ([["loop", "再生"], ["seam", "継ぎ目を再生"]])) {
    const button = element("button", label);
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", async () => {
      clearSelection();
      const selection = { card, button };
      current = selection;
      card.classList.add("playing");
      button.setAttribute("aria-pressed", "true");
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
    controls.append(button);
  }
  const parts = element("fieldset");
  parts.append(element("legend", "パートをミュート"));
  entry.parts.forEach((part, i) => {
    const label = element("label");
    const checkbox = element("input");
    checkbox.type = "checkbox";
    checkbox.addEventListener("change", () => {
      muted[i] = checkbox.checked;
      if (current?.card === card) preview.mute(i, checkbox.checked);
    });
    label.append(checkbox, `${part.role} · ${part.wave}`);
    parts.append(label);
  });
  card.append(heading, scene, info, controls, parts);
  return card;
}

for (const group of new Set(MUSIC_CATALOG.map((entry) => entry.group))) {
  const section = element("section");
  const grid = element("div");
  grid.className = "music-grid";
  section.append(element("h2", group), grid);
  root.append(section);
  for (const entry of MUSIC_CATALOG.filter((track) => track.group === group)) {
    const stack = element("div");
    stack.className = "music-stack";
    stack.append(songCard(entry), ...OLD_MUSIC_CATALOG.filter((track) => track.of === entry.id).map(songCard));
    grid.append(stack);
  }
}
