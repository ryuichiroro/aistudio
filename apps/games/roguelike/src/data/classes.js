// 仲間のクラス（GD 157 章）: 仲間になったときに選ぶ。伸びやすさ（成長率の倍率）・狙われやすさ・スキルのクールタイムの短縮。足すときは CLASSES に 1 件。
import { WAVE_ROLES } from "./waves.js";

/**
 * @typedef {"tank" | "attacker" | "support"} ClassId
 * @typedef {object} AllyClass
 * @property {ClassId} id state に入る識別子（Ally.role）
 * @property {string} name 表示名
 * @property {string} mark カードと仲間の欄に出す短い印
 * @property {string} desc 選ぶ画面の説明
 * @property {Readonly<{ hp: number, atk: number, def: number, spd: number, luk: number }>} growth 成長率に掛ける倍率（1 で変わらない）
 * @property {number} taunt 敵が相手を選ぶとき、この分だけ近くにいるとみなす（マス。0 で変わらない）
 * @property {Readonly<{ attack: number, support: number }>} cut 攻撃スキル・補助スキルのクールタイムを縮めるターン数（最低 CLASS_RULES.minCooldown は残る）
 */

/** @param {AllyClass} c @returns {Readonly<AllyClass>} */
const allyClass = (c) => Object.freeze({ ...c, growth: Object.freeze({ ...c.growth }), cut: Object.freeze({ ...c.cut }) });

/** @type {readonly Readonly<AllyClass>[]} */
export const CLASSES = Object.freeze([
  allyClass({
    id: "tank", name: "タンク", mark: "盾", desc: "防御と HP が伸びやすく、攻撃と速さが伸びにくい。敵に狙われやすい",
    growth: { hp: 1.3, atk: 0.8, def: 1.35, spd: 0.8, luk: 1 }, taunt: 2.5, cut: { attack: 0, support: 0 },
  }),
  allyClass({
    id: "attacker", name: "アタッカー", mark: "剣", desc: "攻撃と速さが伸びやすい。攻撃スキルのクールタイム −1",
    growth: { hp: 1, atk: 1.3, def: 1, spd: 1.3, luk: 1 }, taunt: 0, cut: { attack: 1, support: 0 },
  }),
  allyClass({
    id: "support", name: "サポート", mark: "援", desc: "HP と速さが少し伸びやすい。回復・治療・強化・弱体スキルのクールタイム −3",
    growth: { hp: 1.15, atk: 1, def: 1, spd: 1.15, luk: 1 }, taunt: 0, cut: { attack: 0, support: 3 },
  }),
]);

/** モンスターの種 → クラスを選ぶ画面で「おすすめ」を付けるクラス（全種。GD 181 章）。waves/ の弾の種は、そのファイルの role に書く。迷う種だけ理由を添える @type {Readonly<Record<string, ClassId>>} */
export const RECOMMENDED_CLASS = Object.freeze({
  kenookami: "attacker", tategamilion: "tank", hayabusagiri: "attacker", kuroganesasori: "attacker", yoroiwani: "tank",
  tsurugibana: "attacker", hougekikarakuri: "attacker", iwanokiba: "tank", yaminotsubasa: "attacker", hikarinoyari: "support",
  kuchisake: "attacker", medamadarake: "support", kaminagashi: "attacker", honekago: "tank", kumonosudama: "support",
  yorunokuchi: "attacker", doronuma: "tank", karekiba: "attacker", nejikugi: "attacker", kemonokage: "support",
  mochiusa: "support", purinhiyo: "support", amedamagame: "tank", ichigomushi: "support", hanakanmuri: "support",
  yukidarumo: "tank", hoshikuzu: "support", omochabako: "support", chibitsuno: "attacker", milkneko: "attacker",
  yakusokumaga: "support", sakasamaga: "attacker", usonakimaga: "support", fuusenkarakuri: "support", jabaramori: "tank",
  jishakugoro: "tank", sunadokeiwa: "support", hanehiraki: "attacker", kobumori: "tank", bonsaimori: "support",
  ...WAVE_ROLES,
  // タンク: 防御が高い種
  karatoge: "tank", tsuchikure: "tank", kaimoguri: "tank", yakeiwa: "tank", neishi: "tank", harisui: "tank",
  tetsumori: "tank", koroishi: "tank", kooriiwa: "tank", ishibane: "tank", hasamizu: "tank", kabaigame: "tank",
  kokedaruma: "tank", yoroimushi: "tank", tsurugiiwa: "tank", hakamori: "tank", tomuraigane: "tank", marunomigame: "tank",
  yobigane: "tank", ooguro: "tank", mayunonushi: "tank",
  karayoroi: "tank", // 攻撃も同じだけ伸びるが、HP が高く動きが遅い
  mokori: "tank", // HP が伸びやすく、攻撃は伸びにくい
  tsutamaki: "tank", // HP が伸びやすく、つるで敵を足止めする
  shimonoke: "tank", // HP の伸びが最大級で、動きが遅い
  iwaguma: "tank", // HP の伸びが最大級で、甲羅がためも覚える
  nebarimai: "tank", // 防御が攻撃より伸び、粘液で敵を止める
  koganeibara: "tank", // 攻撃と防御が同じだけ伸び、足止めと守りの技がある
  awagani: "tank", // 撃つ種だが、防御が攻撃より伸びる
  harikaeshi: "tank", // やり返す構えは、狙われるほど生きる
  yoroimaga: "tank", // やり返す構えと守りの技があり、HP も高い
  kuchihakishi: "tank", // やり返す構えがあり、HP と防御が高い
  mutsuashi: "tank", // 攻撃と防御が同じだけ伸び、HP も高い
  kibaazara: "tank", // HP の伸びが大きく、動きが遅い
  marumogu: "tank", // HP が伸びやすく、甲羅がためで耐える
  hoshikujira: "tank", // HP の伸びが大きく、攻撃は伸びにくい
  itomakigumo: "tank", // HP が高く、糸と毒で敵を引きつける
  utsushimi: "tank", // 防御がいちばん高く、守りの陣を使う
  algadon: "tank", // HP と防御の伸びが最大級で、守りの陣を使う
  abyssgar: "tank", // HP の伸びが全種で最大
  ooguroAlly: "tank", mayunonushiAlly: "tank", // 仲間になった大ボス（GD 182 章）。女王はサポート、ほかの姿はアタッカー
  mayuqueenAlly: "support", // 固有スキルが味方の強化で、敵を弱らせる技が 2 つ
  // アタッカー: 攻撃か速さが伸び、攻撃の技が中心の種
  tsunousa: "attacker", hibachi: "attacker", kazekiri: "attacker", potari: "attacker", kirabane: "attacker", hitodamari: "attacker",
  hyougaeru: "attacker", yorubasa: "attacker", togemi: "attacker", kageboushi: "attacker", yukifukuro: "attacker", nehori: "attacker",
  karehane: "attacker", kokehiyo: "attacker", sunabasami: "attacker", homurao: "attacker", uzuhebi: "attacker", honekatari: "attacker",
  kuchibana: "attacker", rouzuka: "attacker", horikarakuri: "attacker", miharime: "attacker", harikoro: "attacker", yorugitsune: "attacker",
  kamagiri: "attacker", dokuga: "attacker", kawasen: "attacker", hashibuto: "attacker", homurabane: "attacker", fukureuo: "attacker",
  chouchinbo: "attacker", shironuno: "attacker", furufumi: "attacker", tobigoma: "attacker", chibimaga: "attacker", medamaga: "attacker",
  tsunomaga: "attacker", yumekui: "attacker", yomiuta: "attacker", kurobara: "attacker", yoiageha: "attacker", gekkouko: "attacker",
  madowashi: "attacker", yorukou: "attacker", tochirisu: "attacker", kiraragumo: "attacker", horimaga: "attacker", haigarasu: "attacker",
  tsuppashiri: "attacker", hazebozu: "attacker", toomegane: "attacker", kanterama: "attacker", homurayuri: "attacker", yukizukin: "attacker",
  koorijika: "attacker", hikuimushi: "attacker", honedori: "attacker", hainomiko: "attacker", dongryuu: "attacker", tejinapen: "attacker",
  suminagashi: "attacker", hoshitsunagi: "attacker", nagaashi: "attacker", nukegaku: "attacker", tokeiro: "attacker", obinaga: "attacker",
  kageasobi: "attacker", yuragi: "attacker", ashimoguri: "attacker", futatsukage: "attacker", tamezuchi: "attacker", ooguro2: "attacker",
  nagihara: "attacker", nagihara2: "attacker", mayunonushi2: "attacker", mayuqueen: "attacker", sumikui: "attacker", sumikui2: "attacker",
  kakashigama: "attacker", omotegae: "attacker", irekawari: "attacker", mergoa: "attacker", mergoa2: "attacker", bargrea: "attacker",
  necrovas: "attacker", diazeal: "attacker",
  ooguro2Ally: "attacker", nagiharaAlly: "attacker", nagihara2Ally: "attacker", mayunonushi2Ally: "attacker",
  sumikuiAlly: "attacker", sumikui2Ally: "attacker", mergoaAlly: "attacker", mergoa2Ally: "attacker",
  ginkagami: "attacker", // 防御も高いが、撃つ種で攻撃の技が 3 つ
  houryuu: "attacker", // 防御も高いが、攻撃がそれ以上に伸びる
  oomaga: "attacker", // HP と防御も高いが、攻撃の伸びが最大級
  sunamori: "attacker", // HP も高いが、攻撃の伸びが最大級
  mukuroryuu: "attacker", // HP も高いが、攻撃がよく伸びて強撃が 3 つ
  tokimori: "attacker", // 回復も覚えるが、遠距離の技が多い
  mureari: "attacker", // 能力は低めだが、技は攻撃が中心
  shidagakure: "attacker", // 足止めもするが、遠距離の技が 2 つ
  tsuyukurage: "attacker", // 回復も覚えるが、撃つ種で攻撃が伸びる
  dorome: "attacker", // HP も伸びるが、防御が低い
  sabotaro: "attacker", // 防御も伸びるが、撃つ種で遠距離の技が 2 つ
  akenotori: "attacker", // 回復と治療も覚えるが、攻撃と速さがよく伸びる
  kodamabi: "attacker", // 回復も覚えるが、撃つ種で攻撃が伸びる
  taruhou: "attacker", // 回復も覚えるが、攻撃の伸びが大きい
  tetsukiba: "attacker", // 回復も覚えるが、突進して戦う
  karamenya: "attacker", // 回復も覚えるが、噛みつく技と速さがある
  tsukiyomaga: "attacker", // 強化と弱体も覚えるが、攻撃がよく伸びる
  utakata: "attacker", // 治療も覚えるが、撃つ種で遠距離の技が 2 つ
  zuregami: "attacker", // 回復と弱体も覚えるが、撃つ種で攻撃が伸びる
  haratsuzumi: "attacker", // 伸びは平均的だが、強い一撃の技が 2 つ
  tsuzurabake: "attacker", // 伸びは平均的だが、強い一撃の技が 2 つ
  // サポート: 補助の技が中心の種
  tsuyuhami: "support", hotarubina: "support", komoridake: "support", suzunari: "support", kasumimori: "support", hanamori: "support",
  nemuritake: "support", // 回復と弱体を覚え、攻撃は伸びにくい
  tomoshimushi: "support", // 回復と治療を覚え、攻撃は伸びにくい
  naoshigani: "support", // 防御も高いが、回復・治療・強化がそろう
  nejimaru: "support", // 回復と強化を覚え、攻撃は伸びにくい
  donkoro: "support", // 回復を覚え、攻撃は伸びにくい
  sakebine: "support", // 眠り・足止め・弱体で味方を助ける
  yunoko: "support", // HP も高いが、回復と治療がそろう
  kasanedake: "support", // 回復と強化がそろう
  hanedane: "support", // 回復を覚え、攻撃は伸びにくい
  watasuzume: "support", // 回復と強化がそろう
  odoriginu: "support", // 攻撃も伸びるが、技は強化と弱体が中心
  orugorin: "support", // 回復と弱体がそろう
  konpeigoro: "support", // 能力は平均的で、回復と強化がそろう
  oriduru: "support", // 回復を覚え、攻撃は伸びにくい
  mitsugomame: "support", // 回復と強化がそろう
  wakaremochi: "support", // 回復と強化がそろう
  ayatsuriko: "support", // 攻撃の技がなく、弱体と足止めで戦う
});

/** 「おすすめ」の札: 文言と、星のドット絵（# が星） */
export const RECOMMEND_BADGE = Object.freeze({
  text: "おすすめ",
  star: Object.freeze(["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", ".#...#."]),
});

/**
 * クラスとスキル選択の決まり: minCooldown クラスで縮めても残るクールタイム、freeSkills 選ばずに覚えるスキルの数（3 つ目からは選ぶ）、
 * choices スキルの候補の数、attackKinds・supportKinds クールタイムの短縮で攻撃・補助とみなすスキルの種類
 */
export const CLASS_RULES = Object.freeze({
  tankSwapInterval: 2, // 交換した次のターンも再交換しない（全タンク共通）
  tankDangerRange: 2, // 1歩で接敵できる敵
  minCooldown: 1, freeSkills: 2, choices: 2,
  attackKinds: Object.freeze(["strike", "ranged", "area"]),
  supportKinds: Object.freeze(["heal", "buff", "cure", "hex"]),
  /** 補助スキルを使う目安: healBelow HP がこの割合を切った味方を回復、buffWithin 見えている敵がこのマス以内なら能力アップ（サポートは早めに使う） */
  ai: Object.freeze({ normal: Object.freeze({ healBelow: 0.5, buffWithin: 3 }), support: Object.freeze({ healBelow: 0.75, buffWithin: 7 }) }),
});

/**
 * id からクラスを引く（無い・知らない id は null）。
 * @param {string | undefined} id
 * @returns {Readonly<AllyClass> | null}
 */
export function classById(id) {
  return CLASSES.find((c) => c.id === id) ?? null;
}

/** クラスとスキルの選択の文言（ログと選ぶ画面） */
export const CLASS_TEXT = Object.freeze({
  /** @param {string} name */
  reviveTitle: (name) => `${name}がよみがえった。クラスを選び直してください`,
  /** @param {string} name */
  classTitle: (name) => `${name}が仲間になった。クラスを選んでください`,
  /** クラスを選ぶ画面の説明（GD 220 章） */
  about: "クラスとは: 仲間の戦い方を決める役割。能力の伸び方や、スキルを使ったあとの待ち時間が変わる。決めたあとは変えられない（倒れて復活したときは選び直す）",
  /** 解放した直後の選択の見出し（GD 220 章） */
  unlocked: "クラスが解放された！ 仲間の役割を選ぼう",
  /** @param {number} step @param {number} all @param {string} name */
  unlockTitle: (step, all, name) => `${step}/${all}　${name}のクラスを選んでください`,
  /** ロック中に仲間が加わったときのログ @param {number} goal @param {number} left */
  locked: (goal, left) => `仲間が${goal}体そろうとクラスを選べる（あと${left}体）。`,
  /** @param {string} name @param {string} cls */
  classChosen: (name, cls) => `${name}は${cls}になった。`,
  /** @param {string} name */
  skillAsk: (name) => `${name}が新しいスキルを覚えられる。どちらかを選んでください。`,
  /** @param {string} name */
  skillTitle: (name) => `${name}が覚えるスキルを選んでください`,
  /** @param {string} name */
  skillSkipped: (name) => `${name}は新しいスキルを覚えなかった。`,
  skip: "どちらも覚えない",
  current: "今の能力",
  hint: "{1〜3 で選ぶ}",
  skillHint: "{番号で選ぶ・Esc で覚えない}",
  /** @param {number} i @param {string} name */
  option: (i, name) => `{${i + 1}. }${name}`,
  /**
   * クラスを選ぶ前と後の能力（今の Lv まで、選んだクラスで育ったとみなす。装備込み）。変わる能力は矢印で。
   * @param {Readonly<Record<"hp" | "atk" | "def" | "spd", number>>} before
   * @param {Readonly<Record<"hp" | "atk" | "def" | "spd", number>>} after
   */
  stats: (before, after) => /** @type {const} */ ([["hp", "HP"], ["atk", "攻撃"], ["def", "防御"], ["spd", "速さ"]])
    .map(([k, label]) => (before[k] === after[k] ? `${label} ${after[k]}` : `${label} ${before[k]}→${after[k]}${after[k] > before[k] ? "▲" : "▼"}`)).join("　"),
  /** @param {string} name */
  cured: (name) => `${name}の体から悪いものが抜けた。`,
});
