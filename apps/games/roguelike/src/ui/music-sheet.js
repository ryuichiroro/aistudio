// 開発用ページの曲の試聴（GD 23 章）: 景色ごとの通常曲とボス曲を押して流し、切り替えはフェードで重ねる。描画と再生のみ。
import { createSound } from "@kit/sound";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS } from "../data/music/index.js";
import { BOSSES } from "../data/bosses.js";
import { MIDBOSS_MUSIC } from "../data/midbosses.js";
import { NUSHI_SONG } from "../data/nushi.js";
import { speciesById } from "../data/monsters.js";
import { MUSIC_FADE_MS, MUSIC_SHEET } from "../data/sound.js";
import { THEMES } from "../data/themes/index.js";
import { THEME } from "../data/view.js";

/**
 * 試聴のボタンの並び（見出しつき）。最初に押したときに音を鳴らせるようにする。
 * @returns {HTMLElement}
 */
export function createMusicSheet() {
  const sound = createSound();
  const el = document.createElement("section");
  const h = document.createElement("h2");
  h.style.fontSize = "1em";
  h.textContent = MUSIC_SHEET.title;
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", flexWrap: "wrap", gap: "8px" });
  /** @param {string} label @param {() => void} onClick */
  const button = (label, onClick) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    Object.assign(b.style, { font: "inherit", color: THEME.text, background: THEME.panel, border: `1px solid ${THEME.border}`, borderRadius: `${THEME.buttonRadius}px`, padding: "4px 10px", cursor: "pointer" });
    b.addEventListener("click", () => {
      sound.unlock();
      onClick();
      for (const o of row.children) if (o instanceof HTMLElement) o.style.borderColor = o === b ? THEME.accent : THEME.border; // 流している曲に印
    });
    return b;
  };
  row.append(
    ...THEMES.flatMap((t) => [t.song, ...(t.songs ?? [])].map((id) => button(MUSIC_SHEET.normal(t.name, id), () => sound.playMusic(NORMAL_SONGS[id], { fadeMs: MUSIC_FADE_MS })))),
    ...BOSSES.map((b) => button(MUSIC_SHEET.boss(speciesById(b.species).name, b.song), () => sound.playMusic(BOSS_SONGS[b.song], { fadeMs: MUSIC_FADE_MS }))),
    button(MUSIC_SHEET.midboss, () => sound.playMusic(BOSS_SONGS[MIDBOSS_MUSIC.song], { fadeMs: MUSIC_FADE_MS })),
    button(MUSIC_SHEET.nushi, () => sound.playMusic(BOSS_SONGS[NUSHI_SONG], { fadeMs: MUSIC_FADE_MS })),
    button(MUSIC_SHEET.darkMeal, () => sound.playMusic(EVENT_SONGS.darkMeal, { fadeMs: MUSIC_FADE_MS })),
    button(MUSIC_SHEET.stop, () => sound.stopMusic({ fadeMs: MUSIC_FADE_MS })),
  );
  el.append(h, row);
  return el;
}
