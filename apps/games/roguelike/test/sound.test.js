import { chordNote, follow } from "../src/data/music/arrange.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTrack, songLength } from "@kit/sound";
import { createGame, reduce } from "../src/core/reduce.js";
import { chooseMusic, createSoundSettingsStore, isMeal, songMs, soundCues, stepVolume, toggleMute, togglePauseOnBlur } from "../src/ui/sound-cues.js";
import { NUSHI_DUEL, NUSHI_SONG } from "../src/data/nushi.js";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../src/data/music/index.js";
import { FINAL_BATTLE_SONG } from "../src/data/music/final-battle.js";
import { MORE_NORMAL_SONGS } from "../src/data/music/normal2.js";
import { LAST_FLOOR_SONGS } from "../src/data/music/normal4.js";
import { MIDBOSS_MUSIC } from "../src/data/midbosses.js";
import { THEMES, floorSong, themeById } from "../src/data/themes/index.js";
import { SFX, SFX_LIMIT, SOUND_SETTINGS } from "../src/data/sound.js";
import { FX } from "../src/data/fx.js";
import { fromAscii, onOpenStairs } from "./helpers.js";
import { BOSS_CHOICES, bossInfo } from "../src/data/bosses.js";

/** @returns {Pick<Storage, "getItem" | "setItem"> & { data: Record<string, string> }} */
const memory = () => {
  /** @type {Record<string, string>} */
  const data = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
};

test("曲は通常 20・ボス 6 + ぬしの緊急曲 1 + 中ボス戦 1 + 大ボスの第二形態 5 + ぬしの対決 2。どれも解釈でき、トラックは曲の長さを割り切り、小節（16 ステップ）にそろう", () => {
  assert.equal(Object.keys(NORMAL_SONGS).length, 20);
  assert.equal(Object.keys(BOSS_SONGS).length, 15);
  for (const song of [TITLE_SONG, FINAL_BATTLE_SONG, ...Object.values(NORMAL_SONGS), ...Object.values(BOSS_SONGS), ...Object.values(EVENT_SONGS)]) {
    const tracks = song.tracks.map((t) => parseTrack(t.notes));
    const loop = songLength(tracks);
    assert.ok(loop > 0 && loop % 16 === 0);
    for (const t of tracks) assert.equal(loop % t.length, 0);
  }
});

test("決戦曲の25小節目から、タイトル曲の主題を一節そのまま引用する", () => {
  const title = TITLE_SONG.tracks[0].notes.split(" | ");
  const battle = FINAL_BATTLE_SONG.tracks[0].notes.split(" | ");
  assert.deepEqual(battle.slice(24, 28), title.slice(0, 4));
});

test("景色ごとに通常曲が決まり（6 景色は 2 曲を階ごとに交互）、どの曲もどこかの景色で使う", () => {
  const songs = THEMES.flatMap((t) => [t.song, ...(t.songs ?? [])]);
  assert.equal(THEMES.filter((t) => t.songs?.length).length, 6);
  const moss = themeById("mossCave");
  assert.deepEqual([1, 2].map((f) => floorSong(moss, f)), ["spring", "grove"], "階ごとに交互");
  for (const name of songs) assert.ok(NORMAL_SONGS[name], name);
  assert.deepEqual([...new Set(songs)].sort(), Object.keys(NORMAL_SONGS).sort());
});

test("曲選び: 新しい冒険と階が変わったら景色の通常曲（同じ曲なら変えない）、ボス部屋でボス曲、同じ階では変えず、冒険が終わったら止める", () => {
  const s = createGame(5);
  const first = chooseMusic(null, s, true, null);
  assert.deepEqual(first, { kind: "normal", song: floorSong(themeById(s.theme), s.floor) });
  assert.equal(chooseMusic(s, { ...s, turn: s.turn + 1 }, true, first), null);
  const other = THEMES.find((t) => !t.boss && t.song !== themeById(s.theme).song);
  assert.deepEqual(chooseMusic(s, { ...s, floor: 2, theme: other?.id ?? "" }, true, first), { kind: "normal", song: other && floorSong(other, 2) });
  const frozen = { ...s, theme: "emberRift", floor: 3 };
  const cold = chooseMusic(s, frozen, true, first);
  assert.equal(chooseMusic(frozen, { ...frozen, floor: 4 }, true, cold), null, "1 曲の景色は次の階も曲を続ける");
  const moss = { ...s, theme: "mossCave", floor: 1 };
  assert.deepEqual(chooseMusic(moss, { ...moss, floor: 2 }, true, chooseMusic(s, moss, true, first)), { kind: "normal", song: "grove" }, "2 曲の景色は階で交互");
  assert.equal(chooseMusic(s, { ...s, bossMet: true }, true, first), null, "ボスのいない階では曲を変えない");
  const last = createGame(5, { startFloor: 5, boss: "mayunonushi" });
  const room = last.bossRoom;
  assert.ok(room);
  const met = { ...last, bossMet: true, player: { ...last.player, x: room.x, y: room.y } };
  const bossSong = chooseMusic(last, met, true, first);
  assert.deepEqual(bossSong, { kind: "boss", song: bossInfo("mayunonushi")?.song }, "ボス部屋ではそのボスの曲");
  assert.equal(chooseMusic(met, { ...met, turn: met.turn + 1 }, true, bossSong), null);
  const left = { ...met, player: { ...met.player, y: room.y + room.h } };
  assert.deepEqual(chooseMusic(met, left, true, bossSong), { kind: "normal", song: floorSong(themeById(left.theme), left.floor) }, "部屋を出たら階の曲");
  assert.deepEqual(chooseMusic(left, met, true, { kind: "normal", song: "spring" }), bossSong, "戻ればボスの曲");
  const hatched = { ...met, monsters: met.monsters.map((m) => (m.species === "mayunonushi" ? { ...m, species: "mayunonushi2" } : m)) };
  assert.deepEqual(chooseMusic(met, hatched, true, bossSong), { kind: "boss", song: bossInfo("mayunonushi2")?.song }, "形態が変わったら曲も変わる");
  for (const b of BOSS_CHOICES) assert.ok(BOSS_SONGS[/** @type {string} */ (bossInfo(b)?.song)], b);
  const dead = { ...s, status: /** @type {const} */ ("dead") };
  assert.deepEqual(chooseMusic(s, dead, true, first), { kind: "stop" });
  assert.equal(chooseMusic(dead, dead, true, { kind: "stop" }), null);
});

test("タイトルの設定や仲間選びで曲を続け、冒険の開始・再開とタイトルに戻るときに切り替える", () => {
  const s = createGame(5);
  const title = chooseMusic(null, s, false, null);
  assert.deepEqual(title, { kind: "title" });
  assert.equal(chooseMusic(s, s, false, title), null);
  const normal = chooseMusic(s, s, true, title);
  assert.deepEqual(normal, { kind: "normal", song: floorSong(themeById(s.theme), s.floor) });
  const saved = { ...s, turn: s.turn + 1 };
  assert.deepEqual(chooseMusic(saved, saved, false, normal), title);
  assert.deepEqual(chooseMusic(saved, saved, true, title), normal);
  assert.deepEqual(chooseMusic(s, s, false, { kind: "stop" }), title);
});

test("曲選びはゲームの乱数の状態を変えない（state を読むだけ）", () => {
  const s = createGame(77);
  const before = JSON.stringify(s);
  chooseMusic(null, s, true, null);
  chooseMusic(s, { ...s, floor: 2 }, true, { kind: "normal", song: "spring" });
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual(reduce(s, { type: "wait" }), reduce(createGame(77), { type: "wait" }));
});

test("音の設定: 保存して読み込める。ない・壊れた・範囲外の値は既定値", () => {
  const storage = memory();
  const store = createSoundSettingsStore(storage);
  assert.deepEqual(store.load(), SOUND_SETTINGS.defaults);
  assert.equal(store.load().pauseOnBlur, true, "フォーカスが外れたら止めるのが標準");
  const changed = togglePauseOnBlur(toggleMute(stepVolume(store.load(), "bgm", -1), "se"));
  assert.equal(changed.pauseOnBlur, false);
  assert.ok(store.save(changed));
  assert.deepEqual(createSoundSettingsStore(storage).load(), changed);
  for (const bad of ["{oops", JSON.stringify({ v: SOUND_SETTINGS.version, data: { bgm: { volume: 3, muted: false }, se: { volume: 1, muted: false } } }),
    JSON.stringify({ v: SOUND_SETTINGS.version, data: { bgm: { volume: 0.5 } } }), JSON.stringify({ v: 999, data: changed }),
    JSON.stringify({ v: SOUND_SETTINGS.version, data: { ...changed, pauseOnBlur: "off" } })]) {
    storage.data[SOUND_SETTINGS.storeKey] = bad;
    assert.deepEqual(createSoundSettingsStore(storage).load(), SOUND_SETTINGS.defaults);
  }
});

test("音量の上げ下げは 0〜1 に収まり、上げると消音を解く", () => {
  let s = { bgm: { volume: 0.95, muted: true }, se: { volume: 0.05, muted: false } };
  s = stepVolume(s, "bgm", 1);
  assert.deepEqual(s.bgm, { volume: 1, muted: false });
  s = stepVolume(stepVolume(s, "se", -1), "se", -1);
  assert.equal(s.se.volume, 0);
});

test("効果音: 命中は演出と同じく踏み込みの半分で鳴り、早送りでは早まる。同じ音は上限まで", () => {
  const s = fromAscii(["#####", "#@m.#", "#####"], { level: 30 });
  const next = reduce(s, { type: "move", dir: "e" });
  const cues = soundCues(s, next, { type: "move", dir: "e" }, 1);
  const hit = cues.find((c) => c.name === "hit" || c.name === "miss");
  assert.ok(hit);
  assert.equal(hit.delay, FX.lunge.duration / 2);
  const fast = soundCues(s, next, { type: "move", dir: "e" }, FX.fastForward.speed).find((c) => c.name === hit.name);
  assert.equal(fast?.delay, FX.lunge.duration / 2 / FX.fastForward.speed);
  assert.ok(!cues.some((c) => c.name === "step"), "攻撃は足音を鳴らさない");
  const many = { ...next, events: Array.from({ length: 6 }, () => /** @type {const} */ ({ kind: "levelUp", unit: "player" })) };
  assert.equal(soundCues(s, many, { type: "wait" }, 1).filter((c) => c.name === "levelUp").length, SFX_LIMIT.maxSame);
  for (const c of cues) assert.ok(SFX[c.name]);
});

test("効果音: 歩く・階段・倒れる・クリア", () => {
  const s = fromAscii(["#####", "#@..#", "#####"]);
  const moved = reduce(s, { type: "move", dir: "e" });
  assert.ok(soundCues(s, moved, { type: "move", dir: "e" }, 1).some((c) => c.name === "step"));
  const on = onOpenStairs(createGame(21));
  const down = reduce(on, { type: "descend" });
  assert.ok(soundCues(on, down, { type: "descend" }, 1).some((c) => c.name === "stairs"));
  const dead = { ...s, status: /** @type {const} */ ("dead") };
  assert.ok(soundCues(s, dead, { type: "wait" }, 1).some((c) => c.name === "gameOver"));
  const cleared = soundCues(s, { ...s, status: /** @type {const} */ ("cleared") }, { type: "wait" }, 1).find((c) => c.name === "clear");
  assert.equal(cleared?.delay, FX.bossDefeat.endDelay);
});

test("ぬしがいる階では緊急の曲、いなくなったら景色の曲に戻す（GD 32 章）", () => {
  const s = createGame(3);
  const normal = chooseMusic(null, s, true, null);
  const far = s.map.rooms.find((r) => s.player.x < r.x || s.player.x >= r.x + r.w || s.player.y < r.y || s.player.y >= r.y + r.h);
  assert.ok(far);
  const withNushi = { ...s, monsters: s.monsters.map((m, i) => (i === 0 ? { ...m, nushi: true, x: far.x, y: far.y } : m)) };
  const alarm = chooseMusic(s, withNushi, true, normal);
  assert.deepEqual(alarm, { kind: "boss", song: NUSHI_SONG });
  assert.ok(BOSS_SONGS[NUSHI_SONG]);
  assert.equal(chooseMusic(withNushi, { ...withNushi, turn: withNushi.turn + 1 }, true, alarm), null, "いる間はそのまま");
  assert.deepEqual(chooseMusic(withNushi, { ...s, turn: s.turn + 2 }, true, alarm), normal, "倒したら戻る");
});

test("ぬしと同じ部屋では対決の曲。部屋を出たら緊急の曲、倒したら景色の曲（別のぬしが残っていれば緊急の曲）に戻す（GD 187 章）", () => {
  const s = fromAscii(["####################", "#@..m..............#", "#..................#", "####################"], { rooms: [{ x: 1, y: 1, w: 8, h: 2 }, { x: 13, y: 1, w: 6, h: 2 }] });
  const song = (/** @type {string} */ id) => /** @type {const} */ ({ kind: "boss", song: id });
  const floor = chooseMusic(null, s, true, null);
  const nushi = { ...s.monsters[0], nushi: true, size: 2 };
  const duel = { ...s, monsters: [nushi] };
  const out = { ...duel, player: { ...s.player, x: 10 } }; // すぐ外の通路
  assert.deepEqual(chooseMusic(out, duel, true, song(NUSHI_SONG)), song(NUSHI_DUEL.nushi));
  assert.deepEqual(chooseMusic(duel, out, true, song(NUSHI_DUEL.nushi)), song(NUSHI_SONG), "出たら緊急の曲");
  assert.deepEqual(chooseMusic(duel, { ...s, monsters: [] }, true, song(NUSHI_DUEL.nushi)), floor, "倒したら景色の曲");
  const other = { ...nushi, id: 60, x: 15 };
  assert.deepEqual(chooseMusic(duel, { ...s, monsters: [other] }, true, song(NUSHI_DUEL.nushi)), song(NUSHI_SONG), "別のぬしが残っていれば緊急の曲");
  assert.equal(chooseMusic(duel, { ...s, monsters: [{ ...nushi, x: 8 }] }, true, song(NUSHI_DUEL.nushi)), null, "体の一部でも部屋にあれば続ける");
  assert.deepEqual(chooseMusic(s, { ...s, monsters: [nushi, { ...other, x: 6, lair: s.map.rooms[0] }] }, true, floor), song(NUSHI_DUEL.lord), "ぬし専用を先に");
  for (const id of Object.values(NUSHI_DUEL)) assert.ok(BOSS_SONGS[id], id);
});

test("足した曲は 1 周 20〜35 秒で、どの小節も 16 ステップ", () => {
  for (const song of [...Object.values(MORE_NORMAL_SONGS), BOSS_SONGS[MIDBOSS_MUSIC.song]]) {
    const ms = songMs(song);
    assert.ok(ms >= 20000 && ms <= 35000, String(ms));
    for (const t of song.tracks) for (const bar of t.notes.split("|")) assert.equal(16 % parseTrack(bar).length, 0, bar);
  }
  for (const t of THEMES.filter((x) => ["rootHollow", "mushroomGrotto", "sandTemple", "boneVale"].includes(x.id))) {
    assert.equal(THEMES.filter((o) => o.song === t.song || o.songs?.includes(t.song)).length, 1, `${t.id} は専用の曲`);
  }
});

test("気づかれた中ボスの部屋にいる間だけ中ボス戦の曲。部屋を出る（近くでも）か倒すと階の曲に戻る（ぬしより優先）", () => {
  const s = fromAscii(["####################", "#@..m..............#", "####################"], { rooms: [{ x: 1, y: 1, w: 12, h: 1 }, { x: 15, y: 1, w: 4, h: 1 }] });
  const normal = chooseMusic(null, s, true, null);
  const mid = { ...s.monsters[0], home: { x: 4, y: 1 } };
  const at = (/** @type {number} */ x, /** @type {object} */ more = {}) => ({ ...s, monsters: [{ ...mid, alert: 0, x, ...more }] });
  const fight = { kind: "boss", song: MIDBOSS_MUSIC.song };
  assert.equal(chooseMusic(s, { ...s, monsters: [mid] }, true, normal), null, "気づかれる前は階の曲");
  assert.deepEqual(chooseMusic(s, at(4), true, normal), fight);
  assert.equal(chooseMusic(s, at(4, { shade: true }), true, normal), null, "影だけでは流さない");
  assert.equal(chooseMusic(at(4), at(12), true, /** @type {any} */ (fight)), null, "同じ部屋なら離れても続ける");
  for (const x of [13, 15]) { // 出てすぐの通路と、となりの部屋
    const out = { ...at(12), player: { ...s.player, x } };
    assert.deepEqual(chooseMusic(at(12), out, true, /** @type {any} */ (fight)), normal, "部屋を出れば、隣にいても階の曲に戻す");
    assert.equal(chooseMusic(out, out, true, normal), null, "外から近づいても流さない");
    assert.deepEqual(chooseMusic(out, at(12), true, normal), fight, "部屋に戻ればまた流す");
  }
  assert.deepEqual(chooseMusic(at(4), { ...s, monsters: [] }, true, /** @type {any} */ (fight)), normal);
  const both = { ...at(4), monsters: [...at(4).monsters, { ...s.monsters[0], id: 50, x: 8, nushi: true }] };
  assert.deepEqual(chooseMusic(s, both, true, { kind: "boss", song: NUSHI_SONG }), fight);
  assert.deepEqual(chooseMusic(both, { ...both, monsters: both.monsters.slice(1) }, true, /** @type {any} */ (fight)), { kind: "boss", song: NUSHI_DUEL.nushi }, "中ボスを倒して同じ部屋にぬしが残れば、ぬしとの対決の曲");
});

test("化けている中ボス: 隠れている間は階の曲、隣に来て正体を現したその手で中ボス戦の曲", () => {
  const s = fromAscii(["##########", "#........#", "#@...m...#", "#........#", "#........#", "##########"], { rooms: [{ x: 1, y: 1, w: 8, h: 4 }] });
  Object.assign(s.monsters[0], { species: "tsuzurabake", home: { x: 5, y: 2 }, disguised: true });
  const normal = chooseMusic(null, s, true, null);
  let now = s;
  for (let i = 0; i < 3; i++) {
    assert.ok(now.monsters[0].disguised);
    assert.equal(chooseMusic(s, now, true, normal), null, "まだばれていない");
    now = reduce(now, { type: "move", dir: "e" });
  }
  assert.ok(!now.monsters[0].disguised && now.monsters[0].alert === undefined, "正体を現したばかり");
  assert.deepEqual(chooseMusic(s, now, true, normal), { kind: "boss", song: MIDBOSS_MUSIC.song });
});

test("仲間を食べたとき: 噛む音だけで回復の音は鳴らさず、曲は 1 周 10〜20 秒。眠っていて食べられなければ鳴らない", () => {
  const s = fromAscii(["#####", "#@M.#", "#####"]);
  s.player.hp = 1;
  const action = /** @type {const} */ ({ type: "eat", id: s.allies[0].id });
  const next = reduce(s, action);
  assert.ok(isMeal(s, next, action));
  const names = soundCues(s, next, action, 1).map((c) => c.name);
  assert.ok(names.includes("eat") && !names.includes("heal") && !names.includes("use"));
  const ms = songMs(EVENT_SONGS.darkMeal);
  assert.ok(ms > 10000 && ms < 20000, String(ms));
  s.player.ail.sleep = 2;
  assert.ok(!isMeal(s, reduce(s, action), action));
});

test("曲の組み立て: 和音の音を名前にし、型を当てる。半分ずつの和音では、またぐ音を弾き直す（GD 168 章）", () => {
  assert.deepEqual([1, 3, 5, 8, 10].map((d) => chordNote("Am", d, 2)), ["A2", "C3", "E3", "A3", "C4"]);
  assert.deepEqual([1, 3, 5, 7].map((d) => chordNote("F#7", d, 3)), ["F#3", "A#3", "C#4", "E4"]);
  assert.equal(follow(["Am F"], ["1:16"], 2), "A2:8 F2:8");
  assert.equal(follow(["C", "G"], ["1:4 r:4 5:8"], 3), "C3:4 r:4 G3:8 | G3:4 r:4 D4:8");
  assert.throws(() => chordNote("H", 1, 2));
});

test("どの曲も 1 周 18〜50 秒で、どのトラックも小節（16 ステップ）にそろう（拍子の違う 2 曲は全体の長さが 16 の倍数）。太鼓は太鼓のトラックだけ", () => {
  for (const [id, song] of Object.entries({ ...NORMAL_SONGS, ...BOSS_SONGS })) {
    const ms = songMs(song);
    assert.ok(ms >= 18000 && ms <= 50000, `${id} ${ms}`);
    for (const t of song.tracks) {
      if (id in LAST_FLOOR_SONGS) assert.equal(parseTrack(t.notes).length % 16, 0, id);
      else for (const bar of t.notes.split("|")) assert.equal(16 % parseTrack(bar).length, 0, `${id} ${bar}`);
      for (const n of parseTrack(t.notes).notes) assert.equal(n.drum !== undefined, t.wave === "drum", id);
    }
  }
});
