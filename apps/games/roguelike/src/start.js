// 冒険の始め方: シードの決め方と、開発用の ?debug（GD 22.3・24・25・32 章）。URL を読むだけで、画面には触らない。
import { createGame } from "./core/reduce.js";
import { NUSHI } from "./data/nushi.js";
import { DEBUG_BOSS, FLOORS, SATIETY } from "./data/rules.js";
import { HERO_CHOICES } from "./data/hero-look.js";
import { artState, heroOfArt } from "./debug-art.js";
import { THEMES } from "./data/themes/index.js";
import { UNIQUE_MIDBOSSES } from "./data/midbosses.js";
import { BOSS_CHOICES } from "./data/bosses.js";
import { LORD, LORDS } from "./data/lords.js";

/** @returns {number} */
export function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

/**
 * ?debug=boss: ボス部屋の入口から始める。?debug=theme-<id>: その景色の階から。?debug=midboss-<種族 id>: その中ボスの部屋の入口から。
 * ?debug=boss-<種族 id>: その大ボスで ?debug=boss と同じく。?debug=lord-<種族 id>: そのぬし専用モンスターの住みかの入口から。?debug=elite-<種族 id>: ぬしの巣窟で、その特殊個体の中ボスの部屋の入口から（GD 277 章）。?debug=nushi: ぬしが出やすい。?debug=art-<主人公の id>: その主人公で、大技を選ぶところから（仲間つき。GD 249.5）。?debug=art-<大技の id>: その大技をすぐ出せるところから（専用技のボタンを押す）。?satiety=<数>: 満腹度をその値にして始める（ほかと組み合わせられる。開発時だけ）。どれもハイスコア・図鑑に記録せず、途中セーブも使わない。
 * @param {string} search location.search
 * @returns {{ debug: boolean, hasSeed: boolean, firstSeed: () => number, newGame: (seed: number, hero?: import("./data/hero-look.js").HeroId) => import("./core/reduce.js").GameState }}
 * newGame の hero は前に選んだ主人公（?debug では選ぶ画面を出さず、その主人公で始める。GD 249 章）。firstSeed は ?seed= があればそれ、なければランダム
 */
export function readStart(search) {
  const params = new URLSearchParams(search);
  const debug = params.get("debug") ?? "";
  const after = (/** @type {string} */ head) => (debug.startsWith(head) ? debug.slice(head.length) : null);
  const theme = THEMES.find((t) => t.id === after("theme-")) ?? null;
  const midboss = UNIQUE_MIDBOSSES.find((u) => u.species === (after("midboss-") ?? after("elite-"))) ?? null;
  const boss = BOSS_CHOICES.find((id) => id === after("boss-"));
  const lord = LORDS.find((l) => l.species === after("lord-"));
  const nushi = debug === "nushi";
  const art = after("art-") ?? "";
  const artist = HERO_CHOICES.find((h) => h.id === art)?.id ?? heroOfArt(art);
  const seed = Number.parseInt(params.get("seed") ?? "", 10);
  /** 満腹度の指定（?satiety=7）。開発時だけで、公開用にまとめるときは DEV: の行ごと消える（scripts/lib/site-bundle.js） @type {number | null} */
  let satiety = null;
  DEV: if (/^\d+$/.test(params.get("satiety") ?? "")) satiety = Math.min(SATIETY.max, Number(params.get("satiety")));
  /** @param {import("./core/reduce.js").GameState} state */
  const starve = (state) => (satiety === null ? state : { ...state, player: { ...state.player, satiety } });
  return {
    debug: satiety !== null || debug === "boss" || boss !== undefined || theme !== null || midboss !== null || lord !== undefined || artist !== undefined || nushi,
    hasSeed: params.has("seed"),
    firstSeed: () => (Number.isFinite(seed) ? seed >>> 0 : randomSeed()),
    newGame: (s, hero) => starve(start(s, hero)),
  };
  /** @param {number} s @param {import("./data/hero-look.js").HeroId} [hero] */
  function start(s, hero) {
    if (artist) return artState(s, artist, art);
    if (nushi) return createGame(s, { hero, nushiScale: NUSHI.debugScale });
    if (lord) return createGame(s, { hero, startFloor: LORD.debug.floor, startLevel: LORD.debug.level, lord: lord.species });
    if (theme) return createGame(s, { hero, startFloor: theme.floors[0], theme: theme.id });
    if (midboss) return createGame(s, { hero, startFloor: midboss.floors.min, startLevel: midboss.floors.min + DEBUG_BOSS.midbossLevelBonus, midboss: midboss.species, nearMidboss: true, ...(debug.startsWith("elite-") ? { dungeon: /** @type {const} */ ("nushiDen") } : {}) });
    if (debug === "boss" || boss !== undefined) return createGame(s, { hero, startFloor: FLOORS.last, startLevel: DEBUG_BOSS.level, nearBoss: true, boss });
    return createGame(s, { hero });
  }
}
