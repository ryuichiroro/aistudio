// 大ボス（GD 25・33 章）: 冒険ごとにゲームの乱数で 1 体。5 体とも「◯◯王」のギミックボスで、HP の関門（2/3・1/3）があり、HP が半分になると第二形態に進化する（GD 57 章）。
// 戦い方・台詞・曲・ボス部屋の絨毯の色・ギミックの数値。能力値と絵は data/monsters.js・data/sprites。状態は state に持つ（core/boss-ai.js・boss-gimmicks.js・boss-gate.js）。

/** @typedef {"armor" | "gale" | "brood" | "dark" | "tide"} BossStyle armor: 鎧と突進 / gale: 風と舞い上がり / brood: 3 形態と卵 / dark: 暗闇と燭台 / tide: 大波と満ち潮 */
/**
 * 大ボス。line 部屋に入ったとき（進化した姿では進化したとき）の台詞、song 曲（data/music/boss.js の id）、carpet ボス部屋の絨毯の色（BOSS_TILE の r・R・q・m を上書き。lit 見えている / seen 覚えている）。
 * awaken HP が半分になったら進化する姿、element 進化の演出の属性（進化した姿に書く）、gates HP の関門（無ければ BOSS_GATES）。
 * hpRate HP の倍率（無ければ BOSS.hpRate）、might HP・攻撃・防御の倍率（無ければ 1。どちらも最初の姿に書き、進化しても続く。GD 166 章）。
 * armor: layers 鎧の層・armorRate 鎧があるうちに受けるダメージの倍率・every 突進の間隔・lockedEvery 関門で固まっている間の突進の間隔・combo 続けて突進する回数（無ければ 1。全部よけると気絶する）・power 突進の倍率・stun かわされたときの気絶ターン・rocks 突進と一緒に岩が落ちるマスの、部屋の広さに対する割合・rockPower 岩の倍率（仲間は allyRate 倍）。
 * gale: interval・range・radius・power 予告つきの範囲攻撃（25 章のまま。volley 仲間の足元も狙う・swift 予告したターンにも動く・allyRate よけられない仲間が受ける割合）、windEvery 風の間隔・push 押し流すマス数・lead 舞い上がっている間の突風を知らせてから吹くまでのターン・stormPower 突風の倍率・stun 降りてきて動けないターン。
 * brood: forms 関門ごとに変わる種族、every 卵を産む間隔（0 なら産まない）・hatch かえるまで・eggs 同時に置ける卵、blink 飛び回る間隔（0 なら飛ばない）、sight 視界の上限（0 なら狭めない）。
 * dark: sight 暗闇の視界（灯った燭台 1 つごとに +1）・dimRate ひるんでいないときに受けるダメージの倍率・flinch ひるむターン・exposedRate ひるんでいる間の倍率・interval 燭台を 1 つ消す間隔
 * tide: interval 大波の間隔・radius 波の幅（主人公から何マスまで）・lead 知らせてから来るまでのターン・cross 縦と横の十字・floodLead 満ち潮までのターン・floodPower 倍率・islands 残る島の数・holds しのぐ回数・stun 潮が引いたあと動けないターン。
 * @typedef {Readonly<{ species: string, style: BossStyle, line: string, song: string, awaken?: string, element?: import("./skill-fx.js").Element, gates?: readonly number[], hpRate?: number, might?: number, carpet?: Readonly<{ lit: Readonly<Record<string, string>>, seen: Readonly<Record<string, string>> }>,
 *   interval?: number, range?: number, radius?: number, power?: number, volley?: boolean, swift?: boolean, allyRate?: number, ward?: number,
 *   layers?: number, armorRate?: number, every?: number, lockedEvery?: number, combo?: number, rocks?: number, rockPower?: number, stun?: number, windEvery?: number, push?: number, lead?: number, stormPower?: number,
 *   forms?: readonly string[], hatch?: number, eggs?: number, blink?: number, sight?: number, dimRate?: number, flinch?: number, exposedRate?: number,
 *   cross?: boolean, floodLead?: number, floodPower?: number, islands?: number, holds?: number }>} BossInfo
 */

/**
 * 舞い上がった風のボスの突風（GD 105 章）: holds 主人公がこの回数しのげば降りてくる、shade 柱の風下のしのげるマス数、firstExtra 1 回目だけ知らせてから吹くまでを延ばすターン、
 * insetX・insetY 柱を立てる、壁からの内側（部屋の幅・高さに対する割合）
 */
export const GALE = Object.freeze({ holds: 3, shade: 3, firstExtra: 2, insetX: 0.2, insetY: 0.28 });

/** 突進と一緒に落ちる岩（GD 115 章）: near 落ちる岩のうち主人公のまわりに落とす割合、radius まわりとみなすマス数 */
export const ROCKFALL = Object.freeze({ near: 0.5, radius: 3 });

/** 仲間の手伝い（GD 105 章）: candleRange 灯しに行く燭台までの歩数、walkLimit 柱の陰などを探す歩数の上限 */
export const ALLY_HELP = Object.freeze({ candleRange: 3, walkLimit: 14 });

/** HP の関門（全員共通。最大 HP に対する割合。上から順に） */
export const BOSS_GATES = Object.freeze([2 / 3, 1 / 3]);

/** 進化する HP の割合（GD 57 章）。ここで HP が止まり、次の一撃からまた削れる */
export const AWAKEN_AT = 1 / 2;

/** マユラギアの関門: 半分で羽化（第二形態）、1/4 で女王 */
const MAYU_GATES = Object.freeze([AWAKEN_AT, 1 / 4]);

/** マユラギアの部屋の絨毯（形態が変わっても同じ） */
const GREEN_CARPET = Object.freeze({ lit: Object.freeze({ r: "#2e5a2a", R: "#1e3e1c", q: "#3a6c34", m: "#173014" }), seen: Object.freeze({ r: "#142414", R: "#0e190d", q: "#182b17", m: "#0b160a" }) });
/** ヴィンナギとノクスミの部屋の絨毯（進化しても同じ） */
const BLUE_CARPET = Object.freeze({ lit: Object.freeze({ r: "#1e3c6e", R: "#122a4e", q: "#2a4c84", m: "#10204a" }), seen: Object.freeze({ r: "#121a2c", R: "#0c121f", q: "#161f33", m: "#0b1226" }) });
const SOOT_CARPET = Object.freeze({ lit: Object.freeze({ r: "#3a2a44", R: "#281c30", q: "#4a3656", m: "#1c1224" }), seen: Object.freeze({ r: "#18121c", R: "#110c14", q: "#1d1622", m: "#0c080f" }) });
/** メルゴアの部屋の絨毯（進化しても同じ） */
const TIDE_CARPET = Object.freeze({ lit: Object.freeze({ r: "#17525c", R: "#0e3a44", q: "#216874", m: "#0b2c36" }), seen: Object.freeze({ r: "#0e2228", R: "#09181d", q: "#122a31", m: "#071318" }) });
const MAYU_FORMS = Object.freeze(["mayunonushi2", "mayuqueen"]);

/** @type {readonly BossInfo[]} */
export const BOSSES = Object.freeze([
  Object.freeze({ species: "ooguro", might: 1.8, hpRate: 2.6, style: "armor", song: "ironLord", layers: 4, armorRate: 0.2, every: 3, lockedEvery: 1, power: 2, stun: 2, rocks: 0.15, rockPower: 1, allyRate: 0.25,
    awaken: "ooguro2", line: "我が殻を砕けた者は、まだおらぬ" }),
  // かっこいい: 重い殻を脱ぎ捨てた緋色の騎士。鎧はないが速く、突進は 3 回続く
  Object.freeze({ species: "ooguro2", style: "armor", song: "ironLordRise", element: "fire", layers: 0, armorRate: 1, every: 2, lockedEvery: 1, combo: 3, power: 2, stun: 3, rocks: 0.28, rockPower: 1, allyRate: 0.25,
    line: "殻は捨てた。ここからは、速さで語ろう" }),
  Object.freeze({
    species: "nagihara", might: 1.35, hpRate: 2.8, style: "gale", song: "galeSong", interval: 3, range: 5, radius: 1, power: 2.2, volley: true, swift: true, allyRate: 0.5, windEvery: 4, push: 4, lead: 4, stormPower: 2, stun: 4,
    line: "風の通り道に立つな。……と、言っておいてやろう",
    awaken: "nagihara2", carpet: BLUE_CARPET,
  }),
  // かわいい: 嵐で羽根が全部抜け、まんまるの綿毛に。怒って風をやたらに吹かせるが、押す力は弱い
  Object.freeze({
    species: "nagihara2", style: "gale", song: "galeSongRise", element: "thunder", interval: 2, range: 6, radius: 1, power: 2.2, volley: true, swift: true, allyRate: 0.5, windEvery: 3, push: 3, lead: 3, stormPower: 2, stun: 4,
    line: "み、見たな……！ もう許さないんだからな！", carpet: BLUE_CARPET,
  }),
  Object.freeze({ species: "mayunonushi", might: 1.7, hpRate: 4, style: "brood", song: "deepPulse", forms: MAYU_FORMS, gates: MAYU_GATES, every: 4, hatch: 6, eggs: 3, blink: 0, sight: 0,
    line: "まだ眠っていたいのだ……起こすなら、覚悟せよ", carpet: GREEN_CARPET }),
  Object.freeze({ species: "mayunonushi2", style: "brood", song: "wingSong", element: "spore", forms: MAYU_FORMS, gates: MAYU_GATES, every: 0, hatch: 6, eggs: 3, blink: 3, sight: 0,
    line: "見なさい。これが、夢に見たわたしの羽", carpet: GREEN_CARPET }),
  Object.freeze({ species: "mayuqueen", style: "brood", song: "wingSongRise", element: "light", forms: MAYU_FORMS, gates: MAYU_GATES, every: 6, hatch: 6, eggs: 2, blink: 0, sight: 3,
    line: "ひれ伏しなさい。夜に生まれる者は、すべてわたしの子", carpet: GREEN_CARPET }),
  Object.freeze({
    species: "sumikui", might: 3, hpRate: 3.2, style: "dark", song: "sootDance", interval: 11, sight: 2, dimRate: 0.35, flinch: 6, exposedRate: 1.5,
    line: "灯りはうまい。おまえの灯りも、いただこう",
    awaken: "sumikui2", carpet: SOOT_CARPET,
  }),
  // 怖い: 体じゅうが口になった夜。灯りを早く吸うが、ひるむと前よりもろい
  Object.freeze({
    species: "sumikui2", style: "dark", song: "sootDanceRise", element: "dark", interval: 8, sight: 2, dimRate: 0.35, flinch: 6, exposedRate: 1.8,
    line: "タリナイ……灯リモ、オマエモ、ゼンブ喰ウ", carpet: SOOT_CARPET,
  }),
  Object.freeze({
    species: "mergoa", might: 2.2, hpRate: 3.3, style: "tide", song: "abyssTide", interval: 4, radius: 2, lead: 3, power: 1.5, allyRate: 0.4, floodLead: 5, floodPower: 2, islands: 3, holds: 2, stun: 4,
    line: "沈め。静かな底で、ゆっくり眠るがよい",
    awaken: "mergoa2", carpet: TIDE_CARPET,
  }),
  // 怖い: 光の届かない底の姿。灯りで誘い、波が縦と横から同時に来る
  Object.freeze({
    species: "mergoa2", style: "tide", song: "abyssTideRise", element: "water", interval: 3, radius: 1, lead: 3, cross: true, power: 1.5, allyRate: 0.4, floodLead: 5, floodPower: 2, islands: 2, holds: 2, stun: 4,
    line: "底の底まで来い。光など、わたしの灯ひとつで足りる", carpet: TIDE_CARPET,
  }),
]);

/** 冒険の最初に選ばれうる大ボス（形態が変わったあとの姿は除く） */
export const BOSS_CHOICES = Object.freeze(["ooguro", "nagihara", "mayunonushi", "sumikui", "mergoa"]);

/** 変身の動作確認用。戦闘用の絵・曲は既存のヴィンナギから仮に借りる。 */
export const VINNAGI_TRIAL = Object.freeze({
  playerHp: 999,
  waterPreviewCount: 3,
  hpRate: 0.5,
  quickHpRate: 0.002,
  forms: /** @type {const} */ ([
    { species: "nagihara", name: "ヴィンナギ（氷）", element: "ice", line: "この翼は、まだ凍りつかぬ", atk: 0.9, def: 1.4, spd: 0.65 },
    { species: "nagihara2", name: "ヴィンナギ（炎）", element: "fire", line: "ヴィンナギは 炎の中から よみがえった！", atk: 1.2, def: 0.65, spd: 1.25 },
    { species: "nagihara", name: "ヴィンナギ（氷炎）", element: "thunder", line: "氷と炎が ひとつになった……！", atk: 1.1, def: 1, spd: 1 },
  ]),
});

/** ヴィンナギのリワークの戦闘値（試作用）。 */
export const VINNAGI = Object.freeze({
  ice: Object.freeze({ pillarEvery: 4, pillarLimit: 6, pillarDamage: 10, breathEvery: 3, breathRange: 3, breathPower: 0.9, rearRate: 1.5, freezeTurns: 1 }),
  fire: Object.freeze({ dashEvery: 3, dashRange: 4, dashPower: 1, flameTurns: 3, flameDamage: 13, wingEvery: 2, bumpDamage: 8, waterTurns: 2, waterDefense: 0.6, waterDamage: 0.5 }),
  final: Object.freeze({ openTurns: 2, openDefense: 0.4, burnTurns: 3, burnDamage: 9, auroraEvery: 5, auroraLead: 2, auroraPower: 2.1, rageHp: 0.1 }),
  text: Object.freeze({
    pillar: "床から氷柱がせり出した！",
    shatter: "氷柱が砕け、周りに氷のかけらが飛び散った！",
    breath: "ヴィンナギが凍てつく息を吐いた！",
    freeze: "凍結して動けない！",
    dash: "ヴィンナギが炎の尾を引いて突進した！",
    floorFire: "燃える床から炎が上がった！",
    burn: "やけどがうずいた！",
    wing: "ヴィンナギの羽ばたきが周囲を吹き飛ばした！",
    damp: "水たまりに入ったヴィンナギの守りが下がった！",
    left: "左翼が冷気をはね返した！",
    right: "右翼が炎をはね返した！",
    open: "両翼を打たれ、胸の星が露出した！",
    auroraCross: "氷炎の極光が来る！ 2ターン以内に中央の境目へ！",
    auroraDiagonal: "氷炎の極光が斜めに走る！ 2ターン以内に中央の境目へ！",
    aurora: "氷炎の極光が部屋を貫いた！",
    rage: "ヴィンナギが怒り、1ターンに2回動く！",
  }),
});

/**
 * 種族の大ボスの設定。大ボスでなければ null。
 * @param {string} species
 * @returns {BossInfo | null}
 */
export function bossInfo(species) {
  return BOSSES.find((b) => b.species === species) ?? null;
}

/**
 * 同じ 1 体の大ボスの姿の並び（最初の姿から順に全部。大ボスでない種族は自分だけ）。
 * @param {string} species
 * @returns {readonly string[]}
 */
export function formsOf(species) {
  for (const id of BOSS_CHOICES) {
    const info = bossInfo(id);
    const all = [id, ...(info?.forms ?? []), ...(info?.awaken ? [info.awaken] : [])];
    if (all.includes(species)) return all;
  }
  return [species];
}

/** 戦いの途中のヒント（GD 102 章）: 攻撃の通りにくいままこのターン数たったら出し、そのあとは every ターンごと */
export const BOSS_HINT = Object.freeze({ first: 4, every: 10 });

/** 大ボスのギミックのログと、関門の文字（name はボスの名前） */
export const BOSS_TEXT = Object.freeze({
  /** @param {string} name */
  gateLock: (name) => `${name}の守りが固まった！ このままでは攻撃が通らない。`,
  /** @param {string} name */
  gateOpen: (name) => `${name}の守りが崩れた！ また攻撃が通る。`,
  gateBanner: "守りが固まった",
  openBanner: "守りが崩れた",
  /** 攻撃を通す方法（守りが固まっている間はバーの名前の代わりにも出す。GD 101・102 章） */
  hints: Object.freeze({
    /** @param {number} done 続けてよけた数 @param {number} all */
    armorLocked: (done, all) => (all > 1 ? `守りが固い: 突進を ${all} 回続けてよけよう（${done}/${all}）` : "守りが固い: 突進をよけて壁に当てよう"),
    /** @param {number} left */
    armor: (left) => `鎧が硬い: 突進をよけて壁に当てよう（残り ${left} 層）`,
    /** @param {number} held @param {number} all @param {string} dir 次の突風の向き @param {number} wait 吹くまでのターン */
    gale: (held, all, dir, wait) => `柱の陰で突風をしのごう（${held}/${all}）${dir && `${dir}へ あと ${wait}`}`,
    /** @param {number} held @param {number} all @param {number} wait */
    tide: (held, all, wait) => `赤くない島で満ち潮をしのごう（${held}/${all}）${wait > 0 ? ` あと ${wait}` : ""}`,
    brood: "卵は、かえる前に踏みつぶそう",
    /** @param {boolean} locked @param {number} lit @param {number} all */
    dark: (locked, lit, all) => `${locked ? "守りが固い" : "暗くて通りにくい"}: 燭台を全部灯そう（${lit}/${all}）`,
  }),
  /** @param {string} text */
  hintLog: (text) => `ヒント: ${text}`,
  /** @param {string} name */
  blocked: (name) => `${name}には攻撃が通らない。ギミックを解こう。`,
  /** @param {string} name */
  dashOmen: (name) => `${name}が身を低く構えた。突進の通り道と、岩の落ちる床が光る！`,
  rockfall: "天井が崩れ、岩が降り注いだ！",
  /** @param {string} name @param {number} n 何回目の突進か @param {number} all */
  dashAgain: (name, n, all) => `${name}は壁を蹴って向きを変えた。次の突進が来る！（${n}/${all}）`,
  /** @param {string} name */
  dash: (name) => `${name}が突進した！`,
  /** @param {string} name */
  crash: (name) => `${name}は壁に激突して目を回した！`,
  /** @param {string} name @param {number} left */
  peel: (name, left) => `${name}の鎧がはがれ落ちた！（残り ${left} 層）`,
  /** @param {string} dir */
  windOmen: (dir) => `風向きが変わった……${dir}へ強い風が来る！`,
  /** @param {string} dir */
  windBanner: (dir) => `${dir}へ風が来る`,
  wind: "突風が吹き抜け、押し流された！",
  /** @param {string} name */
  rise: (name) => `${name}は天井へ舞い上がった！ 床から柱がせり出した。`,
  /** @param {string} dir @param {number} lead */
  stormOmen: (dir, lead) => `${lead} ターン後に${dir}へ突風が来る！ 柱の陰に隠れよう。`,
  storm: "天井から突風が吹き下ろした！",
  /** @param {number} n @param {number} all */
  held: (n, all) => `柱の陰で突風をしのいだ！（${n}/${all}）`,
  /** @param {string} name */
  land: (name) => `${name}は力尽きて落ちてきた！ 今なら攻撃が通る。`,
  aloft: "天井の上で、攻撃が届かない。",
  /** @param {string} name @param {string} into */
  form: (name, into) => `${name}の姿が変わる……${into}！`,
  /** @param {string} name */
  egg: (name) => `${name}が卵を産み落とした。`,
  /** @param {string} who */
  crush: (who) => `${who}は卵を踏みつぶした。`,
  /** @param {string} name */
  hatch: (name) => `卵がかえり、${name}が生まれた！`,
  /** @param {string} name */
  flutter: (name) => `${name}は舞い上がり、別の場所へ降りた。`,
  /** @param {string} name */
  flinch: (name) => `燭台がすべて灯った！ ${name}はまぶしさにひるんでいる！`,
  /** @param {string} name */
  blowOut: (name) => `${name}が煤の息を吹いた！ 燭台がすべて消えた。`,
  /** @param {string} name */
  snuffOne: (name) => `${name}が燭台の火を吸い込んだ！ 闇が深くなる。`,
  /** @param {string} name @param {number} lead */
  waveOmen: (name, lead) => `${name}が大波を呼んだ。${lead} ターン後に来る！ 赤いマスから離れよう。`,
  /** @param {string} name */
  wave: (name) => `${name}の大波が部屋を駆け抜けた！`,
  /** @param {number} lead */
  floodOmen: (lead) => `潮が満ちてくる……${lead} ターン後に沈む！ 赤くない島へ急ごう。`,
  flood: "満ち潮が部屋を飲み込んだ！",
  /** @param {number} n @param {number} all */
  floodHeld: (n, all) => `島の上で満ち潮をしのいだ！（${n}/${all}）`,
  /** @param {string} name */
  ebb: (name) => `潮が引き、${name}が打ち上げられた！ 今なら攻撃が通る。`,
  /** 風の向きの名前 */
  dirs: Object.freeze({ n: "北", e: "東", s: "南", w: "西", ne: "北東", se: "南東", sw: "南西", nw: "北西" }),
});
