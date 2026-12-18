// 曲の試聴だけの開発用ページ（sprites.html?music。GD 168 章）。絵の一覧は重く、同じページに置くとブラウザが固まって曲も鳴らないので分けた。
import { MUSIC_SHEET } from "../data/sound.js";
import { THEME } from "../data/view.js";
import { createMusicSheet } from "./music-sheet.js";

document.title = MUSIC_SHEET.title;
Object.assign(document.body.style, { margin: "0", padding: "16px", background: THEME.background, color: THEME.text, fontFamily: THEME.font });
document.querySelector("#app")?.replaceChildren(createMusicSheet());
