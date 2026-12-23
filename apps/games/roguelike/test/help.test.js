// 遊び方の画面の動き（GD 230 章）。大きさと折り返しは実ブラウザで確かめる
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { GUIDE_PAGES } from "../src/data/guide.js";
import { CONTROLS, keyName } from "../src/data/guide-controls.js";
import { createHelp } from "../src/ui/help.js";
import { phrases } from "../src/ui/phrase.js";
import { ButtonEl, installDom, removeDom } from "./fake-dom.js";

before(installDom);
after(removeDom);

/** 画面と、選ばれた章の記録。main.js と同じく、選ばれたら update する @param {boolean} phone */
function open(phone) {
  /** @type {(number | null)[]} */
  const pages = [];
  const help = createHelp({ onPage: (page) => { pages.push(page); help.update(page, phone); } });
  const element = /** @type {any} */ (help.element);
  const has = (/** @type {string} */ name) => element.all().filter((/** @type {any} */ e) => String(e.className ?? "").split(" ").includes(name));
  return {
    help, pages, element, has, body: has("help-body")[0],
    button: (/** @type {string} */ label) => element.all().find((/** @type {any} */ e) => e instanceof ButtonEl && e.textContent.startsWith(label)),
    device: () => has("help-devices")[0].children.filter((/** @type {any} */ b) => b.dataset.current === "true").map((/** @type {any} */ b) => b.textContent),
  };
}
const last = GUIDE_PAGES.length - 1;

test("使っている端末の操作が最初に出て、切り替えられる。開き直すと、使っている端末に戻る", () => {
  for (const [phone, own, other] of /** @type {const} */ ([[false, "PC", "スマホ"], [true, "スマホ", "PC"]])) {
    const s = open(phone);
    s.help.update(last, phone);
    assert.deepEqual(s.device(), [own]);
    assert.equal(s.has("help-key").length > 0, !phone);
    s.body.scrollTop = 50;
    s.button(other).click();
    assert.deepEqual(s.device(), [other]);
    assert.equal(s.has("help-key").length > 0, phone, "どちらの端末でも、もう片方を見られる");
    assert.equal(s.body.scrollTop, 0);
    s.help.update(last, phone);
    assert.deepEqual(s.device(), [other], "描き直しでは戻らない");
    s.help.update(null, phone);
    s.help.update(last, phone);
    assert.deepEqual(s.device(), [own]);
  }
});

test("PC のキーは 1 つずつ枠に入り、「キーの表示」の印を使わない。「または」と「続けて」を書き分ける", () => {
  const s = open(false);
  s.help.update(last, false);
  const keys = s.has("help-key");
  const lead = CONTROLS.pc.lead[0].keys ?? [];
  assert.deepEqual(keys.slice(0, 4).map((/** @type {any} */ k) => k.dataset.code), lead);
  for (const k of keys) assert.equal(k.textContent, keyName(k.dataset.code));
  assert.equal(s.has("key-on").filter((/** @type {any} */ e) => s.body.contains(e)).length, 0);
  const row = (/** @type {string} */ name) => s.has("help-op").find((/** @type {any} */ o) => o.children[0].textContent.replaceAll(/[\u200b\u2060]/g, "") === name);
  assert.match(row("足元").textContent, /G.*または/);
  assert.match(row("向きだけ変える").textContent, /X.*続けて/);
  assert.equal(s.has("help-op").length, CONTROLS.pc.groups.flatMap((g) => g.operations).length, "1 行に 1 つの操作");
});

test("題・前へ・次へ・閉じるのクリック。端では動かず、章を替えるといちばん上から出る", () => {
  const s = open(false);
  s.help.update(0, false);
  s.button("前へ").click();
  assert.deepEqual(s.pages, [], "最初の章では前へは効かない");
  s.body.scrollTop = 80;
  s.button("次へ").click();
  assert.equal(s.body.scrollTop, 0);
  s.button("便利").click();
  s.button("前へ").click();
  s.button("操作").click();
  s.button("次へ").click();
  s.button("閉じる").click();
  assert.deepEqual(s.pages, [1, 5, 4, last, null]);
  assert.equal(s.element.style.display, "none");
});

test("どの章も開け、見出しが並び、下に続きがあるときだけ知らせる", () => {
  const s = open(false);
  GUIDE_PAGES.forEach((page, i) => {
    s.help.update(i, false);
    if (page.items.length > 0) assert.equal(s.has("help-item").length, page.items.length, page.title);
    const marks = page.items.flatMap((x) => x.lines).filter((l) => typeof l !== "string" && l.mark);
    assert.equal(s.has("help-mark").length, marks.length, page.title);
  });
  const more = s.has("help-more")[0];
  Object.assign(s.body, { scrollHeight: 900, clientHeight: 300, scrollTop: 0 });
  s.body.handlers.scroll[0]({});
  assert.equal(more.dataset.on, "true");
  s.body.scrollTop = 600;
  s.body.handlers.scroll[0]({});
  assert.equal(more.dataset.on, "false");
});

test("折り返しの印は、見える文字を変えず、数と単位・キーの案内の途中には入らない", () => {
  const plain = (/** @type {string} */ t) => t.replaceAll(/[\u200b\u2060]/g, "").replaceAll("\u00a0", " ");
  for (const t of ["2 個以上なら、まとめても置ける", "HP は歩いても足踏み{（スペース）}でも少しずつ戻る", "地図からいつでも飛べる{（M のあと 1・2）}"]) assert.equal(plain(phrases(t)), t);
  assert.ok(phrases("2 個以上なら").startsWith("2\u00a0個"));
  for (const word of ["クールタイム", "拾い方", "「攻撃」"]) assert.ok(phrases(`数字は${word}の残り`).replaceAll("\u2060", "").includes(word), word);
  assert.match(phrases("飛べる{（M のあと 1・2）}"), /\{（M\u00a0のあと\u00a01・2）\}/);
});
