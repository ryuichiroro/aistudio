// ゲームの状態遷移。純粋関数: 入力 state を変えず、同じ state と action からは同じ結果を返す。
import { currentChoice } from "./choices.js";
import { heroName } from "./hero-name.js";
import { createRng } from "@kit/rng";
import { isDir, step } from "@kit/grid";
import { TILE } from "../data/dungeon.js";
import { FLOORS } from "../data/rules.js";
import { canMove, tileAt } from "./map.js";
import { heroStrike } from "./enchant.js";
import { setTactic } from "./tactics.js";
import { playTurn } from "./turn.js";
import { allyIndexAt, monsterIndexAt, stairsSealed } from "./units.js";
import { answerOffer, canAnswer, farewell } from "./allies.js";
import { canEquip, equip, unequip, wearerOf } from "./equipment.js";
import { eatAlly } from "./eat.js"; import { canMerge, fuseAction, mergeWith } from "./fuse.js";
import { enterFloor } from "./floor.js";
import { pushLog } from "./log.js";
import { MESSAGES } from "../data/messages.js";
import { answerLearn } from "./skills.js";
import { chooseLevel } from "./level-choice.js"; import { applyAllot, canApply } from "./allot.js";
import { answerAllyPick, canAnswerPick } from "./ally-class.js";
import { createGame } from "./new-game.js";
import { heroSkillTargets, useHeroSkill } from "./hero-skills.js";
import { skillById } from "../data/skills.js";
import { canDrop, canPickUp, canUse, dropItem, isQuick, noticeFoot, pickUp, pickUpOnMove, useItem } from "./items.js";
import { useBlocked } from "./revive.js";
import { canSwap, canWear, FOOT_INDEX, footInBag, swapItem, wearItem } from "./footing.js";
import { attackDir } from "./command.js";
import { answerBossOffer } from "./boss-recruit.js";
import { copyState } from "./copy.js";
import { reveal } from "./midboss-guard.js";
import { rest, restAllowed } from "./rest.js";
import { warpBlocked, warpToWaypoint } from "./waypoints.js";
import { breakIce, canBreakIce } from "./vinnagi-terrain.js";
import { isVinnagiFrozen, stopForVinnagiFreeze } from "./vinnagi-combat.js";
export { createGame };
/** @typedef {import("@kit/grid").Point} Point @typedef {import("@kit/grid").Dir} Dir */
/**
 * プレイヤー。
 * @typedef {object} Player
 * @property {number} x
 * @property {number} y
 * @property {number} level
 * @property {number} hp
 * @property {number} exp 累計経験値
 * @property {number} satiety 満腹度
 * @property {number} regen 自然回復の端数（REGEN.fullTurns たまると HP +1）
 * @property {import("./equipment.js").Equipment} equipment 装備（P9 で使う）
 * @property {import("./skills.js").Ailments} ail 敵のスキルによる状態異常（GD 16 章）
 * @property {import("./skills.js").Buff | null} buff 仲間のスキルによる能力アップ
 * @property {import("./skills.js").SkillSlot[]} skills 主人公のスキル（最大 HERO_SKILLS.max。GD 21 章）
 * @property {number} [luckUp] レベルアップで運が余分に伸びた分（GD 60 章）
 * @property {import("./allot.js").Allot} [allot] 能力ポイントを振った数（GD 172 章）
 * @property {string} [name] 決めた名前（GD 58 章。なければ「あなた」）
 * @property {import("./hero-synergy.js").Flow} [flow] 技のつながり（技つなぎ・癒やしの高ぶり。GD 165 章）
 * @property {string[]} [passives] 身につけたパッシブの id（重ねた分だけ並ぶ。GD 47 章）
 */
/**
 * JSON にできるゲーム状態。
 * @typedef {object} GameState
 * @property {import("./choices.js").ClassPick[]} [classQueue]
 * @property {import("./allies.js").Offer[]} [offerQueue]
 * @property {number} seed 冒険のシード
 * @property {string} [adventureId] 結果を重複登録しないための冒険の識別子（GD 12.2）
 * @property {import("../data/dungeons.js").DungeonId} [dungeon] ダンジョンの種類（通常なら無い。GD 188 章）
 * @property {number} rngState 乱数の状態（@kit/rng）
 * @property {number} floor 階
 * @property {number} turn 経過ターン
 * @property {"playing" | "dead" | "cleared"} status
 * @property {import("./dungeon.js").DungeonMap} map 階段は tiles の TILE.stairs
 * @property {number[]} seen 既知マップ（行優先、1 = 見たことがある）
 * @property {Player} player
 * @property {import("./monster.js").Monster[]} monsters 敵（出現順）
 * @property {import("./monster.js").Ally[]} allies 仲間（加わった順、最大 RECRUIT.maxAllies）
 * @property {import("./allies.js").Offer | null} offer 仲間に加わりたがっている個体（返事待ち。その間はほかの行動をしない）
 * @property {import("./allies.js").Offer | null} [bossOffer] 倒した大ボスの申し出（クリアしたあとの返事待ち。GD 184 章）と、出した回数 bossOffers、受けた持ち帰り候補 bossMate
 * @property {number} [bossOffers]
 * @property {import("./monster.js").Ally} [bossMate]
 * @property {import("./items.js").FloorItem[]} items 床のアイテム
 * @property {string[]} inventory 持ち物の枠（アイテム id、拾った順）
 * @property {number[]} [counts] 枠ごとの個数（GD 109 章。bag.js で読み書きする）
 * @property {number} recruitBonus この階の仲間率の加算（招き笛。P4 で使う）
 * @property {number} [nushiLure] この階でぬしの出現率に掛ける倍率（主寄せの香炉。階に入ると 1。GD 32 章）
 * @property {import("./midboss-guard.js").Mark[]} [marks] 中ボスが床に出した糸と花の芽（GD 34 章。階に入ると消える）
 * @property {number} [nushiScale] 開発用（?debug=nushi）にぬしの出現率に掛ける倍率（冒険の間ずっと）
 * @property {import("./waypoints.js").Waypoint[]} [waypoints] この階の道しるべ（GD 53 章）
 * @property {import("@kit/grid").Point[]} [chests] この階の、まだ開けていない宝箱（GD 108 章）
 * @property {import("@kit/grid").Point[]} [shrines] この階の、まだ触れていない授けの石（探索で手に入るパッシブ。GD 158 章）
 * @property {GameState | null} [checkpoint] 最後に触れた道しるべでの冒険（倒れたときに 1 度だけ戻る。GD 96 章）。まだ触れていなければ無く、やり直したあとは null
 * @property {import("./graves.js").Grave[]} [graves] この階の仲間の墓（GD 43 章。階に入ると消える）
 * @property {import("./monster.js").Ally | null} [fallen] いちばん最後に倒れた仲間（帰り鈴で呼び戻す。GD 40 章）
 * @property {import("./monster.js").Ally[]} [lost] 戦いで倒れて、まだ戻っていない仲間（道しるべでよみがえらせる。GD 59 章）
 * @property {boolean} [charm] なつき団子が効いているか（次に倒した普通の敵が必ず仲間になりたがる）
 * @property {number} nextId 次に出すモンスターの id
 * @property {number} kills 倒した数 @property {number} recruits 仲間にした数
 * @property {number} [fuseUp] 実績で増えた、合成 1 回の上がり幅（GD 193 章） @property {string} [heroTitle] 実績で付いた主人公の称号（GD 194 章） @property {number} [allyRate] 実績で付いた、仲間全員の攻撃・防御の倍率（GD 195 章）
 * @property {number} [bossUnlock] 実績で解放した追加モンスターの弾（GD 205 章）
 * @property {string[]} log 古い順
 * @property {boolean} [quiet] true ならログを残さない（画面のない自動プレイ用。遊びの結果は変わらない）
 * @property {import("./log.js").GameEvent[]} events 直前の reduce で起きた事実（演出の材料。reduce のたびに作り直す）
 * @property {import("./dungeon.js").Room | null} bossRoom ボスのいる部屋（最後の階だけ）
 * @property {import("./vinnagi-terrain.js").VinnagiTerrain} [vinnagi] リワーク試遊用の地形
 * @property {boolean} bossMet ボス部屋に入ったか（入ったときの台詞は 1 回だけ）
 * @property {import("./dungeon.js").Room | null} midRoom 中ボスのいる部屋（階段の部屋。中ボスがいない階は null）と、その予兆を出したか omen（GD 26.5）
 * @property {boolean} omen
 * @property {import("./tactics.js").Retreat} retreat 主人公が敵から遠ざかった連続の数と撤退モードの残り（GD 26.6）
 * @property {number} [stuck] 仲間が誰も敵に近づけないターンが続いた数（GD 39 章）
 * @property {number} [tankSwapTurn] タンクが仲間と位置を交換した直近のターン
 * @property {boolean} stairsPrompt 階段に乗った直後の確認（進む / とどまる）を出しているか
 * @property {import("./buffs.js").Boost | null} boost 奮い立ち（残りターンと攻撃の倍率。自分と仲間に効く）
 * @property {import("./skills.js").SkillOffer | null} skillOffer 枠が埋まった主人公か仲間が新しいスキルを覚えようとしている（返事待ち）
 * @property {import("./level-choice.js").LevelChoice | null} [levelChoice] レベルアップで選ぶのを待っている選択肢（GD 47 章）
 * @property {import("./ally-class.js").AllyPick | null} [allyPick] 仲間のクラスかスキルを選ぶのを待っている（GD 157 章）
 * @property {string} theme この階の景色の id（data/themes。GD 22.2）
 * @property {number} [look] この階の景色の見た目違い（0 はもとの色。data/themes の themeKey）
 * @property {string[]} [pastThemes] この冒険で出た景色の id（同じ景色を二度出さない）
 * @property {Record<string, number>} [spawned] 種族 id → 出た数（多いほど次に出にくい。前の階の分は減らして持ち越す。GD 146 章）
 * @property {import("./boss-ai.js").Candle[]} candles ボス部屋の燭台（燭台のボスの階だけ。ほかは空。GD 25 章）
 * @property {Point[]} trail プレイヤーが通った跡（新しい順、最大 ALLY_MOVE.trailLength マス。階に入ると空）
 */
/**
 * @typedef {{ type: "move", dir: Dir, pickup?: boolean, bump?: boolean }
 *   | { type: "wait" }
 *   | { type: "descend" }
 *   | { type: "use", index: number, dir?: Dir, target?: "player" | number }
 *   | { type: "pickup", free?: boolean } | { type: "drop", index: number } | { type: "swap", give: import("./footing.js").SwapGive } | { type: "wear", target?: "player" | number }
 *   | { type: "equip", index: number, target: "player" | number }
 *   | { type: "unequip", target: "player" | number, slot: import("./equipment.js").EquipSlot }
 *   | { type: "attack", id: number } | { type: "attack", dir: Dir }
 *   | { type: "recruit", accept: boolean, replace?: number, plan?: import("./fuse.js").FusePlan }
 *   | { type: "farewell", id: number } | { type: "eat", id: number } | import("./fuse.js").FuseAction
 *   | { type: "stay" }
 *   | { type: "learn", forget: number | null } | { type: "choose", index: number } | { type: "allot", points: import("./allot.js").Allot } | { type: "allyPick", index: number | null }
 *   | { type: "skillToggle", id: number } | { type: "tactic", id: number | null, tactic: import("../data/rules.js").Tactic }
 *   | { type: "skill", slot: number, dir?: Dir, target?: "player" | number }
 *   | { type: "warp", index: number }
 *   | { type: "rest", ally?: number }
 *   | { type: "restart", seed: number }} Action
 * move は乗った先のアイテムを自動で拾う（pickup: false なら拾わずにログで知らせる。GD 35.5）。敵のいるマスへの move は攻撃になる（bump: false なら何も起きず、ターンも使わない。GD 35.4）。
 * pickup は 1 ターン使う（free: true ならターンを使わない。乗った直後の確認で拾うとき。GD 35.5）。swap は足元のアイテムと手放すものを入れ替える（1 ターン。GD 26.3）。wear は足元の装備品を主人公がその場で装備する（ターンを使わない。GD 42 章）。
 * descend は階段の上でだけ、attack は id なら隣の見えている敵にだけ、dir ならその向きの隣へ（敵がいなければログだけでターンを使わない）、recruit は申し出があるときだけ（そのときはほかの行動は無効）、restart は冒険が終わったあとだけ有効。
 * recruit で満員のときに加えるなら replace（素材にする仲間の id）が要る。plan は受け継ぐ個体値とスキル（GD 177 章。なければ合成値だけ）。
 * use は index が FOOT_INDEX なら足元のアイテム。投げるアイテムなら dir が要り、装備品には使えない（equip で着ける）。use と skill の target は使う相手（1 人を回復するものなど。省けば主人公。GD 45 章）。equip / unequip はターンを使わない（GD 44 章。外せないときはログだけ）。
 * warp は灯した index 番目の道しるべへ仲間ごと飛ぶ（1 ターン。飛べないときは理由をログに出すだけ。GD 53 章）。
 * rest は加護の残った道しるべの上で、みんなの HP を回復する。ally があれば、倒れたその id の仲間をよみがえらせる（1 ターン。GD 59 章）。
 * learn は仲間がスキルを覚えようとしているときだけ（そのときはほかの行動は無効。forget 番目を忘れて覚える、null なら覚えない）。skillToggle は id の仲間の「スキルを使う」を切り替える。tactic は id の仲間（null なら全員）の作戦を変える。どれもターンを使わない。
 * プレイヤーが眠っている間は、ターンを使う行動はどれも眠ったまま 1 ターン過ぎる。足止め中の移動（攻撃でないもの）は動けずに 1 ターン過ぎる。
 * skill は主人公の slot 番目のスキルを使う（1 ターン）。向きが要るスキルは dir が要る。クールタイム中は無効、届く相手がいなければログだけでターンを使わない。
 * descend は中ボスがいる間（階段の封印中）はログを出すだけでターンを使わない。stay は階段の確認を閉じる（ターンを使わない）。確認中にほかの行動をすると、確認を閉じてからその行動をする
 */
/** プレイヤーが眠っていると、眠ったまま 1 ターン過ぎる行動 @type {readonly Action["type"][]} */
const TURN_ACTIONS = Object.freeze(["move", "wait", "use", "attack", "pickup", "drop", "skill", "swap", "eat", "warp", "rest"]);
/**
 * ターンを使わずに変える（敵も仲間も動かず、乱数も進まない）。
 * @param {GameState} state
 * @param {(draft: GameState) => void} change
 * @returns {GameState}
 */
function instant(state, change) {
  const draft = copyState(state);
  change(draft);
  return draft;
}
/**
 * action を適用した次の状態。行えない action や不明な action は同じ state をそのまま返す（ターンを消費しない）。
 * @param {GameState} state
 * @param {Action} action
 * @returns {GameState}
 */
export function reduce(state, action) {
  if (state.status !== "playing") {
    if (action.type === "recruit" && state.bossOffer) return answerBossOffer(state, action.accept === true); // GD 184 章
    return action.type === "restart" && Number.isFinite(action.seed) ? createGame(action.seed) : state;
  }
  if (action.type === "allot") return canApply(state.player, action.points) ? instant(state, (draft) => applyAllot(draft, action.points)) : state; // レベルアップの選択より先でもよい（GD 172 章）
  const choice = currentChoice(state);
  if (choice === "learn") {
    if (action.type !== "learn") return state;
    return instant(state, (draft) => answerLearn(draft, action.forget));
  }
  if (choice === "allyPick") return action.type === "allyPick" && canAnswerPick(state, action.index) ? instant(state, (draft) => answerAllyPick(draft, action.index)) : state; // GD 157 章
  if (choice === "choose") { // レベルアップの選択肢を選ぶまで、ほかの行動は無効（GD 47 章）
    if (action.type !== "choose" || !state.levelChoice?.options[action.index]) return state;
    return instant(state, (draft) => chooseLevel(draft, action.index));
  }
  if (choice === "recruit") {
    if (action.type === "fuse") return fuseAction(state, action); // 申し出の個体を仲間に合成する（GD 176 章）
    if (action.type !== "recruit" || !canAnswer(state, action.accept === true, action.replace) || !canMerge(state, action.replace, action.plan)) return state;
    const draft = copyState(state);
    answerOffer(draft, action.accept === true, action.replace, mergeWith(action.plan, draft.fuseUp));
    return draft;
  }
  if (state.stairsPrompt && action.type !== "descend") {
    const closed = { ...state, stairsPrompt: false, events: [] };
    if (action.type === "stay") return closed;
    const next = reduce(closed, action);
    return next === closed ? state : next;
  }
  if (action.type === "pickup" && action.free) {
    return canPickUp(state) ? instant(state, pickUp) : state;
  }
  if (isVinnagiFrozen(state.player, state.turn) && TURN_ACTIONS.includes(action.type)) {
    return playTurn(state, (draft) => { stopForVinnagiFreeze(draft, draft.player); });
  }
  if (state.player.ail.sleep > 0 && TURN_ACTIONS.includes(action.type)) {
    return playTurn(state, (draft) => { draft.player.ail.sleep -= 1; pushLog(draft, MESSAGES.asleep(heroName(draft))); });
  }
  switch (action.type) {
    case "move": {
      if (!isDir(action.dir)) return state;
      const to = step(state.player, action.dir);
      if (action.bump !== false && canBreakIce(state, state.player, to)) return playTurn(state, (draft, rng) => { breakIce(draft, rng, draft.player, to); });
      if (!canMove(state.map, state.player, action.dir)) return state;
      const index = monsterIndexAt(state, to);
      const allyIndex = allyIndexAt(state, to);
      if (index >= 0 && action.bump === false) {
        if (!state.monsters[index].disguised) return state;
        return playTurn(state, (draft) => reveal(draft, draft.monsters[index])); // アイテムだと思って踏み込んだ（GD 35.3）
      }
      if (index >= 0) return playTurn(state, (draft, rng) => heroStrike(draft, rng, index));
      if (state.player.ail.bind > 0) return playTurn(state, (draft) => pushLog(draft, MESSAGES.bound(heroName(draft))));
      return playTurn(state, (draft) => {
        if (allyIndex >= 0) { draft.allies[allyIndex].x = draft.player.x; draft.allies[allyIndex].y = draft.player.y; }
        draft.player.x = to.x;
        draft.player.y = to.y;
        if (action.pickup === false) noticeFoot(draft);
        else pickUpOnMove(draft);
        draft.stairsPrompt = tileAt(draft.map, to) === TILE.stairs && draft.floor < FLOORS.last;
      });
    }
    case "attack": {
      const dir = "id" in action ? attackDir(state, action.id) : isDir(action.dir) ? action.dir : null;
      if (!dir) return state;
      const to = step(state.player, dir);
      if (canBreakIce(state, state.player, to)) return playTurn(state, (draft, rng) => { breakIce(draft, rng, draft.player, to); });
      const index = canMove(state.map, state.player, dir) ? monsterIndexAt(state, to) : -1;
      if (index >= 0) return playTurn(state, (draft, rng) => heroStrike(draft, rng, index));
      const draft = copyState(state);
      pushLog(draft, MESSAGES.attackNobody);
      return draft;
    }
    case "wait": return playTurn(state, () => {});
    case "skill": {
      const targets = heroSkillTargets(state, action.slot, action.dir, action.target);
      if (!targets) return state;
      if (targets.length === 0) {
        const draft = copyState(state);
        pushLog(draft, MESSAGES.skillNoTarget(skillById(state.player.skills[action.slot].id).name));
        return draft;
      }
      return playTurn(state, (draft, rng) => useHeroSkill(draft, rng, action.slot, action.dir, action.target));
    }
    case "use": { // FOOT_INDEX なら足元のアイテムをその場で使う（GD 156 章）
      const held = action.index === FOOT_INDEX ? footInBag(state) : { state, index: action.index };
      if (!held) return state;
      const { state: bag, index } = held, blocked = useBlocked(bag, index);
      if (blocked) return instant(state, (draft) => pushLog(draft, blocked)); // 使えない理由をログで知らせるだけ（ターンもアイテムも使わない）
      if (!canUse(bag, index, action.dir, action.target)) return state;
      if (isQuick(bag, index)) return instant(bag, (draft) => useItem(draft, createRng(draft.rngState), index));
      return playTurn(bag, (draft, rng) => useItem(draft, rng, index, action.dir, action.target));
    }
    case "pickup": return canPickUp(state) ? playTurn(state, pickUp) : state;
    case "swap":
      return canSwap(state, action.give) ? playTurn(state, (draft) => swapItem(draft, action.give)) : state;
    case "wear":
      return canWear(state, action.target) ? instant(state, (draft) => wearItem(draft, action.target)) : state;
    case "drop":
      return canDrop(state, action.index) ? playTurn(state, (draft) => dropItem(draft, action.index)) : state;
    case "equip":
      return canEquip(state, action.index, action.target) ? instant(state, (draft) => equip(draft, action.index, action.target)) : state;
    case "unequip": {
      const unit = wearerOf(state, action.target);
      if (!unit || !unit.equipment[action.slot]) return state;
      return instant(state, (draft) => { unequip(draft, action.target, action.slot); }); // いっぱいで外せなければログだけ
    }
    case "skillToggle": {
      const i = state.allies.findIndex((a) => a.id === action.id);
      return i < 0 ? state : instant(state, (draft) => { draft.allies[i].useSkills = !draft.allies[i].useSkills; });
    }
    case "tactic": return setTactic(state, action.id, action.tactic);
    case "farewell": {
      if (!state.allies.some((a) => a.id === action.id)) return state;
      return instant(state, (draft) => farewell(draft, action.id));
    }
    case "fuse": return fuseAction(state, action);
    case "eat": return state.allies.some((a) => a.id === action.id) ? playTurn(state, (draft, rng) => eatAlly(draft, rng, action.id)) : state;
    case "warp": {
      const why = warpBlocked(state, action.index);
      return why ? instant(state, (draft) => pushLog(draft, why)) : playTurn(state, (draft) => warpToWaypoint(draft, action.index));
    }
    case "rest":
      return restAllowed(state, action.ally) ? playTurn(state, (draft) => rest(draft, action.ally)) : state;
    case "descend": {
      if (tileAt(state.map, state.player) !== TILE.stairs || state.floor >= FLOORS.last) return state;
      if (stairsSealed(state)) { // 中ボスが生きている: ログで知らせるだけ（ターンを使わない）
        const sealed = copyState(state);
        sealed.stairsPrompt = false;
        pushLog(sealed, MESSAGES.stairsSealed);
        return sealed;
      }
      const draft = copyState(state);
      const rng = createRng(state.rngState);
      draft.floor += 1;
      enterFloor(draft, rng);
      draft.rngState = rng.getState();
      return draft;
    }
    default:
      return state;
  }
}
