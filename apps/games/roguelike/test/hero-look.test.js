import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS } from "@kit/grid";
import { checkSprite, flipX, spriteSize } from "@kit/pixel";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { ITEMS } from "../src/data/items.js";
import { HERO_FACING, SPRITE_SIZE, WORN_GEAR } from "../src/data/sprites/index.js";
import { heroPixelArt, HERO_BOARD_SIZE } from "../src/data/sprites/hero-pixel.js";
import { heroImage, gearLayer } from "../src/ui/hero.js";
import { createHeroLookStore, createTitle } from "../src/input/title.js";
import { createGame } from "../src/core/reduce.js";

const bare = { weapon: null, armor: null, accessory: null };
const frames = /** @type {const} */ ([["idle",0],["idle",1],["walk",0],["walk",1],["attack",0]]);
test("A・Bの全方向・全コマは16×24、16色以内で、外周に暗い1ドットの輪郭がある", () => {
  assert.deepEqual(HERO_BOARD_SIZE, { width: SPRITE_SIZE, height: 24 });
  for (const {id, sprite} of HERO_CHOICES) for (const d of DIRECTIONS) for (const [pose,index] of frames) {
    const img = heroImage(bare,d,pose,index,id);
    assert.deepEqual(checkSprite(img.rows,img.palette), []);
    assert.deepEqual(spriteSize(img.rows), HERO_BOARD_SIZE);
    assert.deepEqual(spriteSize(sprite.rows), { width:32,height:32 });
    const colors = new Set(Object.values(img.palette).filter(color => color !== null));
    assert.ok(colors.size <= 16, [id,d,pose,index,colors.size].join(" "));
    assert.equal(img.palette.k, "#0d0d14");
    img.rows.forEach((row, y) => [...row].forEach((dot, x) => {
      if (dot === "." || dot === "k") return;
      assert.ok([row[x - 1], row[x + 1], img.rows[y - 1]?.[x], img.rows[y + 1]?.[x]].every(
        adjacent => adjacent && adjacent !== "."
      ), [id,d,pose,index,x,y].join(" "));
    }));
    assert.equal(heroImage(bare,d,pose,index,id),img);
  }
  for (const { id } of HERO_CHOICES) for (const dir of DIRECTIONS) for (const pose of ["idle", "walk"]) {
    assert.notDeepEqual(heroImage(bare,dir,pose,0,id).rows, heroImage(bare,dir,pose,1,id).rows);
  }
  for (const [right, left] of [["e", "w"], ["ne", "nw"], ["se", "sw"]]) {
    for (const { id } of HERO_CHOICES) for (const [pose, index] of frames) {
      assert.deepEqual(heroImage(bare,left,pose,index,id).rows, flipX(heroImage(bare,right,pose,index,id).rows));
    }
  }
});

test("盤面のみ、服の暗い色を元絵より明るくする", () => {
  /** @param {string} hex */
  const channels = hex => [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16));
  for (const { id, sprite } of HERO_CHOICES) {
    const { palette } = heroImage(bare, "s", "idle", 0, id);
    assert.notEqual(palette, sprite.palette);
    for (const symbol of ["C", "R", "p"]) {
      const original = channels(sprite.palette[symbol]);
      assert.ok(channels(palette[symbol]).every((channel, i) => channel > original[i]), id + " " + symbol);
    }
    for (const symbol of [".", "h", "r", "g"]) assert.equal(palette[symbol], sprite.palette[symbol]);
  }
});

test("元絵から銀髪とマント、緑のリボンと手持ち品が盤面でも残る", () => {
  const silver = heroImage(bare, "s", "idle", 0, "A").rows;
  const amber = heroImage(bare, "s", "idle", 0, "B").rows;
  assert.match(silver.slice(2, 13).join(""), /h/);
  assert.match(silver.slice(11).join(""), /[cC]/);
  assert.match(amber.slice(0, 4).join(""), /[rR]/);
  for (const direction of DIRECTIONS) {
    const held = heroImage(bare, direction, "idle", 0, "B").rows;
    const armed = heroPixelArt("B", HERO_FACING[direction].view, "idle", 0, true).rows;
    const right = HERO_FACING[direction].flip ? flipX(held) : held;
    const { hand } = heroPixelArt("B", HERO_FACING[direction].view, "idle", 0, false).anchors;
    assert.notDeepEqual(right.slice(hand.y - 1, hand.y + 4), armed.slice(hand.y - 1, hand.y + 4));
  }
});

test("全装備の色と取り付け位置は8方向・全ポーズで維持される", () => {
  for (const {id} of HERO_CHOICES) for (const dir of DIRECTIONS) for (const [pose,index] of frames) {
    const {view,flip} = HERO_FACING[dir];
    for (const item of ITEMS.filter(i => i.slot)) {
      const gear = WORN_GEAR[item.id];
      const {anchors} = heroPixelArt(id,view,pose,index,item.slot === "weapon");
      const layer = gearLayer(gear.art,anchors[gear.anchor]);
      const img = heroImage({...bare,[item.slot]:item.id},dir,pose,index,id);
      const rows = flip ? flipX(img.rows) : img.rows;
      layer.rows.forEach((row,y) => [...row].forEach((k,x) => {
        if (layer.palette[k] === null) return;
        const sym = rows[y + layer.y]?.[x + layer.x];
        assert.equal(img.palette[sym], layer.palette[k], [id,dir,pose,index,item.id,x,y].join(" "));
      }));
    }
  }
});

test("旧セーブを維持し、見た目は決定したときだけ保存する", () => {
  const storage = new Map();
  const looks = createHeroLookStore({getItem:k=>storage.get(k) ?? null,setItem:(k,v)=>storage.set(k,v)});
  let state = createGame(11);
  const prev = state;
  const view = { started:false,resumable:true,naming:null,heroName:null,lastRank:-1,facing:"s" };
  const title = createTitle({
    view, looks, names:{load:()=>"ギン",save:()=>{}},state:()=>state,setState:s=>{state=s;},
    fresh:()=>createGame(12),discard:()=>{},keep:()=>{},redraw:()=>{},onBegin:()=>{},
  });
  title.restart();
  assert.equal(view.naming,"first");
  title.name(null,"B");
  assert.equal(state,prev);
  assert.equal(looks.load(),null);
  title.confirm();
  assert.equal(view.started,true);
  title.rename();
  title.name("ギン","B");
  assert.equal(looks.load(),"B");
  assert.equal(state.rngState,prev.rngState);
  assert.equal(state.turn,prev.turn);
  title.rename();
  title.name(null,"A");
  assert.equal(looks.load(),"B");
  storage.set([...storage.keys()][0], "broken");
  assert.equal(looks.load(),null);
});
