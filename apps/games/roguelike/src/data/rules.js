// 能力値・個体値・戦闘・出現の数値（GD 3, 5〜7 章）。調整はここだけで行う。
import { SAVE_KEYS } from "./save-keys.js";

/** 能力の並び @type {readonly import("./monsters.js").StatKey[]} */
export const STAT_KEYS = Object.freeze(/** @type {const} */ (["hp", "atk", "def", "spd", "luk"]));

/** プレイヤーの能力（GD 5 章の目安から調整: 1F で囲まれるとすぐ倒れたため HP・攻・防と成長を上げた。速さ 6 は個体値の効きを弱めた分の埋め合わせ）。個体値は全能力この値で固定。攻撃は、硬い敵に 1 しか入らないことがあるので 7 → 8（GD 222 章） */
export const PLAYER = Object.freeze({
  name: "あなた",
  base: Object.freeze({ hp: 30, atk: 8, def: 5, spd: 6, luk: 2 }),
  growth: Object.freeze({ hp: 4, atk: 1.1, def: 0.8, spd: 0.5, luk: 0.3 }), // 減らした分は能力ポイントで振る（GD 172 章。data/allot.js）
  iv: 8,
  startLevel: 1,
  /** 冒険の開始時に持っているアイテムの id（同じものは重なる。GD 156 章） */
  startItems: Object.freeze(["herb", "herb", "herb"]),
});

/** レベルごとの伸びに掛ける倍率。主人公・仲間・敵の全員に効く（GD 141 章） */
export const GROWTH_RATE = Object.freeze({ hp: 1, atk: 1, def: 1.1, spd: 1, luk: 1 });

/** 能力値の式の個体値補正 floor(iv × (L + levelOffset) / divisor) */
export const IV_BONUS = Object.freeze({ levelOffset: 5, divisor: 28 });

/** 個体値の範囲（両端を含む） */
export const IV_RANGE = Object.freeze({ min: 0, max: 15 });

/** 色違い: 出現率と個体値の下限 */
export const SHINY = Object.freeze({ rate: 1 / 64, ivMin: 8 });

/** ランク（個体値の合計の下限、上から順に判定）。SS は 5 つとも最大（GD 178 章） */
export const RANKS = Object.freeze([
  Object.freeze({ rank: "SS", min: 75 }),
  Object.freeze({ rank: "S", min: 62 }),
  Object.freeze({ rank: "A", min: 51 }),
  Object.freeze({ rank: "B", min: 38 }),
  Object.freeze({ rank: "C", min: 24 }),
  Object.freeze({ rank: "D", min: 0 }),
]);

/** 戦闘（GD 7 章）: 命中率、ダメージ = max(min, round((攻 × atkScale − 防) × 乱数[varianceMin, varianceMax))) */
export const COMBAT = Object.freeze({ hitRate: 0.95, atkScale: 1.3, varianceMin: 0.875, varianceMax: 1.125, minDamage: 1 });

/** 装備の特殊効果（GD 70 章）: 背水の刀・不動の胴丸が効き始める HP の割合 */
export const GEAR_RULES = Object.freeze({ lowHp: 0.5 });

/**
 * 運（GD 54・60・170 章）: 1 につき上がる会心率（味方の攻撃とぬしの通常の攻撃が 2 倍）・回避率（守る側と攻める側の運の差に掛ける。通常の攻撃と、味方なら敵のスキルもかわす）・命中率（通常の攻撃）。
 * critMax・evadeMax は装備も足した合計の上限、hitMax は運で上がる分の上限。cap は会心と回避に効く運の上限で、パッシブの幸運 1 つごとに capUp 上がり、capMax まで。
 * growth は主人公と仲間のレベルが 1 上がるたびに、決まった伸びのほかに運が上がる量と、その出やすさ（合計 1）
 */
export const LUCK = Object.freeze({ crit: 0.01, critMax: 1, evade: 0.01, evadeMax: 0.9, hit: 0.005, hitMax: 0.05, cap: 30, capUp: 14, capMax: 99, growth: Object.freeze([Object.freeze({ up: 0, rate: 0.5 }), Object.freeze({ up: 1, rate: 0.35 }), Object.freeze({ up: 2, rate: 0.15 })]) });

/** 素早さがプレイヤーのこの倍率以上なら 1 ターンに 2 回行動（GD 3 章） */
export const DOUBLE_ACTION_RATIO = 1.5;

/** 敵の出現（GD 6.1）: 入場時の数、追加の間隔（ターン）、上限、Lv の振れ幅、最低 Lv、置き場所を探す回数、景色の出やすい種族（Species.themes）の重み（GD 28 章）、もう出た種族の重みに 1 体ごとに掛ける倍率と、次の階へ数を持ち越す割合（GD 146 章） */
export const SPAWN = Object.freeze({ initial: 11, interval: 40, max: 16, levelSpread: 1, minLevel: 1, placeAttempts: 30, nativeWeight: 3, repeatRate: 0.45, carryOver: 0.5 });

/**
 * アイテムの追加出現（GD 72 章）: interval ターンごとに chance の確率で 1 つ。床のアイテムがその階の最初の最大数（data/dungeon.js の itemsMax）以上なら出さない。
 * 平均 200 ターンに 1 つ。食べ物が出る割合は 2 割ほどなので、待ち続けても満腹度のほうが先に減る
 */
export const RESTOCK = Object.freeze({ interval: 100, chance: 0.5 });

/** 使うとなくなるアイテムを、持ち物の 1 枠に重ねて持てる数（GD 109 章） */
export const STACK_MAX = 5;

/** 足元に置けないアイテムをずらす、主人公からの歩数の上限（GD 229 章） */
export const DROP_REACH = 3;

/** 宝箱（GD 108 章）: 1 つの階に置かれる確率と、開けたときに散らばる装備（レア以上。GD 126 章）の数 */
export const CHEST = Object.freeze({ chance: 0.2, items: 3 });

/**
 * 敵の行動の特徴（GD 28 章）: sleeper は相手が見えて wakeRange マス以内に来るか、傷を負うと起きる（起きたターンは動かない）。
 * coward は HP が最大の fleeBelow 以下で、見えている相手から遠ざかる。pack は packSize の数（最初の 1 体を含む）でまとまって出る
 */
export const BEHAVIOR = Object.freeze({ wakeRange: 2, fleeBelow: 0.3, packSize: Object.freeze({ min: 2, max: 3 }) });

/** 視界（GD 4 章）: 通路で見える距離、通路から、知っている所をたどって見える歩数（GD 76 章） */
export const VISION = Object.freeze({ corridorRadius: 1, knownSteps: 8 });

/** ログに残す行数（表示は TEXT 側で最新数行） */
export const LOG_LIMIT = 50;

/** レベル（GD 5 章。GD 99 章で expFactor 8 → 3.6: 同じ進み具合で Lv が約 1.5 倍）: 次の Lv に必要な累計経験値 = floor(expFactor × L²)、最大 Lv */
export const LEVEL = Object.freeze({ expFactor: 3.6, maxLevel: 30 });

/** 満腹度（GD 8 章）: 最大・開始値、減る間隔（ターン）、0 のとき毎ターン減る HP、警告を出す値（少ない・10% を切った・空。GD 67 章） */
export const SATIETY = Object.freeze({ max: 80, start: 80, decayInterval: 8, starveDamage: 1, warnAt: Object.freeze(/** @type {const} */ ([20, 9, 0])) });

/** 仲間を食べる（GD 48 章）: 倒れる確率と、無事なら回復する HP・満腹度（最大に対する割合）。*/
export const EAT_ALLY = Object.freeze({ deathRate: 0.1, hp: 0.5, satiety: 0.5 });

/** 自然回復（GD 8 章）: 0 から全回復するまでのターン数 */
export const REGEN = Object.freeze({ fullTurns: 260 });

/** 持ち物の上限（GD 9 章） */
export const INVENTORY_MAX = 12;

/** 階（GD 4 章）: 最後の階（ボスの階）、アイテム 1 個の置き場所を探す回数、ボスの取り巻きの数（大きさ・部屋数・アイテム数は data/dungeon.js の表） */
export const FLOORS = Object.freeze({ last: 5, itemPlaceAttempts: 30, bossEscorts: 2 });

/** 敵の強さの底上げ（GD 99 章。1 階から）: すべての敵の HP・攻撃・防御に、ほかの倍率と重ねて掛ける。速さは 2 回行動が増えすぎるので変えない。仲間になったら外れる。1 階と 2 階は、主人公の Lv がまだ低いので控えめ。P24 で 1〜4 階の倍率を緩和し、5 階は維持（GD 29 章） */
export const FOE_POWER = Object.freeze([1.38, 1.58, 1.8, 1.85, 2.01]);

/** ボス（GD 6.1・25 章）: Lv（固定）、個体値（全能力この値）、hpRate HP だけに ENEMY_HP_RATE と重ねて掛ける倍率（GD 57 章）。種族は冒険ごとに data/bosses.js の BOSS_CHOICES から選ぶ */
export const BOSS = Object.freeze({ level: 8, iv: 0, hpRate: 2 });

/** スコア（GD 11 章）= 到達階 × perFloor + 倒した数 × perKill + 仲間にした数 × perRecruit + クリアなら clearBonus */
export const SCORE = Object.freeze({ perFloor: 100, perKill: 5, perRecruit: 20, clearBonus: 500 });

/** 仲間判定（GD 10 章）: 確率 = 種族の仲間率 + プレイヤー Lv × perLevel + 招き笛、上限 max。仲間が 1 体もいなければ × aloneRate（GD 40 章）。加わるときの Lv = 主人公の Lv − levelGap（最低 1。GD 52 章）。連れて行ける数 maxAllies */
export const RECRUIT = Object.freeze({ perLevel: 0.005, aloneRate: 1.5, max: 0.75, maxAllies: 3, levelGap: 1 });

/**
 * 仲間の合流（GD 10・15 章）: keepDistance この距離以内なら見えなくてもはぐれたと数えない、加わる・階を移る・ワープするときに置く場所を探す半径、
 * この距離以上離れたらワープ、プレイヤーから見えない（かつ keepDistance より遠い）状態がこのターン数続いたらワープ
 */
export const ALLY = Object.freeze({ keepDistance: 3, placeRadius: 3, warpDistance: 8, warpHiddenTurns: 3 });

/**
 * 仲間の動き（GD 15 章）: engageRange 主人公からこの距離以内の、仲間か主人公から見えている敵と戦う。
 * chaseLeash 戦うときも主人公からこの距離より離れない。trailLength 主人公の通った跡を覚えるマス数（一列の追従に使う）。
 * supportRate 従来の援護倍率。supportRows は各列の追加倍率（長さが越せる味方の数）。
 * detourLimit 攻撃できるマスへ回り込む歩数の上限。stuckTurns 誰も敵に近づけないターンがこれだけ続いたらログに出す（GD 39 章）
 */
export const ALLY_MOVE = Object.freeze({ engageRange: 5, chaseLeash: 4, trailLength: 6, supportRate: 0.7, supportRows: Object.freeze([0.7, 0.5]), detourLimit: 12, stuckTurns: 2 });

/** 敵が眠っている間の仲間（GD 250 章）: healBelow HP がこの割合を切った味方を回復（ふだんは data/classes.js の ai）。backGap サポート役と遠距離の仲間が、眠った敵から空けるマス数 */
export const ALLY_WATCH = Object.freeze({ healBelow: Object.freeze({ normal: 0.75, support: 0.9 }), backGap: 2 });

/**
 * 仲間の撤退と作戦（GD 26.6）: farDistance 主人公からこのマス数以上離れたら戦うより追従を優先する（自由に戦う以外）。
 * retreatSteps 主人公が敵から遠ざかる移動がこのターン数続いたら撤退モード、retreatTurns その長さ。retreatGap 撤退中、主人公からこのマス数以内にいる仲間は敵から一番遠いマスへ動く（遠ければ主人公を追う）。lowHpRatio 最大 HP のこの割合を切ったら後ろに下がる。
 * tactics 作戦の並び（切り替えの順。先頭が標準）
 */
export const ALLY_TACTICS = Object.freeze({
  farDistance: 4, retreatSteps: 1, retreatTurns: 2, retreatGap: 2, lowHpRatio: 0.3,
  tactics: Object.freeze(/** @type {const} */ (["together", "follow", "free"])),
});

/** @typedef {"together" | "follow" | "free"} Tactic 仲間の作戦: いっしょに戦う / ついてきて（攻撃しない）/ 自由に戦う */

/**
 * 経験値の配分（GD 5 章）: 得る経験値 = floor(基本経験値 × 割合)、最低 min。
 * killer は倒した者（プレイヤーか仲間）、others はそれ以外のプレイヤー・仲間（離脱した仲間は除く）
 */
export const EXP_SHARE = Object.freeze({ killer: 1, others: 0.8, min: 1 });

/** 装備の枠（GD 9.1。中身は P9） */
export const EQUIP_SLOTS = Object.freeze(/** @type {const} */ (["weapon", "armor", "accessory"]));

/** 開発用 ?debug=boss（GD 13.3）: 最後の階のボス部屋の入口から、この Lv で始める。?debug=midboss-<id> は出てくる最初の階 + midbossLevelBonus の Lv で始める */
export const DEBUG_BOSS = Object.freeze({ level: 18, midbossLevelBonus: 4 });

/** 開発用の ?debug=art-<主人公か大技の id>: 大技をすぐ試せるように、この階・この Lv で、この仲間を連れて始める（満員になるまで。GD 249.5）。大技の id なら、HP を foeHp にした敵のそばで受付中から始まる（敵を指す狩りの号令だけは、けしかける所から）。foes は反撃の構えをとらない種族（見分けやすいように全部違う）。mateAt・foeAt は主人公からの位置で、敵は右・上・左と、少し離れた右上 */
export const DEBUG_ART = Object.freeze({ floor: 2, level: 12, mates: Object.freeze([Object.freeze({ species: "mokori", iv: 8 }), Object.freeze({ species: "karatoge", iv: 8 })]), foes: Object.freeze(["tsunousa", "hibachi", "potari", "tsuchikure"]), foeHp: 400, mateAt: Object.freeze([[1, 1], [0, 1], [-1, 1]]), foeAt: Object.freeze([[1, 0], [0, -1], [-1, 0], [3, -2]]) });

/** 階層の倍率（GD 6.1・40 章）: 敵の能力値に掛ける（1 階から。表より深い階は最後の値）。端数は切り捨て。仲間になったら外れる */
export const FLOOR_SCALE = Object.freeze([1, 1.45, 1.64, 1.72, 1.88]);

/** 敵の HP の倍率（GD 52 章）: 雑魚・ぬし・中ボス・大ボスのすべて。階層などの倍率のあとに掛けて四捨五入。仲間になったら外れる */
export const ENEMY_HP_RATE = 1.2;

/** 階ごとに敵の HP へさらに掛ける倍率（GD 93 章。1 階から。表より深い階は最後の値）。大ボス（最後の階）にも掛かる */
export const FLOOR_HP_RATE = Object.freeze([1, 1, 1, 1, 2]);

/**
 * 中ボス（GD 4.1、自動プレイで Lv 階+2・×1.5 → 階+1・×1.25 に調整）: Lv = 階 + levelBonus、能力値 × statScale（階層の倍率にさらに掛ける）。
 * 持ち場（置いたマス）から leash マスより離れない。recruitRate は倒したときに仲間になりたがる基本の確率（GD 51 章。仲間になると能力値の倍率は MIDBOSS_ALLY に替わる）。
 * ivTries は個体値を能力ごとに振る回数で、いちばん高いものを取る（素早さは 1 回だけ。GD 110 章）。
 * hpRate は HP だけに ENEMY_HP_RATE などと重ねて掛ける倍率（中ボスごとの値は data/midbosses.js の hpRate・might。GD 116 章）
 */
export const MIDBOSS = Object.freeze({ ivTries: 2, levelBonus: 1, statScale: 1.25, hpRate: 2, leash: 2, recruitRate: 0.4 });

/** 仲間になった中ボスの能力の倍率（GD 155 章）: power は HP・攻撃・防御、hpRate はさらに HP だけに掛ける */
export const MIDBOSS_ALLY = Object.freeze({ power: 1.2, hpRate: 1.3 });

/** 仲間になった色違いとぬしの能力の倍率（GD 169 章。意味は MIDBOSS_ALLY と同じ）。色違いのぬしは両方を掛ける。もともと強いぬし専用モンスターには、ぬしの分を付けない */
export const RARE_ALLY = Object.freeze({
  shiny: Object.freeze({ power: 1.15, hpRate: 1.3 }),
  nushi: Object.freeze({ power: 1.25, hpRate: 1.4 }),
});

/**
 * 中ボスの置き場所と予兆（GD 26.5）: 中ボスは部屋の入口から doorDistance マス以上（チェビシェフ）、壁から wallMargin マス以上離す。
 * 置けなければ部屋を 1 マスずつ広げる（最大 growSteps 回）。予兆は中ボスの部屋まで道のりで omenDistance マス以内に近づいたとき。
 * 中ボスは相手に気づいた最初の noticeTurns ターンは動かない
 */
export const MIDBOSS_PLACE = Object.freeze({ doorDistance: 4, wallMargin: 1, growSteps: 8, omenDistance: 10, noticeTurns: 1 });

/** 敵の中ボス・大ボス・ぬしの体の一辺（マス）。2 なら 2×2 の 4 マスを占める（GD 51 章） */
export const BIG_SIZE = 2;

/** 道しるべ（GD 53 章）: 1 階に置く数、灯したときに地図が開く半径（マス）。加護（GD 59 章）: 回復する量（最大 HP に対する割合）と一緒に戻る満腹度、よみがえった仲間の HP（最大 HP に対する割合）、よみがえらせる候補として覚えておく数 */
export const WAYPOINTS = Object.freeze({ count: 2, revealRadius: 12, healRate: 1, satiety: 30, reviveHp: 0.5, lostMax: 6 });

/** ハイスコア（GD 11 章）: 保存先のキー、データの形のバージョン、残す件数 */
export const HIGH_SCORES = Object.freeze({ key: SAVE_KEYS.highscores, version: 1, limit: 5 });

/** ダンジョン時間（GD 56 章）: 途中の時間の保存先と、操作の間がこれより空いた分は数えない長さ（ミリ秒） */
export const RUN_CLOCK = Object.freeze({ key: SAVE_KEYS.runTime, version: 1, idleMs: 60000 });

/** 途中セーブ（GD 12.1）: 保存先のキーと形の版。state の形を変えたら version を上げ、core/save.js の SAVE_STEPS に直し方を足す */
export const SAVE = Object.freeze({ key: SAVE_KEYS.save, version: 19 });

/** 能力アップ・ダウンの重ねがけ（GD 63 章）: 合わせた倍率の上限 max（攻撃・防御それぞれ）と下限 min、奮い立ちの上限 boostMax */
export const BUFF_STACK = Object.freeze({ max: 2.5, min: 0.3, boostMax: 2 });

/** 状態異常の決め技（GD 133 章）: 眠った敵への最初の一撃と、相手の状態異常で強くなるスキル（prey）のダメージの倍率 */
export const COMBO = Object.freeze({ rate: 1.5 });
