// 1 階の操作ヒント（GD 29・214 章）。同じブラウザで各項目を一度だけ案内する。guard（仲間の守り方。GD 216 章）と support（援護の並び方。GD 223 章）だけは、どの階でも出す。turns ターンと readMs ミリ秒の両方が過ぎるまで出す（自動移動は 1 歩が速く、ターンだけでは読む前に消える）。holdMs ミリ秒より短い間隔でくり返された移動は、同じ 1 回の押しっぱなしとみなす。
import { SAVE_KEYS } from "./save-keys.js";
export const TIP_RULES = Object.freeze({
  key: SAVE_KEYS.tips, version: 1, floor: 1, turns: 3, readMs: 6000, holdMs: 400,
  setting: "1階の操作ヒント", label: "ヒント",
});

/** 設定「ぶつかると攻撃」が ON のときの attack。touch は指で操作する端末 */
export const ATTACK_BUMP_TIP = Object.freeze({
  touch: "隣の敵の方へ動くか、敵を押して「攻撃」を選ぶと攻撃できる。",
  pc: "隣の敵には、その方向へ動くか、クリックで「攻撃」を選ぶと攻撃できる。{F でも攻撃できる。}",
});

/** 設定「ぶつかると攻撃」が ON のときの、PC の move（GD 219 章） */
export const MOVE_BUMP_TIP = "おすすめ: 移動は WASD、ほかはクリック。斜めは Q・E・Z・C、その場で待つのはスペース。敵には移動で攻撃、クリックで技。";

/** 設定「アイテムに乗ったとき」が「自動で拾う」のときの item（GD 219 章） */
export const ITEM_AUTO_TIP = "床のアイテムは、乗ると自動で拾うよ。持ち物がいっぱいのときだけ、どうするか選べる。";

/** スマホの move の後ろに足す文（GD 227 章）。8 方向のボタンをもう出していれば足さない */
export const MOVE_PAD_TIP = "設定で 8 方向のボタンも出せる。";

/** 設定で変えられることの案内（GD 227 章）。困った場面で、どの階でも 1 回だけ出す。bumpOff は「ぶつかると攻撃」が OFF で敵の方へ動いたとき。stance は反撃の構えの敵へ初めてぶつかろうとしたとき、unequip は初めて装備したとき（GD 228 章） */
export const SETTING_TIPS = Object.freeze({
  bumpOff: "移動では攻撃しない設定。設定の「ぶつかると攻撃」で変えられる",
  stance: "敵が構えている。隣から打つとはね返される。構えが解けるまで待つか、離れて攻撃しよう。もう一度動くと、そのまま攻撃する。",
  unequip: "外すときは、ステータスの装備欄から。",
});

/** 窓で 1 回だけ知らせること（見たことを、上の案内と同じ所に覚える）。hunger は満腹度が 50% を切ったとき（GD 236 章。文は data/hunger-mind.js） */
export const WINDOW_TIPS = Object.freeze(/** @type {const} */ (["hunger"]));

/** 急ぐ案内の度合い（ないものは 0）。出ている案内より大きければ、待たずに切り替える @type {Readonly<Record<string, number>>} */
export const TIP_URGENCY = Object.freeze({ bumpOff: 3, stance: 3, unequip: 2, attack: 2, corner: 2, guard: 2, support: 1 });

/** 案内の文。PC_TIPS にあるものと hold（長押し。GD 244 章）は、指で操作する端末だけに出す */
export const TIPS = Object.freeze({
  move: "隣の床を押すと一歩進む。考えている間は敵も止まるよ。",
  hold: "スキルや持ち物は、長押しで説明が出るよ。",
  attack: "隣の敵を押して「攻撃」を選ぼう。移動でぶつかっても攻撃にはならない。",
  corner: "壁の角をはさんだ斜めの敵には、お互いに攻撃が届かない。縦か横に並ぼう。",
  rest: "HP が減ったら敵から離れよう。安全な場所で足踏み{（スペース）}すると少しずつ回復する。",
  ally: "仲間は自分で戦うよ。仲間の欄から作戦を変えられる。",
  support: "「敵・自分・仲間」と一直線に並ぶと、後ろの仲間が「援護！」で攻撃する。通路なら曲がった並びでも届く。",
  guard: "仲間が危ない！ 作戦を「ついて」にすると戦わない。薬草は仲間にも使える。",
  skill: "敵を押すと使えるスキルが分かるよ。使った後は数ターン待とう。",
  item: "床のアイテムに乗ってみよう。拾わずに残した物は「足元」から拾えるよ。",
  waypoint: "灯籠は「道しるべ」。乗ると灯り、地図からいつでも飛んで来られる。倒れても一度だけ、ここからやり直せる。",
  stairs: "この階段は封印されている。近くにいる中ボス◆を倒すと封印が解け、次の階へ降りられる。",
});

/** PC（指で操作する端末のほか）で TIPS の代わりに出す文（GD 218 章）。move のキーは、設定「キーの表示」が OFF でも出すので {…} で囲まない @type {Readonly<Partial<Record<keyof typeof TIPS, string>>>} */
export const PC_TIPS = Object.freeze({
  move: "おすすめ: 移動は WASD、ほかはクリック。斜めは Q・E・Z・C、その場で待つのはスペース。敵をクリックすると攻撃や技を選べる。",
  attack: "敵が隣に来た。移動でぶつかっても攻撃にはならないので、クリックで「攻撃」を選ぼう。{向いている敵には F でも攻撃できる。}",
  skill: "スキルは、スキルのボタンからも使えるよ。使った後は数ターン待とう。",
});
