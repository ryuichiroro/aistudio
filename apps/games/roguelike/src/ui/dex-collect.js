// 図鑑のマップと BGM のページ（GD 269 章）。集めていないものの名前は、画面にも読み上げにも出さない。描画のみ。
import { COLLECTION_TEXT as T } from "../data/collection.js";
import { SPRITE_SIZE } from "../data/sprites/index.js";
import { themeById } from "../data/themes/index.js";
import { THEME } from "../data/view.js";
import { collected, mapEntries, sceneText, songEntries } from "../core/collection.js";
import { createButton, setCurrent } from "./button.js";
import { setPhrases } from "./phrase.js";
import { makePixelated, spriteCanvas } from "./sprite-cache.js";

/** @typedef {import("../core/collection.js").Collection} Collection */
/** 曲の聞き直し（ui/sound.js の listen） @typedef {{ play: (id: string) => void, stop: () => void, playing: () => string | null, silent: () => boolean }} Listen */

/** 見本の並び: # 壁・. 床・0 と 1 通れない飾り・a と b 床の飾り（番目は景色の飾りの順。足りなければ先頭に戻る） */
const SAMPLE = Object.freeze(["#########", "#0.a...1#", "...b..a..", "#1...a.0#"]);
const SAMPLE_SCALE = 2;

/** @param {string} className @param {string} [text] @param {"div" | "ul" | "li"} [tag] */
function box(className, text, tag = "div") {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) setPhrases(node, text);
  return node;
}

/** 景色の床・壁・飾りの絵から、見本を描く @param {string} id @returns {HTMLCanvasElement} */
function sample(id) {
  const theme = themeById(id);
  const { lit } = theme.palettes;
  const size = SPRITE_SIZE * SAMPLE_SCALE;
  const canvas = document.createElement("canvas");
  canvas.className = "dex-map-sample";
  canvas.width = SAMPLE[0].length * size;
  canvas.height = SAMPLE.length * size;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", T.sample(theme.name));
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const blocks = theme.decos.filter((d) => d.block), loose = theme.decos.filter((d) => !d.block);
  SAMPLE.forEach((row, y) => [...row].forEach((c, x) => {
    /** @param {import("@kit/pixel").Pixmap} rows */
    const draw = (rows) => ctx.drawImage(spriteCanvas(rows, lit, SAMPLE_SCALE), x * size, y * size);
    if (c === "#") { draw(theme.wall[x % theme.wall.length]); return; }
    draw(theme.floor[(x + y * 2) % theme.floor.length]);
    const list = c === "0" || c === "1" ? blocks : c === "a" || c === "b" ? loose : [];
    if (list.length > 0) draw(list[(c === "1" || c === "b" ? 1 : 0) % list.length].rows);
  }));
  makePixelated(canvas);
  return canvas;
}

/** マップの一覧 @param {Collection} collection @returns {HTMLElement[]} */
export function mapPage(collection) {
  const entries = mapEntries();
  const { got, total } = collected(entries, collection.maps);
  const grid = box("dex-maps", undefined, "ul");
  for (const m of entries) {
    const known = collection.maps.includes(m.id);
    const card = box("dex-map", undefined, "li");
    card.dataset.got = String(known);
    const blank = box("dex-map-sample dex-map-blank", T.unknown);
    blank.setAttribute("aria-hidden", "true");
    card.append(known ? sample(m.id) : blank, box("dex-map-name", known ? m.name : T.unknown), box("dex-note", T.floors(m.floors)), ...(known ? [box("dex-map-desc", m.desc)] : []));
    grid.append(card);
  }
  return [box("dex-progress", T.progress(got, total)), grid];
}

/**
 * BGM の一覧。
 * @param {Collection} collection
 * @param {Listen} listen
 * @returns {{ elements: HTMLElement[], sync: () => void }} sync は再生中の印と、音が出ない知らせを今に合わせる（作り直さないので、押したボタンからフォーカスが外れない）
 */
export function songPage(collection, listen) {
  const entries = songEntries();
  const { got, total } = collected(entries, collection.songs);
  const list = box("dex-songs", undefined, "ul");
  const silent = box("dex-silent", T.silent);
  silent.setAttribute("role", "status");
  Object.assign(silent.style, { color: THEME.accent });
  /** @type {((now: string | null) => void)[]} */
  const marks = [];
  const sync = () => { silent.hidden = !listen.silent(); for (const mark of marks) mark(listen.playing()); };
  for (const s of entries) {
    const known = collection.songs.includes(s.id);
    const row = box("dex-song", undefined, "li");
    row.dataset.got = String(known);
    const text = box("dex-song-text");
    const state = box("dex-song-now", T.playing);
    text.append(box("dex-song-title", known ? s.title : T.unknown), box("dex-note", sceneText(s, collection)));
    row.append(box("dex-song-no", T.number(s.no)), text);
    if (known) {
      const button = createButton(T.play, () => { if (listen.playing() === s.id) listen.stop(); else listen.play(s.id); sync(); }, { sound: "cursor" });
      text.append(state);
      row.append(button);
      marks.push((now) => {
        const on = now === s.id;
        row.dataset.playing = String(on);
        state.hidden = !on;
        button.textContent = on ? T.stop : T.play;
        button.setAttribute("aria-label", T.button(s.title, on));
        setCurrent(button, on);
      });
    }
    list.append(row);
  }
  sync();
  return { elements: [box("dex-progress", T.progress(got, total)), silent, list], sync };
}
