// 曲の番号と名前の正本。試聴ページ（music-catalog.js）と図鑑（core/collection.js）が読む。

/**
 * 曲の番号と名前。番号はここだけに書く。新しい曲は最後の番号の次にし、一度付けた番号は変えず、使い回さない（docs/MUSIC.md）。
 * 名前は曲データのコメントにある曲名。進化曲には元の曲名を使う。
 * @type {Readonly<Record<string, Readonly<{ no: number, title: string }>>>}
 */
export const SONG_NAMES = Object.freeze({
  titleTheme: { no: 1, title: "タイトルBGM" },
  corridor: { no: 2, title: "石の回廊" },
  spring: { no: 3, title: "地下の泉" },
  draft: { no: 4, title: "風の抜け道" },
  ruins: { no: 5, title: "眠る遺跡" },
  crystal: { no: 6, title: "水晶のきらめき" },
  ember: { no: 7, title: "灼ける裂け目" },
  grove: { no: 8, title: "木漏れ日の小径" },
  tide: { no: 9, title: "満ち引きの間" },
  glimmer: { no: 10, title: "きらめく鉱脈" },
  rootbeat: { no: 11, title: "根の鼓動" },
  lantern: { no: 12, title: "茸のともしび" },
  mirage: { no: 13, title: "砂の蜃気楼" },
  marrow: { no: 14, title: "骨鳴り" },
  frost: { no: 15, title: "霜の子守歌" },
  jewelbox: { no: 16, title: "宝石箱の階段" },
  goldvein: { no: 17, title: "黄金の鉱脈" },
  palmshade: { no: 18, title: "ヤシの木かげ" },
  coralwave: { no: 19, title: "珊瑚のさざ波" },
  starwheel: { no: 20, title: "天球の巡り" },
  ironclock: { no: 21, title: "鋼の歯車" },
  ironLord: { no: 22, title: "鉄の主" },
  deepPulse: { no: 23, title: "最下層の鼓動" },
  galeSong: { no: 24, title: "吹きすさぶ羽" },
  wingSong: { no: 25, title: "羽ばたく主" },
  sootDance: { no: 26, title: "煤の舞" },
  abyssTide: { no: 27, title: "満ちる潮" },
  nushiAlarm: { no: 28, title: "大物の影" },
  nushiDuel: { no: 29, title: "牙の間合い" },
  gatekeeper: { no: 30, title: "門番の足音" },
  nushiDuelRise: { no: 31, title: "牙の間合い（ぬし専用）" },
  ironLordRise: { no: 32, title: "鉄の主（進化）" },
  galeSongRise: { no: 33, title: "吹きすさぶ羽（進化）" },
  wingSongRise: { no: 34, title: "羽ばたく主（進化）" },
  sootDanceRise: { no: 35, title: "煤の舞（進化）" },
  abyssTideRise: { no: 36, title: "満ちる潮（進化）" },
  darkMeal: { no: 37, title: "口の中の闇" },
  finalBattle: { no: 38, title: "ラスボス戦アレンジ" },
});
