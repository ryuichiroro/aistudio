// 着けている装備を渡す・入れ替える（GD 244 章）と、合成の窓の色。実際の大きさはブラウザで確かめる
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { playerPower } from "../src/core/effective.js";
import { handOver, handOverBlock } from "../src/core/equipment.js";
import { reduce } from "../src/core/reduce.js";
import { defaultPlan } from "../src/core/fuse.js";
import { itemById, ITEMS } from "../src/data/items.js";
import { INVENTORY_MAX } from "../src/data/rules.js";
import { FUSE_TEXT } from "../src/data/fuse.js";
import { TEXT } from "../src/data/view.js";
import { createCommands } from "../src/input/commands.js";
import { handView } from "../src/input/give.js";
import { createClicks } from "../src/input/clicks.js";
import { createOverlay } from "../src/ui/overlay.js";
import { El, installDom, removeDom } from "./fake-dom.js";
import { fromAscii } from "./helpers.js";

before(installDom);
after(removeDom);

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {"player" | number} Wearer */
const party = () => fromAscii(["#######", "#@MUK.#", "#.....#", "#######"], { level: 5, rngState: 77 });
/** 着けている物・持ち物・床をすべて並べたもの @param {GameState} s */
const allGear = (s) => [s.player, ...s.allies].flatMap((u) => Object.values(u.equipment)).concat(s.inventory, s.items.map((i) => i.kind)).filter(Boolean).sort();
/** @param {GameState} s @param {Wearer} who */
const weapon = (s, who) => (who === "player" ? s.player : s.allies.find((a) => a.id === who))?.equipment.weapon;
const el = (/** @type {unknown} */ e) => /** @type {El} */ (e);

test("渡す: 相手の枠が空でも、入れ替えでも、どの組み合わせでも、装備の総数・持ち物・ターン・乱数は変わらない", () => {
  const { allies: [a, b] } = party();
  for (const [from, to] of /** @type {[Wearer, Wearer][]} */ ([["player", a.id], [a.id, "player"], [a.id, b.id]])) {
    for (const worn of [null, "dagger"]) for (const packed of [false, true]) {
      const s = party();
      if (packed) s.inventory = new Array(INVENTORY_MAX).fill("scale");
      for (const [who, kind] of /** @type {[Wearer, string | null][]} */ ([[from, "club"], [to, worn]])) (who === "player" ? s.player : /** @type {any} */ (s.allies.find((x) => x.id === who))).equipment.weapon = kind;
      const old = structuredClone(s);
      const next = reduce(s, { type: "handOver", from, slot: "weapon", to });
      assert.deepEqual(s, old, "元の state は変えない");
      assert.deepEqual([weapon(next, to), weapon(next, from)], ["club", worn]);
      assert.deepEqual(allGear(next), allGear(s));
      assert.deepEqual([next.inventory, next.turn, next.rngState, next.monsters], [s.inventory, s.turn, s.rngState, s.monsters]);
      const line = next.log.at(-1) ?? "";
      assert.equal(next.log.length, s.log.length + 1);
      assert.ok(line.includes(itemById("club").name) && line.includes("渡"), line);
      assert.equal(line.includes(itemById("dagger").name), worn !== null, line);
    }
  }
});

test("渡して最大 HP が下がっても、HP は最大を超えない。上がる側の HP は増えない", () => {
  const kind = ITEMS.find((i) => i.effect === "equip" && (i.bonus?.hp ?? 0) > 0);
  assert.ok(kind?.slot);
  const s = party(), slot = /** @type {import("../src/core/equipment.js").EquipSlot} */ (kind.slot);
  s.player.equipment[slot] = kind.id;
  s.player.hp = playerPower(s).hp;
  const next = reduce(s, { type: "handOver", from: "player", slot, to: s.allies[0].id });
  assert.ok(playerPower(next).hp < s.player.hp);
  assert.equal(next.player.hp, playerPower(next).hp);
  assert.equal(next.allies[0].hp, s.allies[0].hp);
});

test("渡せないときは state を変えない。着けられない装備は、行きも戻りも理由つきで断る", () => {
  const s = party(), [a] = s.allies;
  s.player.equipment.weapon = "club";
  for (const action of /** @type {any[]} */ ([{ from: "player", to: "player" }, { from: "player", to: 999 }, { from: a.id, to: "player" }, { from: 999, to: "player" }])) assert.equal(reduce(s, { type: "handOver", slot: "weapon", ...action }), s);
  const heroOnly = (/** @type {string} */ kind) => kind !== "club"; // 「club は主人公だけ」とみなす
  assert.equal(handOverBlock(s, "player", "weapon", a.id), null);
  assert.equal(handOverBlock(s, "player", "weapon", a.id, heroOnly), "item");
  a.equipment.weapon = "dagger";
  assert.equal(handOverBlock(s, a.id, "weapon", "player", heroOnly), "back");
  handOver(s, "player", "weapon", a.id);
  assert.deepEqual([weapon(s, "player"), weapon(s, a.id)], ["dagger", "club"]);
});

test("渡す相手選び: 持ち主を除いた全員が並び、番号でも選べる。やめても渡しても元のステータスに戻る。仲間がいなければ出ない", () => {
  const s = party(), [a, b, c] = s.allies;
  a.equipment.weapon = "club";
  assert.deepEqual(handView(s, a.id, "weapon")?.options.map((o) => o.target), ["player", b.id, c.id]);
  assert.equal(handView(s, "player", "weapon"), null, "着けていない枠");
  /** @type {any[]} */
  const sent = [];
  const view = /** @type {any} */ ({ started: true, sheet: { target: a.id, confirming: null }, compare: null, equipPick: null, givePick: null, fuse: null });
  const commands = createCommands({ state: () => s, view, dispatch: (x) => { sent.push(x); }, redraw() {}, closeMenus() {} });
  commands.handleUi({ type: "askHand", slot: "weapon" });
  assert.equal(view.sheet.hand, "weapon");
  commands.handleUi({ type: "back" });
  assert.deepEqual([view.sheet.target, view.sheet.hand, sent], [a.id, undefined, []]);
  commands.handleUi({ type: "askHand", slot: "weapon" });
  commands.chooseGive(1);
  assert.deepEqual([view.sheet.target, view.sheet.hand, sent], [a.id, undefined, [{ type: "handOver", from: a.id, slot: "weapon", to: b.id }]]);
  const overlay = createOverlay(() => {}, /** @type {any} */ ({ attach() {}, hide() {} }));
  const hands = () => el(overlay.element).querySelectorAll().filter((x) => x.textContent === TEXT.handButton).length;
  overlay.update(s, view);
  assert.equal(hands(), 1, "着けている枠だけ");
  overlay.update(s, { ...view, sheet: { target: a.id, confirming: null, hand: "weapon" } });
  assert.ok(el(overlay.element).textContent.includes(TEXT.handWho(itemById("club").name)));
  const alone = { ...s, allies: [], player: { ...s.player, equipment: { ...s.player.equipment, weapon: "club" } } };
  overlay.update(alone, { ...view, sheet: { target: "player", confirming: null } });
  assert.equal(hands(), 0);
});

test("合成と入れ替えの窓は金の枠と金の決めるボタンで、元に戻せないことを下に出す。お別れと食べるは赤のまま", () => {
  const s = party(), [a, b] = s.allies;
  const overlay = createOverlay(() => {}, /** @type {any} */ ({ attach() {}, hide() {} }));
  const root = el(overlay.element);
  const base = { sheet: null, compare: null, equipPick: null, givePick: null, fuse: null };
  const kinds = () => root.querySelectorAll().map((x) => /** @type {any} */ (x).className).filter((c) => /btn-(decide|danger)/.test(c));
  const caution = () => root.children.find((x) => x.textContent === FUSE_TEXT.caution && x.style.display !== "none");
  const offer = { ...b, id: 0 };
  const swap = { ...s, offer: /** @type {any} */ ({ ...offer, equipment: undefined }) };
  for (const [state, fuse] of /** @type {[GameState, any][]} */ ([[s, { base: a.id, material: b.id, plan: defaultPlan(a, b) }], [swap, { base: "offer", material: a.id, plan: { iv: null, skill: null, forget: null } }]])) {
    overlay.update(state, { ...base, fuse });
    assert.equal(root.dataset.line, "normal");
    assert.deepEqual(kinds(), ["btn btn-decide"]);
    assert.ok(caution(), "送る中身の外に出す");
  }
  for (const confirming of /** @type {const} */ (["farewell", "eat"])) {
    overlay.update(s, { ...base, sheet: { target: a.id, confirming } });
    assert.equal(root.dataset.line, "alert");
    assert.deepEqual(kinds(), ["btn btn-danger"]);
    assert.equal(caution(), undefined);
  }
});

test("持ち物の装備品のメニューは、装備すると置くだけ", () => {
  const s = party();
  s.inventory = ["club"];
  /** @type {string[]} */
  let labels = [];
  const screen = /** @type {any} */ ({ menu: { close() {} }, popup: { open: (/** @type {string} */ _, /** @type {{ label: string }[]} */ items) => { labels = items.map((i) => i.label); } } });
  createClicks(/** @type {any} */ ({ state: () => s, canAct: () => true, screen })).item(0, 0, 0);
  assert.deepEqual(labels, [TEXT.itemEquip, TEXT.itemDrop]);
});
