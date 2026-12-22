import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, moveKeys } from "@kit/storage";

const KEYS = { "new.a": "old.a", "new.b": "old.b", "new.c": "old.c" };
const DONE = "new.done";

/** localStorage の代わり。fail(操作, キー) が true の操作は例外になる */
function memory(data = {}, fail = () => false) {
  const guard = (op, key) => { if (fail(op, key)) throw new Error("QuotaExceededError"); };
  return {
    data: { ...data },
    getItem(k) { guard("get", k); return this.data[k] ?? null; },
    setItem(k, v) { guard("set", k); this.data[k] = String(v); },
    removeItem(k) { guard("remove", k); delete this.data[k]; },
  };
}
const move = (storage) => moveKeys({ keys: KEYS, doneKey: DONE, storage });

test("旧キーを新キーへそのまま写し、旧キーは残す。新キーに値があれば上書きしない", () => {
  const s = memory({ "old.a": "1", "old.b": "{壊れた", "new.a": "9" });
  move(s);
  assert.deepEqual(s.data, { "old.a": "1", "old.b": "{壊れた", "new.a": "9", "new.b": "{壊れた", [DONE]: "1" });
});

test("写すのは 1 回だけ。新キーを消しても、旧キーがあとからできても写さない", () => {
  const s = memory({ "old.a": "1" });
  move(s);
  delete s.data["new.a"];
  s.data["old.b"] = "2";
  assert.equal(move(s).getItem("new.a"), null);
  assert.deepEqual(s.data, { "old.a": "1", "old.b": "2", [DONE]: "1" });
});

for (const stop of ["new.a", "new.c", DONE]) {
  test(`${stop} が書けなければ片付けて旧キーで続け、次にやり直す`, () => {
    let full = true;
    const before = { "old.a": "1", "old.b": "2", "old.c": "3" };
    const s = memory(before, (op, key) => full && op === "set" && key === stop);
    const played = move(s);
    assert.deepEqual(s.data, before);
    assert.equal(played.getItem("new.a"), "1");
    played.setItem("new.a", "10");
    assert.deepEqual(s.data, { ...before, "old.a": "10" }, "その回の保存は旧キーへ");
    full = false;
    assert.equal(move(s).getItem("new.a"), "10");
    assert.equal(s.data["new.c"], "3");
    assert.equal(s.data[DONE], "1");
  });
}

test("失敗した回も、初めから値のあった新キーと片付けられなかった新キーはそのまま使い、次の起動で失わない", () => {
  let broken = true;
  const s = memory({ "old.a": "1", "new.a": "9", "old.b": "2", "old.c": "3" }, (op, key) => broken && ((op === "set" && key === "new.c") || op === "remove"));
  const played = move(s);
  assert.equal(played.getItem("new.a"), "9");
  for (const key of Object.keys(KEYS)) if (key !== "new.c") played.setItem(key, "next");
  broken = false;
  const again = move(s);
  assert.equal(again.getItem("new.a"), "next");
  assert.equal(again.getItem("new.b"), "next");
  assert.equal(s.data["old.a"], "1");
});

test("保存先がない・読めないときは例外を出さず、読むと既定値、保存は false", () => {
  for (const s of [null, undefined, memory({}, () => true)]) {
    const store = createStore({ key: "new.a", version: 1, defaults: 5, storage: move(s) });
    assert.equal(store.load(), 5);
    assert.equal(store.save(6), false);
  }
});
