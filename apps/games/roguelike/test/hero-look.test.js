import { test } from "node:test";
import assert from "node:assert/strict";
import { DIRECTIONS } from "@kit/grid";
import { checkSprite, flipX, spriteSize } from "@kit/pixel";
import { HERO_CHOICES } from "../src/data/hero-look.js";
import { ITEMS } from "../src/data/items.js";
import { HERO_FACING, WORN_GEAR } from "../src/data/sprites/index.js";
import { heroFrameArt } from "../src/data/sprites/hero-frames.js";
import { heroImage, gearLayer } from "../src/ui/hero.js";
import { createHeroLookStore, createTitle } from "../src/input/title.js";
import { createGame } from "../src/core/reduce.js";

const bare = { weapon: null, armor: null, accessory: null };
const frames = /** @type {const} */ ([["idle",0],["idle",1],["walk",0],["walk",1],["attack",0]]);
test("A・Bの8方向・5コマは別の絵で、同じ絵はキャッシュから返す", () => {
  const shapes = new Set();
  for (const {id} of HERO_CHOICES) for (const d of DIRECTIONS) for (const [pose,index] of frames) {
    const img = heroImage(bare,d,pose,index,id);
    assert.deepEqual(checkSprite(img.rows,img.palette), []);
    assert.deepEqual(spriteSize(img.rows), { width:32,height:32 });
    assert.equal(heroImage(bare,d,pose,index,id),img);
    shapes.add(img.rows.join(""));
  }
  assert.equal(shapes.size,80);
});

test("全装備の色と取り付け位置は8方向・全ポーズで維持される", () => {
  for (const {id} of HERO_CHOICES) for (const dir of DIRECTIONS) for (const [pose,index] of frames) {
    const {view,flip} = HERO_FACING[dir];
    for (const item of ITEMS.filter(i => i.slot)) {
      const gear = WORN_GEAR[item.id];
      const {anchors} = heroFrameArt(id,view,pose,index,item.slot === "weapon");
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
