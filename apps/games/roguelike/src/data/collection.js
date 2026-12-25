// 図鑑のマップと BGM（GD 269 章）: 保存の設定、紹介文、画面の文言。一覧そのものは景色と曲の定義から core/collection.js が作る。
import { SAVE_KEYS } from "./save-keys.js";

/** 保存先のキーとデータの形の版（モンスターの図鑑とは別。冒険をまたいで残る） */
export const COLLECTION_STORE = Object.freeze({ key: SAVE_KEYS.collection, version: 1 });

/** 5 階の景色が古城の回廊だけだったころ（STAGE2 の前）の終わり。これより前の 5 階の記録は、古城の回廊に入ったと分かる */
export const CASTLE_ONLY = Object.freeze({ theme: "oldCastle", until: Date.parse("2026-12-25T22:11:00+09:00") });

/** 景色の id → 紹介文。景色を足したら 1 つ書く @type {Readonly<Record<string, string>>} */
export const MAP_DESC = Object.freeze({
  mossCave: "どこもかしこも、ふかふかの苔におおわれた洞。しめった空気に、草の匂いがまじる。",
  sunkenRuins: "水に沈みかけた古い遺跡。崩れた柱のあいだに、だれかの暮らしの跡が残っている。",
  crystalMine: "壁いちめんに水晶がのぞく、掘りかけの坑道。灯りを近づけると、奥までいっせいに光る。",
  frozenHollow: "息まで凍りそうな氷の穴。ときどき、氷の柱の奥から風の歌が聞こえてくる。",
  emberRift: "足もとで溶岩が赤く光る、大地の裂け目。長く立ち止まると、靴の底が熱い。",
  rootHollow: "太い根が天井から床まで張りめぐらされた洞。大きな切り株は、森だったころの名残り。",
  mushroomGrotto: "茸のかさが、ほのかな灯りになっている窟。胞子の舞う道は、夜の祭りのように明るい。",
  sandTemple: "砂に半分うもれた神殿。床の砂紋は、だれも歩いていないのに毎日かたちを変える。",
  boneVale: "大きな獣の骨が静かに横たわる谷。肋骨の下をくぐると、風が低く鳴る。",
  gemVault: "金貨と宝石がこぼれ落ちる、王家の宝石庫。持ち主がいなくなっても、輝きだけは変わらない。",
  palmShore: "地下なのに波の音がする、ふしぎな浜辺。ヤシの木かげには、きれいな貝がらが落ちている。",
  oldCastle: "燭台の火がゆれる、古い城の長い回廊。いちばん奥で、王が挑む者を待っている。",
  starShrine: "星の動きを読むために建てられた神殿。天球儀は、今もゆっくりと回りつづけている。",
  gearKeep: "大歯車と蒸気の炉で動く、機械じかけの城。どこかで、休まず時を刻む音がする。",
});

/** 階の並びを短く書く（続いていれば「1〜3階」、とびとびなら「1・3階」） @param {readonly number[]} floors @returns {string} */
export function floorsText(floors) {
  const [first, last] = [floors[0], floors[floors.length - 1]];
  const run = floors.length > 1 && last - first === floors.length - 1;
  return run ? `${first}〜${last}階` : `${floors.join("・")}階`;
}

/** @typedef {"title" | "floor" | "midboss" | "nushi" | "duel" | "lordDuel" | "boss" | "event"} SceneKind */

/** 曲の流れる場面。full は集めたあと（name は景色か大ボスの名前）、hint は集める前（名前を出さない） @type {Readonly<Record<SceneKind, Readonly<{ full: (name: string, floors: readonly number[]) => string, hint: (floors: readonly number[]) => string }>>>} */
export const SCENE_TEXT = Object.freeze({
  title: { full: () => "タイトル画面", hint: () => "タイトル画面" },
  floor: { full: (name, floors) => `${name}（${floorsText(floors)}）`, hint: (floors) => `${floorsText(floors)}のどこか` },
  midboss: { full: () => "中ボスとの戦い", hint: () => "中ボス戦" },
  nushi: { full: () => "ぬしが同じ階にいる間", hint: () => "ぬしのいる階" },
  duel: { full: () => "ぬしとの対決", hint: () => "ぬしとの対決" },
  lordDuel: { full: () => "ぬし専用モンスターとの対決", hint: () => "ぬしとの対決" },
  boss: { full: (name) => `大ボス「${name}」との戦い`, hint: () => "大ボス戦" },
  event: { full: (name) => name, hint: () => "冒険中のできごと" },
});

/** 出来事の曲の id → 流れる場面。EVENT_SONGS に足したら 1 つ書く @type {Readonly<Record<string, string>>} */
export const EVENT_SCENES = Object.freeze({ darkMeal: "仲間を食べたあと" });

export const COLLECTION_TEXT = Object.freeze({
  unknown: "？？？",
  /** @param {number} got @param {number} total */
  progress: (got, total) => `集めた ${got} / ${total}（${total > 0 ? Math.floor((got / total) * 100) : 0}%）`,
  /** @param {readonly number[]} floors */
  floors: (floors) => `出る階: ${floorsText(floors)}`,
  /** @param {string} name */
  sample: (name) => `${name}の見本`,
  /** @param {number} no */
  number: (no) => `No.${String(no).padStart(2, "0")}`,
  play: "再生",
  stop: "停止",
  playing: "再生中",
  /** 読み上げの名前 @param {string} title @param {boolean} on */
  button: (title, on) => `${title}を${on ? "停止" : "再生"}`,
  silent: "BGM の音量が 0 か消音なので、再生しても聞こえません（「設定」で変えられます）。",
});
