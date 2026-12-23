import { SAVE_KEYS } from "./save-keys.js";
import { SWORDSMAN, SWORDSMAN_SHIFT, swordsmanFrame } from "./sprites/hero-swordsman.js";
import { TAMER, TAMER_GRIP, TAMER_SHIFT, tamerFrame } from "./sprites/hero-tamer.js";
import { TRAVELER, TRAVELER_SHIFT, travelerFrame } from "./sprites/hero-traveler.js";

/**
 * 絵のある主人公の一覧。1 人足すときは、絵のファイルを作ってここに 1 件書く。選べるようにするのは HERO_CHOICES。
 * sprite は正面絵、shift は枠の中央へ寄せる量（右へのドット数）、frame は 1 コマの絵を作る関数。
 * foldRow は、正面の待機で体が 1 ドット沈むときに隠れる行（足元との境目）。
 * weapon は正面絵で武器を持つ位置と、武器を持つときに消す手持ち品（firstRow 行目から、cutFrom の列より右）。grip は武器の下に重ねる握った手（なければ元絵の手のまま）。
 */
export const HERO_ARTS = /** @type {const} */ ([
  {
    id: "A", name: "銀髪の剣士", detail: "束ねた銀髪と紺の立ち襟", sprite: SWORDSMAN, shift: SWORDSMAN_SHIFT, foldRow: 24, frame: swordsmanFrame,
    weapon: { hand: { x: 22, y: 22, pose: "down" }, firstRow: 0, cutFrom: [] },
  },
  {
    id: "B", name: "若葉の旅人", detail: "高く結んだ髪と葉のリボン", sprite: TRAVELER, shift: TRAVELER_SHIFT, foldRow: 25, frame: travelerFrame,
    weapon: { hand: { x: 22, y: 22, pose: "down" }, firstRow: 0, cutFrom: [] },
  },
  {
    id: "C", name: "緋色の魔物使い", detail: "梟の頭巾と羽の重なる緋色の外套", sprite: TAMER, shift: TAMER_SHIFT, foldRow: 25, frame: tamerFrame,
    weapon: { hand: { x: 22, y: 22, pose: "down" }, firstRow: 0, cutFrom: [], grip: TAMER_GRIP },
  },
]);
/** @typedef {typeof HERO_ARTS[number]["id"]} HeroId 絵のある主人公 */

/** 遊ぶ人が選べる主人公。選択画面・タイトルの行列・保存できる見た目は、この一覧だけを見る */
export const HERO_CHOICES = /** @type {const} */ ([HERO_ARTS[0], HERO_ARTS[1]]);
/** @typedef {typeof HERO_CHOICES[number]["id"]} HeroLook 選べる主人公 */

/** 主人公の絵の情報 @param {HeroId} id */
export const heroArt = (id) => HERO_ARTS.find((art) => art.id === id) ?? HERO_ARTS[0];

export const HERO_LOOK = Object.freeze({
  key: SAVE_KEYS.heroLook, version: 1, scale: 3, label: "見た目", default: HERO_CHOICES[0].id,
  boardOutline: "#0c1230",
  note: "見た目による能力の違いはありません",
});
