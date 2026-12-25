// モンスターの個体と仲間の型。型だけのファイルで、実行時には読み込まれない。使う側は monster.js から引く。
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./stats.js").Stats} Stats */

/**
 * JSON にできるモンスターの個体。
 * @typedef {object} Monster
 * @property {number} id 出現順の通し番号
 * @property {string} species 種族 id
 * @property {number} x
 * @property {number} y
 * @property {number} [size] 体の一辺のマス数（大物の敵は 2。なければ 1。x・y は左上のマス。GD 51 章）
 * @property {boolean} [cramped] 大物だが、狭くてまだ 1 マスのままか
 * @property {number} level
 * @property {number} hp 現在の HP
 * @property {Stats} ivs 個体値（以後変わらない）
 * @property {number} [luckUp] 仲間になってから、レベルアップで運が余分に伸びた分（GD 60 章）
 * @property {boolean} shiny 色違いか
 * @property {import("../data/classes.js").ClassId} [role] 仲間のクラス（仲間になったときに選ぶ。GD 157 章）
 * @property {number} [picks] 仲間がまだ選んでいないスキルの数（3 つ目からは 2 つの候補から選ぶ。GD 157 章）
 * @property {number} [owedPicks] クラスのロック中に見送った、クラスを選んだら選べるスキルの数（GD 220 章）
 * @property {boolean} [lateClass] 中ボスに飲まれている間にクラスが解放され、戻ったら選ぶ（GD 220 章）
 * @property {Point | null} goal 向かっている先（徘徊の目的地か、最後に見た相手の位置）
 * @property {number} sleep 眠り玉の深い眠りの残りターン（0 なら起きている。攻撃を受けても起きない）
 * @property {number} scale 能力値の倍率（階層の倍率 × 中ボスの倍率。仲間とボスは 1）
 * @property {number} [hpRate] HP だけに掛ける倍率（敵は enemyHpRate(階)、大ボスはさらに BOSS.hpRate。仲間には無い。GD 52・57 章）
 * @property {number} [power] HP・攻撃・防御に掛ける底上げ（敵は foePower(階)。仲間には無い。GD 99 章）
 * @property {Point | null} home 中ボスの持ち場（中ボスでなければ null）
 * @property {number} [alert] 中ボスが相手に気づいてから動かない残りターン（まだ気づいていなければ無い。GD 26.5）
 * @property {number} [charge] 専用の中ボスの数え（手下を呼ぶまでのターン・ワープのクールタイム。GD 24 章）
 * @property {boolean} [split] 分裂する中ボスがもう分かれたか
 * @property {number} [by] 手下なら呼んだ中ボスの id
 * @property {number} [litTurn] 炎が燃え移ったターン（state.turn）。同じターンに 2 回は移らない（GD 262 章）
 * @property {number} [stagger] ひるんだターン（state.turn）。そのターンは何もできない。攻撃を受けても続く（GD 144 章）
 * @property {boolean} [dormant] 眠っている（最初は眠っている種族。近づかれるか傷を負うと起きる。GD 28 章）
 * @property {number} [metTurn] 中ボス・大ボスを主人公が初めて見たターン（図鑑の撃破ターン数の起点。GD 31 章）
 * @property {boolean} [reborn] 特性の暁のよみがえりをもう使ったか（仲間は階が変わると戻る。GD 86 章）
 * @property {boolean} [nushi] ぬしか（GD 32 章。能力値の倍率は scale に入っている）
 * @property {boolean} [elite] 特殊個体のぬしか（GD 277 章。巣窟の中ボスと、その仲間。nushi とは別）
 * @property {"ready" | "done"} [fury] 特殊個体の本気: ready 予告した、done もう使った（なければまだ）
 * @property {"sign" | "met"} [told] ぬしの知らせ（GD 225 章）をどこまで読んだか: sign 気配、met 対面。なければまだ
 * @property {number} [title] ぬしの二つ名（data/nushi.js の NUSHI_TITLES の番号）
 * @property {import("./dungeon.js").Room} [lair] ぬし専用モンスターの住みか（GD 91 章。この部屋から出ない。続く 4 つも同じ章）
 * @property {boolean} [still] 住みかで休んでいる（だれかが入ると目覚める。仲間は狙わない）
 * @property {boolean} [warned] 近づいた警告を出したか
 * @property {boolean} [enraged] 怒ったことを知らせたか
 * @property {boolean} [diagonal] 次の光線が斜めか
 * @property {boolean} [fled] 逃げ出したことをログに出したか（HP が減ると逃げる種族）
 * @property {{ cells: import("@kit/grid").Point[], path?: import("@kit/grid").Point[], rocks?: import("@kit/grid").Point[], turn: number, at?: number, then?: "again" | "swap" | "back" | "fury" }} [omen] 大ボスが予告したマスと、予告したターン（GD 25 章）。at は打つターン、then は続きの動き（GD 167 章）。rocks は cells のうち岩が落ちるマス。path は突進で体の左上が通るマス
 * @property {number} [fuse] 点火した敵が爆発するまでの残りターン（GD 164 章。下の 2 つも。戦い方のクールタイムは charge）
 * @property {number} [stance] 反撃の構えの残りターン
 * @property {number} [aim] 狙撃する仲間が狙いをつけたターン
 * @property {number} [ward] 燭台のボスの、消えている燭台の数（守りが上がる）
 * @property {boolean} [disguised] アイテムに化けて隠れている（GD 34 章: ツヅラバケ）
 * @property {import("@kit/grid").Dir} [facing] 鏡の向き（ウツシミ）
 * @property {"anger" | "smile"} [mask] 付けている面（オモテガエ。GD 167 章）
 * @property {number} [under] 土の中にいる残りターン（アシモグリ。0 か無しなら地上）
 * @property {Point} [rise] 次のターンに浮かび上がるマス（アシモグリ）
 * @property {boolean} [shade] 倒せない影か（フタツカゲ。by が本体の id）
 * @property {number} [taken] 力をためている間に受けたダメージ（タメヅチ）
 * @property {{ ally: Ally, turns: number }} [swallowed] 飲み込んでいる仲間と、吐き出すまでのターン（マルノミガメ）
 * @property {number} [puppet] 仲間が操られている残りターン（アヤツリコ）
 * @property {number} [armor] 鎧のボスの残りの鎧の層（GD 33 章）
 * @property {number} [gate] 大ボスが越えた HP の関門の数
 * @property {boolean} [locked] 大ボスが関門で止まっている（ギミックを解くまで削れない）
 * @property {boolean} [aloft] 風のボスが天井へ舞い上がっている（攻撃が当たらない）
 * @property {{ dir: import("@kit/grid").Dir, turn: number, at?: number }} [wind] 風のボスが知らせた風向きと、知らせたターン、突風の吹くターン（舞い上がっている間だけ）
 * @property {number} [held] 舞い上がった風のボスの突風を、主人公がしのいだ回数（GD 105 章）
 * @property {number} [dashes] 鎧のボスが、続けてかわされた突進の数（GD 114 章）
 * @property {number} [gust] 大ボスの 2 つ目の数え（風・卵）
 * @property {{ locked: boolean, left: number, turns: number }} [hint] 大ボスのヒントを出すまでの数え（GD 102 章）
 * @property {number} [exposed] 暗闇のボスがひるんでいる間の終わりのターン
 * @property {import("./skills.js").SkillSlot[]} skills スキル（最大 SKILL_RULES.max。GD 16 章）
 * @property {import("./skills.js").Ailments} ail スキルの状態異常
 * @property {import("./skills.js").Buff | null} buff 能力アップ
 */

/**
 * 仲間。fuse は合成値（GD 176 章）。累計経験値・自然回復の端数・プレイヤーから見えずに離れているターン数（ワープの判定）・装備・スキルを使うか を持つ。
 * warned は HP が少ないと知らせたか（GD 216 章）。joinedIvs は迎えた時点の個体値、stockId は同行元のストック ID（GD 12.2）、mastery は仲間の極意の倍率（state.allyRate と同じ。GD 195 章）。
 * galeUp は風の交代で次の攻撃のダメージに足す割合（使うまで残る）、galeTurn はそれが前に働いたターン、spurUp は癒やしの高ぶりで次の攻撃のダメージに足す割合（使うまで残る。GD 265 章）、ward は清めの風で状態異常にかからない残りのターン数（GD 264 章）（GD 249.3）。
 * down は倒れた階・ターン・大ボス戦の最中だったか（倒れた仲間だけ。GD 261 章）。
 * @typedef {Monster & { ward?: number, down?: { floor: number, turn: number, boss: boolean }, exp: number, regen: number, hidden: number, equipment: import("./equipment.js").Equipment, useSkills: boolean, warned?: boolean, tactic: import("../data/rules.js").Tactic, fuse?: number, joinedIvs?: Stats, stockId?: number, name?: string, mastery?: number, marbleAt?: Point & { turn: number }, galeUp?: number, spurUp?: number, galeTurn?: number, beat?: import("./beat.js").Beat }} Ally
 */

export {};
