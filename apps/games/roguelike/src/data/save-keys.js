// ブラウザに保存するキーの名前（正本）。ほかのファイルに直書きしない。形の版（version）は各データ側に置く。

export const SAVE_KEYS = Object.freeze({
  save: "dungeon-parade.save",
  highscores: "dungeon-parade.highscores",
  runTime: "dungeon-parade.run-time",
  dex: "dungeon-parade.dex",
  achievements: "dungeon-parade.achievements",
  expeditions: "dungeon-parade.expeditions",
  /** ゲームオーバーの記録（GD 261 章）。初めからこの名前 */
  defeats: "dungeon-parade.defeats",
  heroName: "dungeon-parade.hero-name",
  heroLook: "dungeon-parade.hero-look",
  guide: "dungeon-parade.guide",
  /** 図鑑のマップと曲（GD 269 章）。初めからこの名前。タイトルを開いただけで書くので、PLAY_KEYS には入れない */
  collection: "dungeon-parade.collection",
  tips: "dungeon-parade.tips",
  /** 音と操作の設定は初めから別の名前で、引っ越しの対象ではない */
  sound: "roguelike.sound",
  controls: "roguelike.controls",
});

/** 冒険を始めたことがある人にだけある保存（開いただけ・設定だけでは作られない。GD 220 章） */
export const PLAY_KEYS = Object.freeze([SAVE_KEYS.save, SAVE_KEYS.highscores, SAVE_KEYS.runTime, SAVE_KEYS.dex, SAVE_KEYS.achievements, SAVE_KEYS.expeditions]);

/** 旧キーからの引っ越し（SAVE1）{ 新キー: 旧キー }。旧キーは消さない */
export const MOVED_KEYS = Object.freeze({
  [SAVE_KEYS.save]: "aistudio.roguelike.save",
  [SAVE_KEYS.highscores]: "aistudio.roguelike.highscores",
  [SAVE_KEYS.runTime]: "aistudio.roguelike.run-time",
  [SAVE_KEYS.dex]: "aistudio.roguelike.dex",
  [SAVE_KEYS.achievements]: "aistudio.roguelike.achievements",
  [SAVE_KEYS.expeditions]: "aistudio.roguelike.expeditions",
  [SAVE_KEYS.heroName]: "aistudio.roguelike.hero-name",
  [SAVE_KEYS.heroLook]: "aistudio.roguelike.hero-look",
  [SAVE_KEYS.guide]: "aistudio.roguelike.guide",
  [SAVE_KEYS.tips]: "aistudio.roguelike.tips",
});

/** 引っ越し済みの印 */
export const MOVED_MARK = "dungeon-parade.moved";
