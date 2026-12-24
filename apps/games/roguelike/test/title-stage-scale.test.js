import assert from "node:assert/strict";
import { test } from "node:test";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { TITLE_WALK } from "../src/data/title.js";
import { runCellPx } from "../src/ui/layout.js";
import { monsterPortrait } from "../src/ui/monster-portrait.js";
import { createTitleStage } from "../src/ui/title-stage.js";

class Element {
  className = "";
  width = 0;
  height = 0;
  style = /** @type {Record<string, string>} */ ({});
  dataset = /** @type {Record<string, string>} */ ({});
  draws = /** @type {{ image: Element, args: number[] }[]} */ ([]);
  append() {}
  setAttribute() {}
  addEventListener() {}
  clientWidth = 1280;
  clientHeight = 800;
  getContext() {
    const noop = () => {};
    return {
      canvas: this, setTransform: noop, clearRect: noop, fillRect: noop,
      save: noop, restore: noop, translate: noop, beginPath: noop, closePath: noop, ellipse: noop, arc: noop,
      moveTo: noop, lineTo: noop, fill: noop, stroke: noop, createRadialGradient: () => ({ addColorStop: noop }),
      /** @param {Element} image @param {...number} args */
      drawImage: (image, ...args) => { this.draws.push({ image, args }); },
    };
  }
}

test("タイトルの駒と床は冒険中の盤面と同じ大きさで、一覧の絵の枠の大きさに左右されない", (t) => {
  const env = /** @type {any} */ (globalThis);
  const { document, window, matchMedia } = env;
  /** @type {Element[]} */
  const canvases = [];
  env.document = { createElement: (/** @type {string} */ tag) => {
    const node = new Element();
    if (tag === "canvas") canvases.push(node);
    return node;
  } };
  env.window = { devicePixelRatio: 1 };
  env.matchMedia = () => ({ matches: true });
  t.after(() => Object.assign(env, { document, window, matchMedia }));

  /** @param {number} listScale */
  function draw(listScale) {
    const portrait = monsterPortrait({ species: "nehori" }, listScale);
    const start = canvases.length;
    const stage = createTitleStage();
    stage.start(8);
    stage.update("off", "A", 0);
    const [canvas, floor] = canvases.slice(start);
    const actors = canvas.draws.filter(({ image, args }) => args.length === 2 && image.width === image.height);
    return { listWidth: portrait.style.width, tile: floor.draws[0].args[2], heroes: actors.map(({ image }) => image.width) };
  }

  const small = draw(2);
  const large = draw(6);
  assert.notEqual(small.listWidth, large.listWidth);
  const cell = runCellPx(1280, 800, 1);
  assert.equal(small.tile, cell);
  assert.deepEqual(small.heroes, Array(HERO_CHOICES.length * TITLE_WALK.perHero).fill(cell));
  assert.equal(large.tile, small.tile);
  assert.deepEqual(large.heroes, small.heroes);
});
