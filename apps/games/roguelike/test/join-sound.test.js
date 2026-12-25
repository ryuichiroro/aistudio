// 仲間になった音（GD 274 章）: 相手と音の対応、1 体につき 1 回、BGM の下げ戻し、音量、ほかの音が変わっていないこと
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { createSound, effectMs } from "@kit/sound";
import { fakeContext } from "../../../../packages/sound/test/fake-context.js";
import { BOSS_ALLY_SPECIES } from "../src/data/boss-allies.js";
import { CHOICE_SFX } from "../src/data/choice-sound.js";
import { JOIN_PLAY, JOIN_SFX, JOIN_SOUNDS, JOIN_SPARKLE } from "../src/data/join-sound.js";
import { LORDS } from "../src/data/lords.js";
import { UNIQUE_MIDBOSSES } from "../src/data/midbosses.js";
import { reduce } from "../src/core/reduce.js";
import { createChoicePlayer, joinSoundOf } from "../src/ui/join-sound.js";
import { actionSelection } from "../src/ui/selection-sound.js";
import { soundCues } from "../src/ui/sound-cues.js";
import { fromAscii } from "./helpers.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */

const room = fromAscii(["#######", "#@....#", "#.....#", "#######"]);
/** @param {string} species @param {object} [more] @returns {any} */
const offer = (species, more = {}) => ({ species, level: 1, shiny: false, ivs: { hp: 8, atk: 8, def: 8, spd: 8, luk: 8 }, skills: [], x: 3, y: 1, ...more });
const YES = /** @type {const} */ ({ type: "recruit", accept: true });
const NO = /** @type {const} */ ({ type: "recruit", accept: false });
/** 決定音と結果の音で鳴るもの @param {GameState} state @param {Action} action */
function heard(state, action) {
  const next = reduce(state, action);
  return { next, sounds: [actionSelection(state, next, action), ...soundCues(state, next, action, 1).map((c) => c.name)].filter(Boolean) };
}
const NUSHI = { nushi: true, title: 0 }, SHINY = { shiny: true };

test("6 種類の相手と、色違いが重なった場合に、決めた音だけが 1 回鳴る（大ボスは持ち帰る候補になったとき）", () => {
  const lord = LORDS[0].species, mid = UNIQUE_MIDBOSSES[0].species, boss = BOSS_ALLY_SPECIES[0].id;
  for (const [name, o] of /** @type {const} */ ([
    ["joinNormal", offer("mokori")], ["joinNushi", offer("mokori", NUSHI)], ["joinShiny", offer("mokori", SHINY)], ["joinMidboss", offer(mid)], ["joinLord", offer(lord, NUSHI)],
    ["joinNushiShiny", offer("mokori", { ...NUSHI, ...SHINY })], ["joinMidbossShiny", offer(mid, SHINY)], ["joinLordShiny", offer(lord, { ...NUSHI, ...SHINY })],
  ])) {
    const { next, sounds } = heard({ ...room, offer: o }, YES);
    assert.equal(next.allies.length, 1);
    assert.deepEqual(sounds, [name]);
    assert.deepEqual(heard({ ...room, offer: o }, NO).sounds, ["cancel"], "断ったら鳴らない");
  }
  for (const [name, o] of /** @type {const} */ ([["joinBoss", offer(boss)], ["joinBossShiny", offer(boss, SHINY)]])) {
    const cleared = /** @type {GameState} */ ({ ...room, status: "cleared", bossOffer: o });
    assert.deepEqual(heard(cleared, YES).sounds, [name]);
    assert.deepEqual(heard(cleared, NO).sounds, ["cancel"]);
  }
  for (const { species } of LORDS) assert.equal(joinSoundOf({ species, shiny: false, nushi: true }), "joinLord");
  for (const { species } of UNIQUE_MIDBOSSES) assert.equal(joinSoundOf({ species, shiny: false }), "joinMidboss");
  for (const { id } of BOSS_ALLY_SPECIES) assert.equal(joinSoundOf({ species: id, shiny: false }), "joinBoss");
});

test("入れ替えても、続けて申し出があっても、1 体に 1 回。加われなければ鳴らない", () => {
  let state = /** @type {GameState} */ ({ ...room, offer: offer("mokori"), offerQueue: [offer("mokori", NUSHI), offer("mokori", SHINY), offer("mokori")] });
  /** @type {unknown[]} */
  const sounds = [];
  for (let i = 0; i < 4; i++) {
    const { next, sounds: got } = heard(state, state.allies.length >= 3 ? { ...YES, replace: state.allies[0].id } : YES);
    sounds.push(...got);
    state = { ...next, allyPick: null, classQueue: [] };
  }
  assert.deepEqual(sounds, ["joinNormal", "joinNushi", "joinShiny", "joinNormal"]);
  const full = { ...state, offer: offer("mokori") };
  assert.deepEqual(heard(full, YES).sounds, ["blocked"], "入れ替える相手を選んでいない");
  assert.deepEqual(heard({ ...room, offer: null }, YES).sounds, ["blocked"]);
  assert.equal(heard({ ...room, offer: offer("mokori") }, { type: "wait", noJoin: true }).next.allies.length, 0);
});

/** 鳴らす係 @param {{ volume: number, muted: boolean }} [se] */
function setup(se = { volume: 1, muted: false }) {
  const ctx = fakeContext();
  const sound = createSound({ nav: {}, createContext: () => /** @type {any} */ (ctx) });
  sound.unlock();
  const settings = { bgm: { volume: 0.5, muted: false }, se };
  sound.setSettings(settings);
  return { ctx, sound, settings, player: createChoicePlayer(sound), duck: () => sound.status().duck };
}

test("効果音の音量が 0 か消音なら鳴らず、BGM も下げない", () => {
  for (const se of [{ volume: 0, muted: false }, { volume: 1, muted: true }]) {
    const { ctx, player, duck } = setup(se);
    player.play("joinBoss");
    ctx.currentTime = 1;
    assert.deepEqual([ctx.sources.length, duck()], [0, 1]);
  }
});

test("鳴っている間だけ BGM が下がり、曲が替わっても止まっても、音量の設定を変えずに元へ戻る", () => {
  const { ctx, sound, settings, player, duck } = setup();
  const saved = JSON.stringify(settings);
  const song = (/** @type {string} */ notes) => ({ bpm: 120, tracks: [{ wave: /** @type {const} */ ("sine"), notes }] });
  sound.playMusic(song("C4:8"));
  player.play("joinNormal");
  const end = effectMs(JOIN_SFX.normal) / 1000;
  ctx.currentTime = 0.2;
  assert.equal(duck(), JOIN_PLAY.duck);
  assert.ok(player.joinLeft() > 0);
  sound.playMusic(song("C5:8"), { fadeMs: 700 });
  sound.setPaused(true);
  sound.setPaused(false);
  sound.stopMusic();
  player.play("joinMidboss"); // 続けて仲間になっても、下げたまま延びるだけ
  assert.equal(duck(), JOIN_PLAY.duck);
  ctx.currentTime = 0.2 + effectMs(JOIN_SFX.midboss) / 1000 + 0.5;
  assert.ok(ctx.currentTime > end);
  assert.deepEqual([duck(), sound.status().volume, player.joinLeft(), JSON.stringify(settings)], [1, 0.5, 0, saved]);
});

test("続けて仲間になったら前の音を消す。軽い・ふつうの決定音では途切れず、大事な決定音にはゆずって BGM を戻す", () => {
  const { ctx, player, duck } = setup();
  /** @type {any[]} */
  const buses = [];
  const createGain = ctx.createGain;
  ctx.createGain = () => { const g = createGain(); buses.push(g); return g; };
  player.play("joinNormal");
  const first = buses[0];
  first.gain.setValueAtTime(1, 0);
  ctx.currentTime = 0.1;
  buses.length = 0;
  player.play("joinBoss");
  const second = buses[0];
  second.gain.setValueAtTime(1, 0.1);
  ctx.currentTime = 0.2;
  player.play("cursor");
  player.play("confirm");
  assert.deepEqual([first.gain.value, second.gain.value, duck()], [0, 1, JOIN_PLAY.duck]);
  player.play("classPick");
  ctx.currentTime = 1;
  assert.deepEqual([second.gain.value, duck(), player.joinLeft()], [0, 1, 0]);
});

const RATE = 22050;
/** 効果音の波形（効果音の音量 100%。cutoff は省くので、山は実際より大きめに出る） @param {readonly import("@kit/sound").Tone[]} tones */
function wave(tones) {
  const out = new Float64Array(Math.ceil(effectMs(tones) / 1000 * RATE));
  let x = 0x2545f491;
  for (const { wave: kind, freq, freqEnd = freq, at = 0, duration, volume = 1, decay, attack = 5 } of tones) {
    let phase = 0;
    for (let i = 0; i < duration / 1000 * RATE; i++) {
      const ms = i / RATE * 1000, p = phase % 1;
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      const shape = kind === "sine" ? Math.sin(2 * Math.PI * p) : kind === "square" ? (p < 0.5 ? 1 : -1) : kind === "triangle" ? 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5) : kind === "sawtooth" ? 2 * ((p + 0.5) % 1) - 1 : ((x >>> 0) / 0xffffffff) * 2 - 1;
      const off = duration - 30, env = ms < attack ? ms / attack : (decay ? 0.06 ** (Math.min(1, (ms - attack) / (off - attack))) : 1) * Math.min(1, (duration - ms) / 30);
      const at0 = Math.floor(at / 1000 * RATE) + i;
      if (at0 < out.length) out[at0] += shape * env * volume * 0.25;
      phase += freq * (freqEnd / freq) ** (ms / duration) / RATE;
    }
  }
  return out;
}

test("BGM と効果音が 100% で決定音が重なっても割れない。低い音だけに頼らず、刺さる高い音もない", () => {
  const BGM = 0.8, CHOICE = 0.82 * 0.25; // BGM の山の実測（docs/MUSIC.md の最大 −8.1 dBFS を 100% に直した値）と、決定音の決まり（GD 273 章）
  for (const [name, { tones }] of Object.entries(JOIN_SOUNDS)) {
    wave(tones).forEach((v, i) => {
      const ms = i / RATE * 1000;
      const music = BGM * (ms < 30 ? 1 - (1 - JOIN_PLAY.duck) * (ms / 30) : JOIN_PLAY.duck);
      assert.ok(Math.abs(v) + music + (ms < 100 ? 0 : CHOICE) <= 1, `${name} ${ms.toFixed()}ms: ${v.toFixed(3)}`);
    });
    const pitched = tones.filter((t) => t.wave !== "noise");
    assert.ok(Math.max(...pitched.map((t) => Math.max(t.freq, t.freqEnd ?? 0))) <= 2400, name);
    assert.ok(pitched.filter((t) => t.freq >= 400).length >= 3, name);
  }
});

test("6 種類は長さ・旋律・楽器がそれぞれ違い、色違いの重なりは、格の音のあとにきらめきが続く", () => {
  const seconds = { normal: 1, nushi: 1.5, shiny: 1.5, midboss: 2, lord: 2, boss: 3 };
  for (const [rank, s] of Object.entries(seconds)) assert.ok(Math.abs(effectMs(JOIN_SFX[/** @type {keyof typeof JOIN_SFX} */ (rank)]) / 1000 - s) <= 0.1, rank);
  const melodies = Object.values(JOIN_SFX).map((tones) => tones.map((t) => `${t.wave}${t.freq}`).join(" "));
  assert.equal(new Set(melodies).size, 6);
  for (const rank of /** @type {const} */ (["Nushi", "Midboss", "Lord", "Boss"])) {
    const base = JOIN_SOUNDS[`join${rank}`].tones, both = JOIN_SOUNDS[`join${rank}Shiny`].tones;
    assert.deepEqual(both.slice(0, base.length), base);
    assert.deepEqual(both.slice(base.length).map((t) => [t.freq, (t.at ?? 0) - effectMs(base)]), JOIN_SPARKLE.map((t) => [t.freq, t.at ?? 0]));
  }
});

test("決定音のデータは変わっていない（ほかの効果音と BGM は choice-sound.test.js）", () => {
  assert.equal(createHash("sha256").update(JSON.stringify(CHOICE_SFX)).digest("hex"), "f143f2c93ac1a7881166880fda098df769f9f6509d6601ee3b27821562525208");
});
