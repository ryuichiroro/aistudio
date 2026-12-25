// 表示の色・大きさ・日本語の文言。ui はここから読む（絵は data/sprites）。色は @kit/styles のトークンだけを使う。
import { SAVE_KEYS } from "./save-keys.js";
import { COLOR, RADIUS } from "@kit/styles";
import { FONT_FAMILY } from "./design.js";
/** 見たことがないマスの色 */
export const UNKNOWN_COLOR = COLOR.void;
/**
 * 盤面の表示: 短い辺に少なくとも minCells マス見える最大の整数倍で描く（デバイスピクセル単位なのでぼけない）。
 * 冒険中の画面を拡大しているときは scaledMinCells マスまで減らして、盤面も大きくする。
 * 1 マスは CSS で maxCellPx を超えない。盤面はプレイヤー中心にスクロールし、マップが小さければ中央に置く
 */
export const BOARD_VIEW = Object.freeze({ minCells: 11, scaledMinCells: 9, maxCellPx: 64 });
/** 冒険中の画面の表示倍率（ui/ui-scale.js）: 最大 max 倍。倍率を掛けた中の広さは minWidth×minHeight（px）を下回らない。step は倍率の刻み */
export const UI_SCALE = Object.freeze({ max: 1.5, minWidth: 960, minHeight: 560, step: 0.05 });
/** ステータス画面の大きさ（GD 203 章）: 幅は自分が heroWidth、仲間が allyWidth（どちらも 2 列）（px）まで。列の最小の幅は、仲間が columnMin、自分は左が heroLeft・右が heroRight（パッシブの表の 1 行が入る幅。GD 235 章）で、入らなければ 1 列に並べる。それでも高さが足りないときは、画面の倍率と掛けて minScale 倍になるまで縮める（1 倍の画面、つまりスマホでは縮めない）。widthRatio は画面の幅に対する窓の幅の最大、frame は 2 列のときの列の間と窓の余白・枠の合計（px）、stackedSprite は 1 列のときの仲間の絵の倍率 */
export const SHEET_FIT = Object.freeze({ heroWidth: 1120, heroLeft: 300, heroRight: 560, allyWidth: 820, columnMin: 340, minScale: 1, widthRatio: 0.94, frame: 46, stackedSprite: 6 });

/**
 * 画面の並べ方: 横幅が高さの wideRatio 倍以上なら盤面の右に情報パネル（幅 sideWidth px、ただし画面幅の sideMaxRatio まで）、
 * それ以外は盤面の下に並べる。縦並びの高さの分け方は data/panel.js の PANEL。
 * 持ち物のマスの最小幅 slotMinWidth（px、列数はここから決まる）、マスの間 slotGap と余白 slotPadding、マスに出す絵の拡大率 iconScale、すき間 gap と文字の大きさ fontSize（px）
 */
export const LAYOUT = Object.freeze({ wideRatio: 1.1, sideWidth: 320, sideMaxRatio: 0.42, slotMinWidth: 128, slotGap: "2px", slotPadding: "0 4px", iconScale: 2, gap: 6, fontSize: 14 });

/** 画面全体の色 */
export const THEME = Object.freeze({
  background: COLOR.background, text: COLOR.text, muted: COLOR.muted, disabled: COLOR.disabled, danger: COLOR.danger, accent: COLOR.accent, success: COLOR.success, overlay: COLOR.overlay,
  rare: COLOR.rare, cold: COLOR.cold,
  /** 名前と大事な数字 */
  strong: COLOR.white,
  panel: COLOR.surface, border: COLOR.border, font: FONT_FAMILY, radius: RADIUS.small, buttonRadius: RADIUS.large,
  portraitBackground: `color-mix(in srgb, ${COLOR.border} 84%, ${COLOR.text})`,
});

/** アイテムのレア度ごとの名前の色と呼び名（コモンは色を付けない。GD 71 章） @type {Readonly<Record<"rare" | "legendary" | "epic", string>>} */
export const RARITY_COLORS = Object.freeze({ rare: COLOR.cold, legendary: COLOR.accent, epic: COLOR.danger });
/** @type {Readonly<Record<"rare" | "legendary" | "epic", string>>} */
export const RARITY_NAMES = Object.freeze({ rare: "レア", legendary: "レジェンダリー", epic: "エピック" });

/** HP がこの割合以下なら危険色 */
export const HP_DANGER_RATIO = 0.3;

/** ログの表示行数 */
export const LOG_LINES = 3;

/** 仲間の装備マーク（GD 18 章）: マスの右端に、装備している枠ごとに上から小さな四角。大きさとすき間はドット、色は枠ごと */
export const GEAR_MARK = Object.freeze({
  size: 2, gap: 1, outline: COLOR.void,
  colors: Object.freeze({ weapon: COLOR.danger, armor: COLOR.accent, accessory: COLOR.text }),
});

/** タッチ操作: 歩けない所を押したとき、近くの歩けるマスを探す距離（マス）、画面幅がこれ未満か指で操作する端末ならパッドとボタンを出す（px）、パッドのボタンの大きさ、画面ボタンの幅、すき間（px）、スワイプ直後のクリックを無視する時間（ミリ秒） */
export const TOUCH = Object.freeze({ reach: 0.5, buttonSize: 48, gap: 4, swipeClickGuardMs: 400, toolbarHeight: 40 });

/** スマホの冒険中の配置（GD 246 章）: text 小さいボタンの文字の最小（画面上の px）、skillHeight スキルのボタンの高さ（増えた分は情報欄から取る）、padButton 低い画面でパッドのボタンを縮める下限、toolMin 下のボタンの内側の幅がこれ未満なら文字の長さで幅を分ける、edge ボタンの左右の線の合計（px）、cellZoom 盤面の 1 マスを PC の決め方の何倍にするか（いちばん近い整数倍のドット絵。GD 251 章） */
export const PHONE = Object.freeze({ text: 12, skillHeight: 52, padButton: 44, toolMin: 62, edge: 2, cellZoom: 1.3 });

/** 見渡す操作（GD 251 章）: 右ボタンで、これだけ動くまで始めない（px） */
export const LOOK = Object.freeze({ threshold: 6 });

/** スキルのボタンの名前: em ふつうの大きさ、chars 1 行に収める文字数（長い名前は語の切れ目で 2 行。切れ目がなければ真ん中）、frame ボタンの左右の縁の合計（px） */
export const SKILL_NAME = Object.freeze({ em: 0.68, chars: 5, frame: 6 });

/** 出たばかりの窓を閉じられるようになるまで（ミリ秒）。連打で読む前に閉じるのを防ぐ（GD 225 章） */
export const OPEN_GUARD_MS = 300;

/** 仲間の申し出で Esc か枠の外を押したときの、枠の光り方（長さはミリ秒、広がりは px）。still は動きを減らす設定のときの枠の色と長さ（GD 231 章） */
export const OFFER_FLASH = Object.freeze({ ms: 360, blur: 14, spread: 3, color: COLOR.white, stillMs: 500, stillColor: COLOR.cold });

/** 自動移動: 1 歩ごとの間隔（ms）。演出が見える長さ */
export const AUTO_WALK = Object.freeze({ stepMs: 150 });

/** 仲間のカード: 絵の倍率と HP バーの高さ（px）、余白・カードの間・行の高さ・名前と数字の文字の大きさ、名前の幅の目安（これより狭くなるなら数字を次の行へ）、効果の札の余白（GD 106 章） */
export const ALLY_CARD = Object.freeze({ spriteScale: 2, barHeight: 3, padding: "2px 4px", gap: "3px", lineHeight: "1.25", fontSize: "0.85em", nameWidth: "5.5em", chipPadding: "0 3px" });

/** 操作の設定の保存と標準（defaults は遊んだ記録のある人の足りない項目、fresh は新しく始める人だけに重ねる。GD 219 章）: 1 階のヒント、8 方向パッドを出すか、アイテムに乗ったとき（ask 確認する / auto 自動で拾う / leave 拾わない）、ぶつかると攻撃するか（GD 35.4・35.5）、敵の HP バーを出すか（GD 92 章）、キーの表示（GD 37.1）、倒した敵を仲間にしないか（GD 258 章） */
export const CONTROL_SETTINGS = Object.freeze({ storeKey: SAVE_KEYS.controls, version: 1, defaults: Object.freeze({ tips: true, showPad: false, foeHp: true, itemStep: /** @type {"ask" | "auto" | "leave"} */ ("ask"), bumpAttack: false, noJoin: false, keyHints: /** @type {import("./panel.js").KeyHints} */ ("never") }),
  fresh: Object.freeze({ itemStep: /** @type {"ask" | "auto" | "leave"} */ ("auto"), bumpAttack: true }) });

/** 主人公の HP バー（GD 58 章）: 高さと幅の範囲（px）、増減が動く時間（ミリ秒） */
export const HERO_BAR = Object.freeze({ height: 12, minWidth: 60, maxWidth: 320, moveMs: 200 });

/** モンスターと持ち物のメニューの最小の幅（px）。画面の右端からはみ出さないように開く位置を寄せる */
export const MENU_WIDTH = 160;

/** 満腹度がこの値以下なら危険色 */
export const SATIETY_DANGER = 20;

/** 持ち物の番号キーの表示（KEY_BINDINGS の slot と同じ並び） */
export const SLOT_LABELS = Object.freeze(["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="]);

/** 個体値の ★: floor(個体値 / divisor) 個（最大 max）の full と、残りの empty（GD 11 章）。カードではどちらも塗りの ★ にして、色で分ける（GD 234 章） */
export const IV_STARS = Object.freeze({ divisor: 3, max: 5, full: "★", empty: "☆" });

/** ボスの名前の大きな表示: 文字の大きさ（盤面の幅に対する割合）、長い文を 1 行に収める幅の割合 lineRatio、出てから消え始めるまでの割合 */
export const BANNER = Object.freeze({ widthRatio: 0.09, lineRatio: 0.96, fadeFrom: 0.7 });

/** 符号を付けた数（例: +3・−4） @param {number} n @returns {string} */
const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`);

/**
 * 補正の印（例: " (+3)"）。0 なら空。
 * @param {number} n
 * @returns {string}
 */
function bonusMark(n) {
  return n === 0 ? "" : ` (${signed(n)})`;
}

/** 割合を % にする（小数は 1 桁まで） @param {number} rate */
const percent = (rate) => `${Math.round(rate * 1000) / 10}%`;

/** 秒数を 12:34 か 1:02:03 の形にする @param {number} s */
const clockText = (s) => [...(s >= 3600 ? [Math.floor(s / 3600)] : []), Math.floor(s / 60) % 60, s % 60].map((n, i) => (i === 0 ? String(n) : String(n).padStart(2, "0"))).join(":");

/** 上の表示の 2 行目: meter 満腹度と EXP のメーターの高さと幅の範囲（px）、満腹度・EXP の色、ダンジョン時間の色（ターン数と見分ける）と区切り線の左右の間隔、時計の拡大率、入りきらないときに試す文字の大きさ（大きい順） */
export const STATUS_DETAIL = Object.freeze({ meter: Object.freeze({ height: 9, minWidth: 34, maxWidth: 130 }), satietyColor: COLOR.hot, expColor: COLOR.accent, timeColor: COLOR.cold, timeGap: "0.5em", clockScale: 1, sizes: Object.freeze(["1em", "0.92em", "0.84em"]) });

/** ステータス画面の装備欄（GD 79 章）: 絵の倍率と幅の最大（px） */
export const GEAR_LIST = Object.freeze({ iconScale: 2, maxWidth: 560, unequipHeight: "calc(44 * var(--px, 1px))" });
/** ステータス画面のパッシブの表（GD 235 章）: 列の幅（名前・短い効果・合計・四角の印・数）、狭い画面の 2 行の列の幅、四角の印の大きさ */
export const PASSIVE_TABLE = Object.freeze({ columns: "7.2em minmax(0, 1fr) max-content 62px 2.2em", narrowColumns: "minmax(0, 1fr) max-content", pip: "10px" });

/** 画面の文言 */
export const TEXT = Object.freeze({
  /** 上の表示の 2 行目 @param {number} floor */
  statusFloor: (floor) => `${floor}F`,
  /** @param {number} turn */
  statusTurn: (turn) => `ターン ${turn}`,
  statusSatiety: "満腹度",
  statusExp: "EXP",
  /** メーターに乗せたときの数字 @param {number} exp @param {number | null} next 次の Lv に要る累計（最大 Lv なら null） */
  statusExpTip: (exp, next) => `EXP ${exp}/${next ?? "—"}`,
  /** ターンの隣のダンジョン時間 @param {number} seconds */
  playTime: (seconds) => clockText(seconds),
  playTimeTip: "ダンジョン時間",
  close: "閉じる",
  settingsTitle: "設定",
  padSetting: "8 方向パッド",
  /** @param {boolean} on */
  padState: (on) => (on ? "表示" : "非表示"),
  /** @param {boolean} on */
  onOff: (on) => (on ? "ON" : "OFF"),
  menuWait: "足踏み",
  menuFoot: "足元",
  /** @param {string} item */
  footTitle: (item) => `足元: ${item}{\n（番号キー / ↑↓ と Enter / Esc で閉じる）}`,
  /** @param {string} item */
  footSwapTitle: (item) => `${item}と交換するものを選ぶ{\n（番号キー / ↑↓ と Enter / Esc で戻る）}`,
  footPickup: "拾う",
  footUse: "使う",
  footWear: "装備する",
  footSwap: "交換する",
  footLeave: "そのまま",
  footBack: "戻る",
  /** @param {string} item */
  footGive: (item) => `${item}を置く`,
  /** @param {string} item */
  footGiveWorn: (item) => `${item}（装備中）を外して置く`,
  /** @param {number} i @param {string} label */
  footOption: (i, label) => `{${i + 1}. }${label}`,
  menuStatus: "ステータス",
  menuApproach: "近づく",
  itemUse: "使う",
  itemEquip: "装備する",
  itemThrow: "投げる",
  /** 項目に乗せる・長押しで出す説明 */
  itemEquipTip: "だれが装備するかを、次の画面で選ぶ",
  itemThrowTip: "投げる向きを、次に選ぶ",
  itemDrop: "置く",
  itemDropOne: "1つ置く",
  /** @param {number} n */
  itemDropAll: (n) => `まとめて置く（${n}個）`,
  /** @param {number} level */
  allyCardLevel: (level) => `Lv ${level}`,
  /** 称号つきの名前（GD 194 章） @param {string} title @param {string} name */
  titledName: (title, name) => `《${title}》${name}`,
  /** @param {number} hp @param {number} maxHp */
  allyCardHp: (hp, maxHp) => `HP ${hp}/${maxHp}`,
  /** @param {number} count @param {number} max */
  inventoryTitle: (count, max) => `持ち物 ${count}/${max}{（I）}`,
  /** @param {number} n 重なっている個数 */
  inventoryCount: (n) => `×${n}`,
  inventoryEmpty: "何も持っていない",
  /** @param {string} key @param {string} name */
  inventoryItem: (key, name) => `{${key} }${name}`,
  /** @param {string} name @param {string} description */
  itemTooltip: (name, description) => `${name}\n${description}`,
  /** @param {number} count @param {number} max */
  alliesTitle: (count, max) => `仲間 ${count}/${max}{（P）}`,
  alliesEmpty: "仲間はいない",
  /** @param {{ name: string, level: number, hp: number, maxHp: number, rank: string }} a */
  allyRow: (a) => `${a.name}  Lv ${a.level}  HP ${a.hp}/${a.maxHp}  ランク ${a.rank}`,
  /** @param {string} name */
  offerTitle: (name) => `${name}が仲間に加わりたそうだ`,
  stairsTitle: "下へ続く階段がある",
  stairsSealedTitle: "階段は封印されている\nこの階の中ボス◆を倒すと封印が解け、降りられる",
  /** @param {number} n @param {boolean} used 加護を使ったか（GD 59 章） */
  mapWarp: (n, used) => `道しるべ ${n} へ飛ぶ{（${n}）}${used ? "" : "　加護あり"}`,
  mapTitle: "全体マップ（地図を押すと拡大）",
  mapTitleZoomed: "全体マップ（動かして見る・押すと戻る）",
  mapOpen: "地図を大きく見る",
  stairsGo: "進む{（Enter）}",
  stairsStay: "とどまる{（Esc）}",
  offerAccept: "加える{（Enter）}",
  offerDecline: "断る", offerReplace: "入れ替える{（Enter）}",
  offerBoost: (/** @type {number} */ hp, /** @type {number} */ power) => `特別な個体: HP ${hp.toFixed(2)} 倍、攻撃と防御 ${power.toFixed(2)} 倍`,
  offerFullNote: "仲間はいっぱいだ。入れ替えると、素材にした子の力を受け継ぐ",
  /** @param {number} level @param {number} exp @param {number | null} toNext 最大 Lv なら null */
  sheetLevel: (level, exp, toNext) => `Lv ${level}　EXP ${exp}（${toNext === null ? "最大レベル" : `次まで ${toNext}`}）`,
  /** @param {number} hp @param {number} max */
  sheetHp: (hp, max) => `HP ${hp}/${max}`,
  /** @param {number} satiety @param {number} max */
  sheetSatiety: (satiety, max) => `満腹度 ${satiety}/${max}`,
  /** @param {Record<"hp" | "atk" | "def" | "spd" | "luk", number>} s 補正込み @param {{ atk: number, def: number, spd: number, luk: number }} bonus 装備の補正 */
  sheetStats: (s, bonus) => `攻撃 ${s.atk}${bonusMark(bonus.atk)}　防御 ${s.def}${bonusMark(bonus.def)}　速さ ${s.spd}${bonusMark(bonus.spd)}　運 ${s.luk}${bonusMark(bonus.luk)}`,
  /** 攻撃の会心率・通常の攻撃の命中率と、敵の攻撃の回避率（運と装備の合計。相手の運の分だけ下がる） @param {number} crit @param {number} hit @param {number} evade */
  sheetLuck: (crit, hit, evade) => `会心 ${percent(crit)}　命中 ${percent(hit)}　回避 ${percent(evade)}（敵の運で下がる）`,
  sheetEquipTitle: "装備",
  /** 装備の枠の名前（EQUIP_SLOTS と同じキー） */
  equipSlots: Object.freeze({ weapon: "武器", armor: "防具", accessory: "装飾" }),
  equipNone: "なし",
  /** @param {{ atk?: number, def?: number, hp?: number, spd?: number, luk?: number }} bonus */
  bonusText: (bonus) => [bonus.atk ? `攻撃 ${signed(bonus.atk)}` : "", bonus.def ? `防御 ${signed(bonus.def)}` : "", bonus.hp ? `最大 HP ${signed(bonus.hp)}` : "", bonus.spd ? `速さ ${signed(bonus.spd)}` : "", bonus.luk ? `運 ${signed(bonus.luk)}` : ""].filter(Boolean).join(" "),
  unequipButton: "外す",
  /** @param {string} item */
  equipWho: (item) => `${item}をだれに装備する？`,
  equipSelf: "自分",
  handButton: "渡す",
  /** @param {string} item */
  handWho: (item) => `${item}をだれに渡す？`,
  handNote: "相手が同じ枠に着けている装備とは入れ替わる",
  /** 渡せない理由（core/equipment.js の handOverBlock） */
  handBlocks: Object.freeze({ item: "この装備は主人公だけが着けられる", back: "入れ替わりに戻る装備は、主人公だけが着けられる" }),
  /** @param {string} item */
  aimTitle: (item) => `${item}を投げる向きを選ぶ`,
  aimHint: "盤面のマスか敵をクリック{ / 移動キー} / スワイプ",
  /** @param {string} skill */
  aimSkillTitle: (skill) => `${skill}を使う向きを選ぶ`,
  /** @param {number} cd */
  skillCooldown: (cd) => `あと ${cd}`,
  /** @param {string} key @param {string} name @param {string} desc @param {number} cd */
  skillButtonTip: (key, name, desc, cd) => `{[${key}] }${name}${cd > 0 ? `（あと ${cd} ターン）` : ""}\n${desc}`,
  skillEmptyTip: "まだスキルがない。レベルが上がると覚える",
  sheetRecordTitle: "冒険の記録",
  /** @param {{ kills: number, recruits: number, turn: number }} s */
  sheetRecord: (s) => `倒した数 ${s.kills}　仲間にした数 ${s.recruits}　ターン ${s.turn}`,
  sheetFarewell: "お別れ",
  sheetEat: "食べる",
  sheetSkillsTitle: "スキル",
  sheetNoSkills: "なし",
  sheetSkillReady: "使える",
  /** @param {boolean} on */
  sheetUseSkills: (on) => `スキルを使う: ${on ? "使う" : "使わない"}`,
  /** @param {boolean} on */
  skillToggle: (on) => (on ? "スキルを使わせない" : "スキルを使わせる"),
  ailNames: Object.freeze({ sleep: "眠り", poison: "毒", bind: "足止め", enchant: "魅了", haze: "かすみ" }),
  /** @param {string[]} names */
  offerSkills: (names) => `スキル ${names.length > 0 ? names.join("・") : "なし"}`,
  /** @param {string} name */
  farewellConfirm: (name) => `本当に${name}と別れますか？\n別れた仲間は戻りません`,
  /** @param {string} name @param {{ deathRate: number, hp: number, satiety: number }} r data/rules.js の EAT_ALLY */
  eatConfirm: (name, r) => `本当に${name}を食べますか？\nHP が最大の ${Math.round(r.hp * 100)}%、満腹度が ${Math.round(r.satiety * 100)}% 回復しますが、${Math.round(r.deathRate * 100)}% の確率で倒れます\n食べた仲間は二度と戻りません（1 ターン使う）`,
  eatYes: "食べる{（Enter）}",
  farewellYes: "別れる{（Enter）}",
  cancel: "やめる{（Esc）}",
  compareTitle: "素材にする仲間を選ぶ",
  menuAttack: "攻撃",
  menuAttackFar: "隣にいないので攻撃できない",
  menuExamine: "調べる",
  /** @param {{ name: string, level: number, rank: string, shiny: boolean, skills: { name: string, desc: string, cd: number }[] }} e */
  examine: (e) => [`${e.name}`, `Lv ${e.level}`, `ランク ${e.rank}`, e.shiny ? "色違い" : "通常の色",
    e.skills.length > 0 ? "スキル" : "スキル なし", ...e.skills.map((s) => `　${s.name}（${s.cd > 0 ? `あと ${s.cd}` : "使える"}）— ${s.desc}`)],
  gameOverTitle: "ゲームオーバー",
  clearTitle: "ダンジョン踏破！",
  /** @param {{ floor: number, level: number, turn: number, kills: number, recruits: number, score: number, seed: number, time: number | null }} s time はダンジョン時間（秒。測れていなければ null） */
  endStats: (s) => [`到達階 ${s.floor}F`, `Lv ${s.level}`, `ターン ${s.turn}`, ...(s.time === null ? [] : [`ダンジョン時間 ${clockText(s.time)}`]), `倒した数 ${s.kills}`, `仲間にした数 ${s.recruits}`, `スコア ${s.score}`, `シード ${s.seed}`],
  endHint: "{Enter / }クリック・タップでタイトルへ",
  /** やり直し（GD 96 章） @param {{ floor: number, level: number, turn: number }} s */
  retry: (s) => `最後に触れた道しるべからやり直す（${s.floor}F・Lv ${s.level}・ターン ${s.turn}）`,
  retryHint: "やり直せるのは 1 回の冒険で 1 度だけ。自分と仲間は、その時の姿で全回復して目を覚ます",
  giveUp: "やり直さずに終わる",
  highScoresTitle: "ハイスコア",
  noHighScores: "まだ記録がない",
  /** @param {number} rank 0 始まり @param {{ score: number, floor: number, level: number, cleared: boolean, time?: number, name?: string }} e */
  highScoreRow: (rank, e) => `${rank + 1}. ${String(e.score).padStart(5)}  ${e.floor}F Lv${e.level}${e.time === undefined ? "" : `  ${clockText(e.time)}`}${e.cleared ? " 踏破" : ""}${e.name === undefined ? "" : `  ${e.name}`}`,
  /** @param {number} rank 0 始まり */
  newRecord: (rank) => `ハイスコア ${rank + 1} 位！`,
});
