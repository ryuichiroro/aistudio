import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS } from "@kit/grid";
import { checkSprite, flipX, spriteSize } from "@kit/pixel";
import { HERO_ARTS, HERO_CHOICES, heroArt } from "../src/data/hero-look.js";
import { ITEMS } from "../src/data/items.js";
import { EPIC_GEAR } from "../src/data/epic-gear.js";
import { HERO_FACING } from "../src/data/sprites/index.js";
import { HELD_GEAR } from "../src/data/sprites/held-gear.js";
import { gearLayer, heroImage, heroPortrait } from "../src/ui/hero.js";
import { createBoard } from "../src/ui/board.js";
import { intoDungeon } from "../src/core/new-game.js";
import { createHeroLookStore, createTitle, lastHero } from "../src/input/title.js";
import { createGame } from "../src/core/reduce.js";
import { fromAscii } from "./helpers.js";

const bare = { weapon: null, armor: null, accessory: null };
const frames = /** @type {const} */ ([["idle",0],["idle",1],["walk",0],["walk",1],["attack",0]]);
test("絵のある主人公は、8 方向の全コマが 32×32 で、パレットにない記号がなく、8 方向の絵がすべて違う", () => {
  for (const { id } of HERO_ARTS) {
    const directions = new Set();
    for (const dir of DIRECTIONS) for (const [pose, index] of frames) {
      const art = heroImage(bare, dir, pose, index, id);
      assert.deepEqual(checkSprite(art.rows, art.palette), [], id + " " + dir);
      assert.deepEqual(spriteSize(art.rows), { width: 32, height: 32 });
      if (pose === "idle" && index === 0) directions.add(art.rows.join(""));
    }
    assert.equal(directions.size, 8, id);
  }
});

test("正面の待機は元の絵そのままで、2 コマ目も横にずれない", () => {
  for (const { id, sprite, foldRow } of HERO_ARTS) {
    const [first, second] = [0, 1].map(i => heroImage(bare, "s", "idle", i, id).rows);
    assert.deepEqual(first.map(row => row.replace(/^\.+|\.+$/g, "")), sprite.rows.map(row => row.replace(/^\.+|\.+$/g, "")), id);
    assert.deepEqual(second.slice(1, foldRow + 1), first.slice(0, foldRow), id);
    assert.deepEqual(second.slice(foldRow + 1), first.slice(foldRow + 1), id + " の足元");
  }
});

test("全武器の色と取り付け位置は、32×32 の8方向・全ポーズで維持される", () => {
  for (const { id, weapon, foldRow } of HERO_ARTS) for (const dir of DIRECTIONS) for (const [pose, index] of frames) {
    const { view, flip } = HERO_FACING[dir];
    const front = view === "down" && pose === "idle"; // 正面の待機だけは選択画面の絵から作る
    const hand = front ? weapon.hand : heroArt(id).frame(view, pose, index, true).anchors.hand;
    for (const item of ITEMS.filter(i => i.slot === "weapon")) {
      const layer = gearLayer(HELD_GEAR[item.id], hand);
      const img = heroImage({ ...bare, weapon: item.id }, dir, pose, index, id);
      const rows = flip ? flipX(img.rows) : img.rows;
      layer.rows.forEach((row, dy) => [...row].forEach((k, dx) => {
        if (layer.palette[k] === null) return;
        const x = layer.x + dx + (front ? heroArt(id).shift : 0);
        let y = layer.y + dy;
        if (x < 0 || x >= 32 || y < 0 || y >= 32) return; // 大きな武器の先は枠の端で切れる
        if (front && index === 1) { // 体が 1 ドット沈むコマ。foldRow 行目は足元との境目で消える
          if (y === foldRow) return;
          if (y < foldRow) y++;
        }
        assert.equal(img.palette[rows[y]?.[x]], layer.palette[k], [id, dir, pose, index, item.id, x, y].join(" "));
      }));
    }
  }
});

test("全武器に 32×32 用の手持ちの絵があり、正面の待機と歩きで持つ位置と向きが変わらない", () => {
  for (const item of ITEMS.filter(i => i.slot === "weapon")) {
    const held = HELD_GEAR[item.id];
    assert.ok(held, item.id);
    for (const [name, p] of Object.entries(held.poses)) assert.deepEqual(checkSprite(p.rows, held.palette), [], item.id + "." + name);
    for (const { id } of HERO_ARTS) {
      const hands = /** @type {const} */ (["idle", "walk"]).map(pose => heroImage({ ...bare, weapon: item.id }, "s", pose, 0, id).anchors.hand);
      assert.equal(hands[0].x, hands[1].x, id + " " + item.id);
      assert.ok(Math.abs(hands[0].y - hands[1].y) <= 1, id + " " + item.id);
    }
  }
});

test("武器以外の装備を付け替えても、盤面とステータスの主人公の絵が変わらない", () => {
  const nonWeapons = ITEMS.filter(it => it.slot && it.slot !== "weapon");
  for (const { id, sprite } of HERO_ARTS) {
    const armed = { ...bare, weapon: "dagger" };
    assert.equal(heroPortrait(bare, id), sprite);
    assert.notDeepEqual(heroPortrait(armed, id).rows, sprite.rows);
    for (const equipment of [bare, armed]) for (const it of nonWeapons) {
      const switched = { ...equipment, [it.slot]: it.id };
      assert.deepEqual(heroPortrait(switched, id), heroPortrait(equipment, id), it.id);
      for (const dir of DIRECTIONS) for (const [pose, index] of frames) {
        assert.equal(heroImage(switched, dir, pose, index, id), heroImage(equipment, dir, pose, index, id), it.id);
      }
    }
  }
});

test("武器と武器以外のエピック装備は盤面に赤いオーラを出す", t => {
  const aura = EPIC_GEAR.wornAura;
  const fills = [];
  const ctx = new Proxy({
    createRadialGradient() {
      return { color: "", addColorStop(at, color) { if (at === 0) this.color = color; } };
    },
    fillRect() {
      if (this.fillStyle?.color === aura.color) fills.push("glow");
      if (this.fillStyle === aura.moteColor) fills.push("mote");
    },
  }, { get: (obj, key) => Reflect.get(obj, key) ?? (() => {}) });
  const globals = {
    document: { createElement: () => ({ style: {}, dataset: {}, clientWidth: 192, clientHeight: 192, append() {}, addEventListener() {}, getContext: () => ctx }) },
    window: { devicePixelRatio: 1 },
    ResizeObserver: class { observe() {} },
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  const board = createBoard(() => {});
  const state = fromAscii(["#####", "#...#", "#.@.#", "#...#", "#####"]);
  board.draw(state, 0, null, "s");
  assert.deepEqual(fills, []);
  for (const slot of ["weapon", "armor", "accessory"]) {
    const epic = ITEMS.find(it => it.slot === slot && it.rarity === "epic");
    assert.ok(epic, slot);
    fills.length = 0;
    const equipment = { ...bare, [slot]: epic.id };
    board.draw({ ...state, player: { ...state.player, equipment } }, 0, null, "s");
    assert.deepEqual(fills, ["glow", ...Array(aura.motes.count).fill("mote")], slot);
  }
});

test("見た目は冒険の主人公に合わせ、名前を変えても変わらない。選んだ主人公を覚えるのは出発したときだけ", () => {
  const storage = new Map();
  const looks = createHeroLookStore({getItem:k=>storage.get(k) ?? null,setItem:(k,v)=>storage.set(k,v)});
  assert.equal(lastHero(looks),"A");
  looks.save("B");
  let state = createGame(11); // 主人公の id のない前の冒険
  const prev = state;
  const view = { started:false,resumable:true,naming:null,heroName:null,lastRank:-1,facing:"s" };
  /** @type {any} */
  let start = null;
  const title = createTitle({
    view, looks, names:{load:()=>"ギン",save:()=>{}},state:()=>state,setState:s=>{state=s;},
    fresh:()=>createGame(12,{hero:lastHero(looks)}),discard:()=>{},keep:()=>{},redraw:()=>{},onBegin:()=>{},
    beforeNew: begin => { start = begin; return true; },
  });
  title.restart();
  assert.equal(view.naming,null,"名前が決まっていれば聞かない");
  assert.equal(start(() => null),false,"出発できなかった");
  assert.deepEqual([state === prev, view.heroLook, looks.load()],[true,"B","B"]);
  title.confirm();
  title.rename();
  title.name("ハク");
  assert.deepEqual([view.heroLook, looks.load(), state.hero, state.seed],["B","B",undefined,11]);
  title.confirm();
  title.restart();
  assert.equal(start(fresh => intoDungeon(fresh,"normal","A")),true);
  assert.deepEqual([view.heroLook, looks.load(), state.hero],["A","A","A"]);
  const [key] = storage.keys();
  storage.set(key, storage.get(key).replace('"A"', '"Z"'));
  assert.equal(looks.load(), null, "選べない主人公は受け付けない");
  storage.set(key, "broken");
  assert.equal(looks.load(),null);
});
