// 新しい冒険の最初の state を作る（reduce.js から出す）。
import { createRng } from "@kit/rng";
import { ART_RULES } from "../data/hero-arts.js";
import { heroKit } from "../data/heroes.js";
import { PLAYER, SATIETY } from "../data/rules.js";
import { HERO_SKILLS } from "../data/skills.js";
import { playerStats } from "./stats.js";
import { revealFrom } from "./vision.js";
import { emptyEquipment } from "./equipment.js";
import { doorwayOf, enterFloor } from "./floor.js";
import { noAilments } from "./skills.js";
import { addItem } from "./bag.js";
import { withHeroName } from "./hero-name.js";
import { lockClasses } from "./class-lock.js";
import { chooseLevel, startChoice } from "./level-choice.js";
import { joinMate } from "./hero-mate.js";
import { firstSkillChoice } from "./first-skill.js";
import { offerArt } from "./hero-arts.js";

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 新しい冒険を始める。1 階から Lv1 で始めるなら、最初の技を選ぶところから（GD 223 章）。options は開発用（?debug=boss・?debug=theme-<id>）: startFloor の階から、startLevel の Lv で、nearBoss ならボス部屋の入口に立って、theme なら最初の階をその景色にして、midboss ならその中ボスを置き nearMidboss なら中ボスの部屋の入口に立って、boss なら大ボスをその種族にして始める。nushiScale はぬしの出現率の倍率（?debug=nushi）。lord ならそのぬし専用モンスターを置き、住みかの入口に立って始める。
 * @param {number} seed
 * @param {{ startFloor?: number, startLevel?: number, nearBoss?: boolean, theme?: string, midboss?: string, nearMidboss?: boolean, boss?: string, nushiScale?: number, lord?: string, dungeon?: import("../data/dungeons.js").DungeonId, hero?: import("../data/heroes.js").HeroId }} [options] dungeon はダンジョンの種類（開発用ではない。GD 188 章）、hero は主人公（省くと、特性・専用技・弱点のない性能。地図と最初の敵は hero によらない。GD 249 章）
 * @returns {GameState}
 */
export function createGame(seed, options = {}) {
  const rng = createRng(seed);
  const level = options.startLevel ?? PLAYER.startLevel;
  const kit = heroKit(options.hero);
  /** @type {GameState} */
  const state = {
    seed: seed >>> 0, rngState: 0, floor: options.startFloor ?? 1, turn: 0, status: "playing",
    map: { width: 0, height: 0, tiles: [], rooms: [] }, seen: [],
    player: { x: 0, y: 0, level, hp: playerStats(level).hp, exp: 0, satiety: SATIETY.start, regen: 0, equipment: emptyEquipment(), ail: noAilments(), buff: null, skills: kit ? [{ id: kit.skill.id, cd: 0 }] : [] },
    monsters: [], allies: [], offer: null, items: [], inventory: [], recruitBonus: 0, nextId: 1, kills: 0, recruits: 0, log: [],
    events: [], bossRoom: null, bossMet: false, stairsPrompt: false, boost: null, trail: [], skillOffer: null,
    midRoom: null, omen: false, retreat: { streak: 0, turns: 0 }, theme: "", candles: [],
    ...(options.nushiScale ? { nushiScale: options.nushiScale } : {}),
  };
  if (options.dungeon && options.dungeon !== "normal") state.dungeon = options.dungeon; // 通常の冒険の state と途中セーブの形は変えない
  if (options.hero) state.hero = options.hero;
  for (const kind of PLAYER.startItems) addItem(state, kind);
  enterFloor(state, rng, { theme: options.theme, midboss: options.midboss, boss: options.boss, lord: options.lord });
  for (let l = PLAYER.startLevel + 1; l <= level; l++) { // 開発用に高い Lv で始めるとき: 枠が空いていれば先頭のスキル、埋まったらパッシブを選んでいく
    startChoice(state, rng, l);
    const options = state.levelChoice?.options ?? [];
    chooseLevel(state, state.player.skills.length < HERO_SKILLS.max ? 0 : options.findIndex((o) => o.kind === "passive"));
    state.levelChoice = null;
  }
  state.skillOffer = null;
  if (level >= ART_RULES.from) offerArt(state, ART_RULES.to); // 開発用に高い Lv で始めたら、すぐ選べる
  if (level === PLAYER.startLevel && state.floor === 1) state.levelChoice = firstSkillChoice(state.seed, state.hero);
  const near = options.nearBoss ? state.bossRoom : options.nearMidboss ? state.midRoom : options.lord ? state.monsters.find((m) => m.lair)?.lair ?? null : null;
  const door = near ? doorwayOf(state.map, near) : null;
  if (door) {
    state.player.x = door.x;
    state.player.y = door.y;
    state.seen = revealFrom(state.seen, state.map, door);
  }
  if (kit?.mate) joinMate(state, kit.mate);
  state.rngState = rng.getState();
  return state;
}

/**
 * 始める前の冒険を、選んだダンジョンと主人公のものにする（シードと名前、クラスのロックは同じ）。もうその 2 つなら同じ state。
 * @param {GameState} state まだ 1 ターンも進んでいない冒険
 * @param {import("../data/dungeons.js").DungeonId} dungeon
 * @param {import("../data/heroes.js").HeroId} [hero] 省くと、今の主人公を引き継ぐ
 * @returns {GameState}
 */
export function intoDungeon(state, dungeon, hero = state.hero) {
  if ((state.dungeon ?? "normal") === dungeon && state.hero === hero) return state;
  const next = withHeroName(createGame(state.seed, { dungeon, hero }), state.player.name ?? "");
  return state.classLocked ? lockClasses(next) : next;
}
