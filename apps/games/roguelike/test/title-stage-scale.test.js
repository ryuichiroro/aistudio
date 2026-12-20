import assert from "node:assert/strict";
import { test } from "node:test";
import { monsterPortrait } from "../src/ui/monster-portrait.js";
import { createTitleStage } from "../src/ui/title-stage.js";

class Element {
  /** @param {number} [top] @param {number} [bottom] */
  constructor(top = 0, bottom = 800) {
    this.bounds = { width: 1280, height: 800, top, bottom };
  }
  className = "";
  width = 0;
  height = 0;
  style = /** @type {Record<string, string>} */ ({});
  dataset = /** @type {Record<string, string>} */ ({});
  draws = /** @type {{ image: Element, args: number[] }[]} */ ([]);
  append() {}
  setAttribute() {}
  addEventListener() {}
  getBoundingClientRect() { return this.bounds; }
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

test("タイトルの駒と床の描画倍率は一覧の絵の枠の大きさに左右されない", (t) => {
  const env = /** @type {any} */ (globalThis);
  const { document, window, ResizeObserver, matchMedia } = env;
  /** @type {Element[]} */
  const canvases = [];
  env.document = { createElement: (/** @type {string} */ tag) => {
    const node = new Element();
    if (tag === "canvas") canvases.push(node);
    return node;
  } };
  env.window = { devicePixelRatio: 1 };
  env.ResizeObserver = class { observe() {} };
  env.matchMedia = () => ({ matches: true });
  t.after(() => Object.assign(env, { document, window, ResizeObserver, matchMedia }));

  /** @param {number} listScale */
  function draw(listScale) {
    const portrait = monsterPortrait({ species: "nehori" }, listScale);
    const start = canvases.length;
    const stage = createTitleStage(/** @type {any} */ ({
      brand: new Element(41, 173), menu: new Element(41, 607), lane: new Element(620, 749),
      log: new Element(762, 780), scroll: new Element(), compact: () => false,
    }));
    stage.start(8);
    stage.update("off", "A", 0);
    const [canvas, floor] = canvases.slice(start);
    const actors = canvas.draws.filter(({ image, args }) => args.length === 2 && image.width === image.height);
    return { listWidth: portrait.style.width, tile: floor.draws[0].args[2], heroes: actors.map(({ image }) => image.width) };
  }

  const small = draw(2);
  const large = draw(6);
  assert.notEqual(small.listWidth, large.listWidth);
  assert.equal(small.tile, 40);
  assert.deepEqual(small.heroes, [80, 80]); // 駒は床の 1 マスの 2 倍（actorScale）
  assert.equal(large.tile, small.tile);
  assert.deepEqual(large.heroes, small.heroes);
});
