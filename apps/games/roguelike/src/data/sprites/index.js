// 絵のまとめ。ui と開発用ページはここから読む。種族・アイテムを増やすときは絵のファイルを足して MONSTER_SPRITES / ITEM_SPRITES に 1 件足す。
import { TILE } from "../dungeon.js";
import { SHRINE, SHRINE_PALETTE } from "./shrine.js";
export { CLOCK_ICON } from "./clock-icon.js";
export { EFFECT_ICONS } from "./effect-icons.js";
import { TILE_PALETTE, TILE_SEEN_PALETTE, FLOOR, WALL, STAIRS } from "./tiles.js";
import { PLAYER_SPRITE } from "./player.js";
import { WORN_GEAR as WORN } from "./gear-worn.js";
import { MOKORI_SPRITE } from "./mokori.js";
import { WAKAREMOCHI_SPRITE } from "./wakaremochi.js";
import { ITOMAKIGUMO_SPRITE } from "./itomakigumo.js";
import { TSUZURABAKE_SPRITE } from "./tsuzurabake.js";
import { UTSUSHIMI_SPRITE } from "./utsushimi.js";
import { MARUNOMIGAME_SPRITE } from "./marunomigame.js";
import { HANAMORI_SPRITE } from "./hanamori.js";
import { ASHIMOGURI_SPRITE } from "./ashimoguri.js";
import { FUTATSUKAGE_SPRITE } from "./futatsukage.js";
import { TAMEZUCHI_SPRITE } from "./tamezuchi.js";
import { AYATSURIKO_SPRITE } from "./ayatsuriko.js";
import { YOBIGANE_SPRITE } from "./yobigane.js";
import { YURAGI_SPRITE } from "./yuragi.js";
import { TSUNOUSA_SPRITE } from "./tsunousa.js";
import { KARATOGE_SPRITE } from "./karatoge.js";
import { HIBACHI_SPRITE } from "./hibachi.js";
import { OOGURO_SPRITE } from "./ooguro.js";
import { OOGURO2_SPRITE } from "./ooguro2.js";
import { NAGIHARA_SPRITE } from "./nagihara.js";
import { NAGIHARA2_SPRITE } from "./nagihara2.js";
import { MAYUNONUSHI_SPRITE } from "./mayunonushi.js";
import { MAYUNONUSHI2_SPRITE } from "./mayunonushi2.js";
import { MAYUQUEEN_SPRITE } from "./mayuqueen.js";
import { SUMIKUI_SPRITE } from "./sumikui.js";
import { SUMIKUI2_SPRITE } from "./sumikui2.js";
import { TSUCHIKURE_SPRITE } from "./tsuchikure.js";
import { CHEST, CHEST_PALETTE, CHEST_SEEN_PALETTE } from "./chest.js";
import { GRAVE, GRAVE_PALETTE, GRAVE_SEEN_PALETTE } from "./grave.js";
import { SEAL, SEAL_PALETTE, SEAL_SEEN_PALETTE } from "./seal.js";
import { KAZEKIRI_SPRITE } from "./kazekiri.js";
import { NEMURITAKE_SPRITE } from "./nemuritake.js";
import { POTARI_SPRITE } from "./potari.js";
import { KAIMOGURI_SPRITE } from "./kaimoguri.js";
import { KIRABANE_SPRITE } from "./kirabane.js";
import { YAKEIWA_SPRITE } from "./yakeiwa.js";
import { HITODAMARI_SPRITE } from "./hitodamari.js";
import { HYOUGAERU_SPRITE } from "./hyougaeru.js";
import { SHIMONOKE_SPRITE } from "./shimonoke.js";
import { KARAYOROI_SPRITE } from "./karayoroi.js";
import { YORUBASA_SPRITE } from "./yorubasa.js";
import { TSUTAMAKI_SPRITE } from "./tsutamaki.js";
import { TOGEMI_SPRITE } from "./togemi.js";
import { KAGEBOUSHI_SPRITE } from "./kageboushi.js";
import { YUKIFUKURO_SPRITE } from "./yukifukuro.js";
import { NEHORI_SPRITE } from "./nehori.js";
import { NEISHI_SPRITE } from "./neishi.js";
import { SHIDAGAKURE_SPRITE } from "./shidagakure.js";
import { TSUYUKURAGE_SPRITE } from "./tsuyukurage.js";
import { SUNAMORI_SPRITE } from "./sunamori.js";
import { KAREHANE_SPRITE } from "./karehane.js";
import { KOKEHIYO_SPRITE } from "./kokehiyo.js";
import { TOMOSHIMUSHI_SPRITE } from "./tomoshimushi.js";
import { DOROME_SPRITE } from "./dorome.js";
import { HARISUI_SPRITE } from "./harisui.js";
import { SUNABASAMI_SPRITE } from "./sunabasami.js";
import { HOMURAO_SPRITE } from "./homurao.js";
import { UZUHEBI_SPRITE } from "./uzuhebi.js";
import { HONEKATARI_SPRITE } from "./honekatari.js";
import { KUCHIBANA_SPRITE } from "./kuchibana.js";
import { ROUZUKA_SPRITE } from "./rouzuka.js";
import { NEJIMARU_SPRITE } from "./nejimaru.js";
import { HORIKARAKURI_SPRITE } from "./horikarakuri.js";
import { NAOSHIGANI_SPRITE } from "./naoshigani.js";
import { MIHARIME_SPRITE } from "./miharime.js";
import { TETSUMORI_SPRITE } from "./tetsumori.js";
import { HERB_SPRITE, HIGHHERB_SPRITE, HONEYCAKE_SPRITE, DOZEBALL_SPRITE, BREAD_SPRITE, FLUTE_SPRITE, CHART_SPRITE } from "./items.js";
import { MORE_MONSTER_SPRITES } from "./more-monsters.js";
import { ENCHANTER_SPRITES, TALENTED_SPRITES } from "./more-monsters3.js";
import { NEWCOMER_SPRITES } from "./newcomers.js";
import { NEWCOMER2_SPRITES } from "./newcomers2.js";
import { SUPPORT_SPRITES } from "./supporters.js";
import { LORD_SPRITES } from "./lords.js";
import { LORD_GEAR_SPRITES, LORD_GEAR_WORN } from "./lord-gear.js";
import { MORE_MONSTER_SPRITES2 } from "./more-monsters2.js";
import { MORE_GEAR_SPRITES, MORE_GEAR_WORN } from "./gear4.js";
import { TRADE_GEAR_SPRITES, TRADE_GEAR_WORN } from "./gear5.js";
import { NUSHI_GEAR_SPRITES, NUSHI_GEAR_WORN } from "./nushi-gear.js";
import { WAYPOINT, WAYPOINT_LIT_PALETTE, WAYPOINT_DARK_PALETTE, WAYPOINT_SEEN_PALETTE } from "./waypoint.js";
import * as G from "./gear.js";
import * as G2 from "./gear2.js";
import * as G3 from "./gear3.js";
import { BOSS_TILE_PALETTE, BOSS_TILE_SEEN_PALETTE, BOSS_FLOOR, BOSS_WALL, BOSS_PILLAR, BOSS_CANDLE, BOSS_CIRCLE } from "./boss-room.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {Readonly<{ palette: Palette, frames: readonly Pixmap[] }>} CharacterSprite */
/** @typedef {Readonly<{ palette: Palette, shinyPalette: Palette, frames: readonly Pixmap[], attack?: Pixmap, down?: Pixmap }>} MonsterSprite attack・down は大ボスの攻撃・やられのコマ（GD 25 章） */
/** @typedef {Readonly<{ palette: Palette, rows: Pixmap }>} ItemSprite */
/** @typedef {"idle" | "walk" | "attack"} HeroPose */
/** @typedef {Readonly<Record<string, import("@kit/pixel").Anchor>>} HeroAnchors 取り付け位置の名前（hand / body）→ 位置 */
/** @typedef {"down" | "up" | "side" | "downSide" | "upSide"} HeroView 描く向き（横・斜めは右向き） */
/** @typedef {Readonly<{ poses: Readonly<Record<HeroPose, readonly Pixmap[]>>, anchors: Readonly<Record<HeroPose, readonly HeroAnchors[]>> }>} HeroViewArt anchors はコマと同じ並び */
/** @typedef {Readonly<{ palette: Palette, views: Readonly<Record<HeroView, HeroViewArt>> }>} HeroSprite */
/** @typedef {Readonly<{ anchor: string, art: import("@kit/pixel").Attachment }>} WornArt */

/** 1 マスのドット数（縦横） */
export const SPRITE_SIZE = 16;

/** 待機アニメの 1 コマの長さ（ミリ秒） */
export const IDLE_FRAME_MS = 500;

/** タイルのパレット（見えている / 見たことがあるだけ） */
export const TILE_PALETTES = Object.freeze({ lit: TILE_PALETTE, seen: TILE_SEEN_PALETTE });

/** タイルの絵（名前 → 模様違いの並び）。開発用ページはこれを全部並べる @type {Readonly<Record<string, readonly Pixmap[]>>} */
export const TILE_ART = Object.freeze({ floor: FLOOR, wall: WALL, stairs: Object.freeze([STAIRS]) });

/** マスの種類 → 模様違いの並び（block は床の上に景色の通れない飾りを重ねる。景色の絵は data/themes） @type {Readonly<Record<number, readonly Pixmap[]>>} */
export const TILE_SPRITES = Object.freeze({ [TILE.wall]: WALL, [TILE.floor]: FLOOR, [TILE.stairs]: Object.freeze([STAIRS]), [TILE.block]: FLOOR });

/**
 * ボス部屋の絵（GD 13.2）。floor・wall は模様違い、pillar は角の壁の代わり、candle は上の壁に重ねる炎のコマ（candleFrameMs ごと）、circle は中央の床に重ねる。
 * candleEvery マスおきに燭台を置く
 */
export const BOSS_TILES = Object.freeze({
  palettes: Object.freeze({ lit: BOSS_TILE_PALETTE, seen: BOSS_TILE_SEEN_PALETTE }),
  floor: BOSS_FLOOR, wall: BOSS_WALL, pillar: BOSS_PILLAR, candle: BOSS_CANDLE, circle: BOSS_CIRCLE,
  candleFrameMs: 160, candleEvery: 3,
});

/** 仲間の墓（GD 43 章） */
export const GRAVE_SPRITE = Object.freeze({ rows: GRAVE, palettes: Object.freeze({ lit: GRAVE_PALETTE, seen: GRAVE_SEEN_PALETTE }) });

/** 宝箱（GD 108 章） */
/** 授けの石（GD 158 章） */
export const SHRINE_SPRITE = Object.freeze({ rows: SHRINE, palettes: Object.freeze({ lit: SHRINE_PALETTE }) });

export const CHEST_SPRITE = Object.freeze({ rows: CHEST, palettes: Object.freeze({ lit: CHEST_PALETTE, seen: CHEST_SEEN_PALETTE }) });

/** 道しるべ（GD 53 章。灯した・まだ・見たことがあるだけ） */
export const WAYPOINT_SPRITE = Object.freeze({ rows: WAYPOINT, palettes: Object.freeze({ lit: WAYPOINT_LIT_PALETTE, dark: WAYPOINT_DARK_PALETTE, seen: WAYPOINT_SEEN_PALETTE }) });

/** 封印された階段に重ねる絵（中ボスがいる間） */
export const SEAL_SPRITE = Object.freeze({ rows: SEAL, palettes: Object.freeze({ lit: SEAL_PALETTE, seen: SEAL_SEEN_PALETTE }) });

/** 主人公（5 つの向き × 待機 2・歩き 2・攻撃 1 コマ） @type {HeroSprite} */
export const PLAYER = PLAYER_SPRITE;

/** 8 方向 → 描く向きと左右反転（GD 20 章） @type {Readonly<Record<import("@kit/grid").Dir, Readonly<{ view: HeroView, flip: boolean }>>>} */
export const HERO_FACING = Object.freeze({
  s: Object.freeze({ view: "down", flip: false }),
  n: Object.freeze({ view: "up", flip: false }),
  e: Object.freeze({ view: "side", flip: false }),
  w: Object.freeze({ view: "side", flip: true }),
  se: Object.freeze({ view: "downSide", flip: false }),
  sw: Object.freeze({ view: "downSide", flip: true }),
  ne: Object.freeze({ view: "upSide", flip: false }),
  nw: Object.freeze({ view: "upSide", flip: true }),
});

/** 冒険を始めたときの向き @type {import("@kit/grid").Dir} */
export const HERO_START_FACING = "s";

/** 歩きのコマの長さと、動いてから歩きのコマを見せる時間（ミリ秒） */
export const HERO_TIMING = Object.freeze({ walkFrameMs: 140, walkHoldMs: 280 });

/** 装備 id → 主人公に重ねる絵（GD 18 章） @type {Readonly<Record<string, WornArt>>} */
export const WORN_GEAR = Object.freeze({ ...WORN, ...MORE_GEAR_WORN, ...TRADE_GEAR_WORN, ...NUSHI_GEAR_WORN, ...LORD_GEAR_WORN });

/** 種族 id → 絵 @type {Readonly<Record<string, MonsterSprite>>} */
export const MONSTER_SPRITES = Object.freeze({
  ...MORE_MONSTER_SPRITES,
  ...MORE_MONSTER_SPRITES2,
  ...ENCHANTER_SPRITES,
  ...TALENTED_SPRITES,
  ...NEWCOMER_SPRITES,
  ...NEWCOMER2_SPRITES,
  ...SUPPORT_SPRITES,
  ...LORD_SPRITES,
  mokori: MOKORI_SPRITE,
  wakaremochi: WAKAREMOCHI_SPRITE,
  itomakigumo: ITOMAKIGUMO_SPRITE,
  tsuzurabake: TSUZURABAKE_SPRITE,
  utsushimi: UTSUSHIMI_SPRITE,
  marunomigame: MARUNOMIGAME_SPRITE,
  hanamori: HANAMORI_SPRITE,
  ashimoguri: ASHIMOGURI_SPRITE,
  futatsukage: FUTATSUKAGE_SPRITE,
  tamezuchi: TAMEZUCHI_SPRITE,
  ayatsuriko: AYATSURIKO_SPRITE,
  yobigane: YOBIGANE_SPRITE,
  yuragi: YURAGI_SPRITE,
  tsunousa: TSUNOUSA_SPRITE,
  karatoge: KARATOGE_SPRITE,
  hibachi: HIBACHI_SPRITE,
  tsuchikure: TSUCHIKURE_SPRITE,
  kazekiri: KAZEKIRI_SPRITE,
  nemuritake: NEMURITAKE_SPRITE,
  potari: POTARI_SPRITE,
  kaimoguri: KAIMOGURI_SPRITE,
  kirabane: KIRABANE_SPRITE,
  yakeiwa: YAKEIWA_SPRITE,
  hitodamari: HITODAMARI_SPRITE,
  hyougaeru: HYOUGAERU_SPRITE,
  shimonoke: SHIMONOKE_SPRITE,
  karayoroi: KARAYOROI_SPRITE,
  yorubasa: YORUBASA_SPRITE,
  tsutamaki: TSUTAMAKI_SPRITE,
  togemi: TOGEMI_SPRITE,
  kageboushi: KAGEBOUSHI_SPRITE,
  yukifukuro: YUKIFUKURO_SPRITE,
  nehori: NEHORI_SPRITE,
  neishi: NEISHI_SPRITE,
  shidagakure: SHIDAGAKURE_SPRITE,
  tsuyukurage: TSUYUKURAGE_SPRITE,
  sunamori: SUNAMORI_SPRITE,
  karehane: KAREHANE_SPRITE,
  kokehiyo: KOKEHIYO_SPRITE,
  tomoshimushi: TOMOSHIMUSHI_SPRITE,
  dorome: DOROME_SPRITE,
  harisui: HARISUI_SPRITE,
  sunabasami: SUNABASAMI_SPRITE,
  homurao: HOMURAO_SPRITE,
  uzuhebi: UZUHEBI_SPRITE,
  honekatari: HONEKATARI_SPRITE,
  kuchibana: KUCHIBANA_SPRITE,
  rouzuka: ROUZUKA_SPRITE,
  nejimaru: NEJIMARU_SPRITE,
  horikarakuri: HORIKARAKURI_SPRITE,
  naoshigani: NAOSHIGANI_SPRITE,
  miharime: MIHARIME_SPRITE,
  tetsumori: TETSUMORI_SPRITE,
  ooguro: OOGURO_SPRITE,
  ooguro2: OOGURO2_SPRITE,
  nagihara: NAGIHARA_SPRITE,
  nagihara2: NAGIHARA2_SPRITE,
  mayunonushi: MAYUNONUSHI_SPRITE,
  mayunonushi2: MAYUNONUSHI2_SPRITE,
  mayuqueen: MAYUQUEEN_SPRITE,
  sumikui: SUMIKUI_SPRITE,
  sumikui2: SUMIKUI2_SPRITE,
});

/** アイテム id → 絵 @type {Readonly<Record<string, ItemSprite>>} */
export const ITEM_SPRITES = Object.freeze({
  herb: HERB_SPRITE,
  highherb: HIGHHERB_SPRITE,
  honeycake: HONEYCAKE_SPRITE,
  dozeball: DOZEBALL_SPRITE,
  bread: BREAD_SPRITE,
  flute: FLUTE_SPRITE,
  chart: CHART_SPRITE,
  fruit: G.FRUIT_SPRITE,
  tonic: G.TONIC_SPRITE,
  porridge: G.PORRIDGE_SPRITE,
  pebble: G.PEBBLE_SPRITE,
  thunder: G.THUNDER_SPRITE,
  dust: G.DUST_SPRITE,
  incense: G.INCENSE_SPRITE,
  leap: G.LEAP_SPRITE,
  club: G.CLUB_SPRITE,
  dagger: G.DAGGER_SPRITE,
  greatsword: G.GREATSWORD_SPRITE,
  vest: G.VEST_SPRITE,
  scale: G.SCALE_SPRITE,
  ironmail: G.IRONMAIL_SPRITE,
  sash: G.SASH_SPRITE,
  bangle: G.BANGLE_SPRITE,
  pendant: G.PENDANT_SPRITE,
  clearleaf: G2.CLEARLEAF_SPRITE,
  hardincense: G2.HARDINCENSE_SPRITE,
  witherfog: G2.WITHERFOG_SPRITE,
  bitterball: G2.BITTERBALL_SPRITE,
  piercer: G2.PIERCER_SPRITE,
  clearbell: G2.CLEARBELL_SPRITE,
  burstball: G2.BURSTBALL_SPRITE,
  banishcard: G2.BANISHCARD_SPRITE,
  oldnotes: G2.OLDNOTES_SPRITE,
  growdrop: G2.GROWDROP_SPRITE,
  snare: G3.SNARE_SPRITE,
  charmdango: G3.CHARMDANGO_SPRITE,
  homebell: G3.HOMEBELL_SPRITE,
  lifelamp: G3.LIFELAMP_SPRITE,
  hatchet: G3.HATCHET_SPRITE,
  kingblade: G3.KINGBLADE_SPRITE,
  swiftsocks: G3.SWIFTSOCKS_SPRITE,
  hourring: G3.HOURRING_SPRITE,
  cloverclasp: G3.CLOVERCLASP_SPRITE,
  starshard: G3.STARSHARD_SPRITE,
  fangknife: G2.FANGKNIFE_SPRITE,
  venomsickle: G2.VENOMSICKLE_SPRITE,
  thunderspear: G2.THUNDERSPEAR_SPRITE,
  starsplitter: G2.STARSPLITTER_SPRITE,
  thorncloak: G2.THORNCLOAK_SPRITE,
  mistrobe: G2.MISTROBE_SPRITE,
  dragonmail: G2.DRAGONMAIL_SPRITE,
  anklet: G2.ANKLET_SPRITE,
  earring: G2.EARRING_SPRITE,
  talisman: G2.TALISMAN_SPRITE,
  nushilure: G2.NUSHILURE_SPRITE,
  ...MORE_GEAR_SPRITES,
  ...TRADE_GEAR_SPRITES,
  ...NUSHI_GEAR_SPRITES,
  ...LORD_GEAR_SPRITES,
});
