// 冒険の始め方: シードの決め方と、開発用の ?debug（GD 22.3・24・25・32 章）。URL を読むだけで、画面には触らない。
import { createRng } from "@kit/rng";
import { createGame } from "./core/reduce.js";
import { NUSHI } from "./data/nushi.js";
import { DEBUG_BOSS, FLOORS } from "./data/rules.js";
import { THEMES } from "./data/themes/index.js";
import { UNIQUE_MIDBOSSES } from "./data/midbosses.js";
import { BOSS_CHOICES, VINNAGI_TRIAL } from "./data/bosses.js";
import { LORD, LORDS } from "./data/lords.js";
import { TRIAL_FORMS } from "./data/trial-art.js";
import { monsterStats } from "./core/monster.js";
import { changeVinnagiTerrain, raiseIce } from "./core/vinnagi-terrain.js";

/** @returns {number} */
export function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

/**
 * ?debug=boss: ボス部屋の入口から始める。?debug=theme-<id>: その景色の階から。?debug=midboss-<種族 id>: その中ボスの部屋の入口から。
 * ?debug=boss-<種族 id>: その大ボスで ?debug=boss と同じく。?debug=lord-<種族 id>: そのぬし専用モンスターの住みかの入口から。?debug=nushi: ぬしが出やすい。どれもハイスコア・図鑑に記録せず、途中セーブも使わない。
 * @param {string} search location.search
 * @returns {{ debug: boolean, direct: boolean, hasSeed: boolean, firstSeed: () => number, newGame: (seed: number) => import("./core/reduce.js").GameState }}
 * firstSeed は ?seed= があればそれ、なければランダム
 */
export function readStart(search) {
  const params = new URLSearchParams(search);
  const debug = params.get("debug") ?? "";
  const after = (/** @type {string} */ head) => (debug.startsWith(head) ? debug.slice(head.length) : null);
  const theme = THEMES.find((t) => t.id === after("theme-")) ?? null;
  const midboss = UNIQUE_MIDBOSSES.find((u) => u.species === after("midboss-")) ?? null;
  const boss = BOSS_CHOICES.find((id) => id === after("boss-"));
  const vinnagi = TRIAL_FORMS.length > 0 && (debug === "boss-vinnagi-rework" || debug === "boss-winragi"); // 公開版には絵がないので入れない
  const lord = LORDS.find((l) => l.species === after("lord-"));
  const nushi = debug === "nushi";
  const seed = Number.parseInt(params.get("seed") ?? "", 10);
  return {
    debug: debug === "boss" || boss !== undefined || vinnagi || theme !== null || midboss !== null || lord !== undefined || nushi,
    direct: vinnagi,
    hasSeed: params.has("seed"),
    firstSeed: () => (Number.isFinite(seed) ? seed >>> 0 : randomSeed()),
    newGame(s) {
      if (nushi) return createGame(s, { nushiScale: NUSHI.debugScale });
      if (lord) return createGame(s, { startFloor: LORD.debug.floor, startLevel: LORD.debug.level, lord: lord.species });
      if (theme) return createGame(s, { startFloor: theme.floors[0], theme: theme.id });
      if (midboss) return createGame(s, { startFloor: midboss.floors.min, startLevel: midboss.floors.min + DEBUG_BOSS.midbossLevelBonus, midboss: midboss.species, nearMidboss: true });
      if (vinnagi) {
        const form = Math.max(0, ["1", "2", "3"].indexOf(params.get("phase") ?? "1"));
        return startVinnagi(s, params.get("quick") === "1", form);
      }
      if (debug === "boss" || boss !== undefined) return createGame(s, { startFloor: FLOORS.last, startLevel: DEBUG_BOSS.level, nearBoss: true, boss });
      return createGame(s);
    },
  };
}

/** @param {number} seed @param {boolean} quick HP を大きく減らし、変身をすぐ試せるようにする @param {number} formIndex 開始形態 */
function startVinnagi(seed, quick, formIndex) {
  const first = VINNAGI_TRIAL.forms[0];
  const form = VINNAGI_TRIAL.forms[formIndex] ?? first;
  const state = createGame(seed, { startFloor: FLOORS.last, startLevel: DEBUG_BOSS.level, nearBoss: true, boss: first.species });
  const boss = state.monsters.find((m) => m.species === first.species);
  if (boss) {
    state.vinnagi = { ice: [], water: [], fire: [] };
    state.player.hp = VINNAGI_TRIAL.playerHp;
    boss.vinnagiForm = formIndex;
    boss.species = form.species;
    boss.facing = "s";
    boss.skills = [];
    boss.name = form.name;
    boss.hpRate = (boss.hpRate ?? 1) * (quick ? VINNAGI_TRIAL.quickHpRate : VINNAGI_TRIAL.hpRate);
    boss.hp = monsterStats(boss).hp;
    if (formIndex === 1) {
      const log = state.log.slice();
      const rng = createRng(state.rngState);
      for (let made = 0; made < VINNAGI_TRIAL.waterPreviewCount; made++) raiseIce(state, rng, boss);
      changeVinnagiTerrain(state, formIndex);
      state.log = log;
      state.events = [];
      state.rngState = rng.getState();
    }
  }
  return state;
}
