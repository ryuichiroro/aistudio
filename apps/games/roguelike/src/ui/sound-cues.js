// 音を鳴らすきっかけ（GD 14 章）: 前後の state と action から効果音と遅れ（P7 の演出と同じ時刻）を、state から BGM を決める。
// 音の設定の保存もここ。DOM も音も使わない（鳴らすのは ui/sound.js）。
import { createStore } from "@kit/storage";
import { isSoundSettings, parseTrack, songLength, stepSeconds } from "@kit/sound";
import { stairsSealed } from "../core/units.js";
import { FX } from "../data/fx.js";
import { artShow } from "./art-timing.js";
import { eventTimes } from "./fx-timing.js";
import { bagTotal } from "../core/bag.js";
import { epicWeaponOf, leadsHits } from "./epic.js";
import { SFX_LIMIT, SOUND_SETTINGS } from "../data/sound.js";
import { speciesById } from "../data/monsters.js";
import { bossInfo } from "../data/bosses.js";
import { NUSHI_DUEL, NUSHI_SONG } from "../data/nushi.js";
import { MIDBOSS_MUSIC, uniqueMidBoss } from "../data/midbosses.js";
import { inRoom as inside } from "../core/lords.js";
import { nushiInRoom } from "../core/nushi-notice.js";
import { floorSong, themeById } from "../data/themes/index.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("../data/sound.js").SfxName} SfxName */
/** @typedef {import("@kit/sound").SoundSettings} SoundSettings */
/** @typedef {{ name: SfxName, delay: number, speed?: number }} Cue delay はミリ秒。speed は音そのものも縮める倍率（大技の早送り） */
/** @typedef {{ kind: "normal", song: string } | { kind: "boss", song: string } | { kind: "title" } | { kind: "stop" } | null} MusicChoice null は今の曲のまま。normal の song は通常曲の名前 */

/**
 * 1 回の更新で鳴らす効果音。演出（ui/fx.js）と同じく、時刻は fx-timing.js で決める（命中は踏み込みの半分か、飛んで着いたとき）。speed は早送りの倍率。
 * @param {GameState} prev
 * @param {GameState} next
 * @param {Action} action
 * @param {number} speed
 * @returns {Cue[]}
 */
export function soundCues(prev, next, action, speed) {
  /** @type {Cue[]} */
  const cues = [];
  /** @type {(name: SfxName, delay?: number) => void} */
  const cue = (name, delay = 0) => cues.push({ name, delay: delay / speed });
  const ate = isMeal(prev, next, action);
  if (ate) cue("eat");
  const times = eventTimes(next.events);
  const show = artShow(next.events);
  if (show) { // 大技: 技・振り・当たりの音の代わりに、専用の音だけを鳴らす（GD 249.7）
    const { sfx } = show.look;
    /** @param {SfxName} name @param {number} at */
    const art = (name, at) => cues.push({ name, delay: at / speed, ...(speed === 1 ? {} : { speed }) });
    art(sfx.rise, 0);
    for (const at of show.leads) art(sfx.hit ?? sfx.strike, at);
    art(sfx.strike, show.strike);
  }
  next.events.forEach((e, i) => {
    if (show?.owned.has(i)) {
      if (e.kind === "attack" && !e.hit) cue("miss", times[i].hit);
      return;
    }
    const { start: base, hit } = times[i];
    switch (e.kind) {
      case "attack":
        cue("swing", base);
        cue(!e.hit ? "miss" : e.target === "player" ? "hurt" : "hit", hit);
        if (epicWeaponOf(e, next, prev) && leadsHits(next.events, i)) cue("epicHit", hit);
        break;
      case "throw": cue("swing", base); break;
      case "defeat": cue("defeat", hit); break;
      case "allyDown": cue("allyDown", hit); break;
      case "levelUp": cue("levelUp", base + FX.lunge.duration); break;
      case "damage":
        if (e.again) cue("swing", base);
        cue("hit", e.again ? hit : base);
        break;
      case "effect": if (!ate) cue(e.effect === "blast" ? "blast" : "use", base); break;
      case "crash": cue("hit", base); break;
      case "bossRoom": cue("bossAppear", base); break;
      case "danger": cue("bossAppear", base); break; // ぬし専用モンスターの住みかが近い（GD 91 章）
      case "phase": if (e.evolve) cue("evolve", base); break;
      case "heal": if (!ate) cue("heal", base); break; // 食べたときは明るい音を鳴らさない
      case "skill": cue("skill", base); break;
      case "hunger": cue("hunger", base); break;
      case "waypoint":
      case "chest": cue("unseal", base); break;
    }
  });
  const sameFloor = prev.floor === next.floor;
  if (next.floor > prev.floor) cue("stairs");
  if (sameFloor && stairsSealed(prev) && !stairsSealed(next)) cue("unseal", FX.defeat.duration);
  if (next.allies.length > prev.allies.length || (action.type === "recruit" && action.replace !== undefined && next.offer === null && prev.offer !== null)) cue("join");
  if (action.type === "fuse" && fuseTotal(next) > fuseTotal(prev)) cue("levelUp"); // 合成（GD 176 章）
  if (action.type === "farewell" && next.allies.length < prev.allies.length) cue("farewell");
  if ((action.type === "equip" || action.type === "wear" || action.type === "unequip" || action.type === "handOver") && gearKey(next) !== gearKey(prev)) cue("equip");
  const picked = choiceSound(prev, next, action);
  if (picked) cue(picked);
  if (action.type === "use" && !next.events.some((e) => e.kind === "heal" || e.kind === "effect" || e.kind === "damage" || e.kind === "throw")) cue("use");
  if (sameFloor && action.type !== "use" && action.type !== "unequip" && bagTotal(next) > bagTotal(prev)) cue("pickup");
  if (action.type === "move" && (next.player.x !== prev.player.x || next.player.y !== prev.player.y)) cue("step");
  if (prev.status === "playing" && next.status === "dead") cue("gameOver", FX.lunge.duration);
  if (prev.status === "playing" && next.status === "cleared") cue("clear", FX.bossDefeat.endDelay);
  /** @type {Record<string, number>} */
  const seen = {};
  return cues.filter((c) => (seen[c.name] = (seen[c.name] ?? 0) + 1) <= SFX_LIMIT.maxSame);
}

/**
 * スキルを覚えた・パッシブが身についたときの結果音。
 * @param {GameState} prev
 * @param {GameState} next
 * @param {Action} action
 * @returns {SfxName | null}
 */
function choiceSound(prev, next, action) {
  if (next === prev) return null;
  if (action.type === "artPick") return "learn";
  if (action.type === "learn" && prev.skillOffer) return action.forget === null ? null : "learn";
  const option = action.type === "choose" ? prev.levelChoice?.options[action.index] : undefined;
  if (!option) return null;
  return option.kind === "passive" ? "passive" : next.skillOffer ? null : "learn";
}

/** @param {GameState} s 主人公と仲間の装備を比べるための文字列（付け外しはターンを使わないので、ターンでは分からない） */
const gearKey = (s) => JSON.stringify([s.player.equipment, ...s.allies.map((a) => a.equipment)]);

/**
 * BGM を変えるか。タイトルでは専用曲、終了画面では止める。新しい冒険や階が変わったときはその階の景色の通常曲（GD 23 章。2 曲ある景色は階ごとに交互。同じ曲なら変えない）、
 * ボス部屋にいる間はそのボスの曲（GD 25・186 章。形態が変わって曲が変われば切り替える）。ぬしがその階にいる間は緊急の曲、同じ部屋にいる間は対決の曲で、いなくなったら景色の曲に戻す（GD 32・187 章）。中ボスと戦っている間は、ぬしがいても中ボスの曲（GD 55 章）。state は読むだけ（ゲームの乱数を使わない）。
 * @param {GameState | null} prev 前に見た state（初めてなら null）
 * @param {GameState} next
 * @param {boolean} started 冒険を開始したか（終了画面を含む。タイトルなら false）
 * @param {MusicChoice} current 今流している曲
 * @returns {MusicChoice}
 */
export function chooseMusic(prev, next, started, current) {
  if (!started) return current?.kind === "title" ? null : { kind: "title" };
  if (next.status !== "playing") return current?.kind === "stop" ? null : { kind: "stop" };
  const fresh = !prev || prev.seed !== next.seed || next.turn < prev.turn || current === null || current.kind === "stop" || current.kind === "title";
  const boss = next.bossMet && (!next.bossRoom || inside(next.bossRoom, next.player)) ? next.monsters.find((m) => speciesById(m.species).boss) : undefined;
  const bossSong = boss && bossInfo(boss.species)?.song;
  if (bossSong) return current?.kind === "boss" && current.song === bossSong ? null : { kind: "boss", song: bossSong };
  const special = current?.kind === "boss" ? current.song : null;
  const wanted = fightsMidBoss(next) ? MIDBOSS_MUSIC.song : nushiSong(next);
  if (wanted) return special === wanted ? null : { kind: "boss", song: wanted };
  if (!fresh && special === null && prev.floor === next.floor) return null;
  const song = floorSong(themeById(next.theme), next.floor);
  return current?.kind === "normal" && current.song === song ? null : { kind: "normal", song };
}

/**
 * ぬしの曲（GD 187 章）: 同じ部屋にいれば対決の曲（ぬし専用モンスターを先に）、階のどこかにいるだけなら緊急の曲、いなければ null。ふつうのぬしは部屋を移ることがあるので、今いる部屋で決める。
 * @param {GameState} state
 * @returns {string | null}
 */
function nushiSong(state) {
  const near = nushiInRoom(state);
  if (near.length > 0) return near.some((m) => m.lair) ? NUSHI_DUEL.lord : NUSHI_DUEL.nushi;
  return state.monsters.some((m) => m.nushi) ? NUSHI_SONG : null;
}

/**
 * 中ボスと戦っている間か: 気づいた中ボス（影は除く）の部屋に主人公がいる（GD 186 章。部屋の外では、近くにいても流さない）。化ける中ボスは、正体を現した瞬間から（気づくのは次のターンなので待たない）。
 * @param {GameState} state
 * @returns {boolean}
 */
function fightsMidBoss(state) {
  return state.monsters.some(({ home, ...m }) => home !== null && !m.shade && !m.disguised && (m.alert !== undefined || uniqueMidBoss(m.species)?.style === "mimic") && state.map.rooms.some((r) => inside(r, home) && inside(r, state.player)));
}

/**
 * 音の設定の保存先（壊れた値・形の違う値は既定値）。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createSoundSettingsStore(storage) {
  return createStore({
    key: SOUND_SETTINGS.storeKey, version: SOUND_SETTINGS.version, validate: isSoundSettings, storage,
    defaults: /** @type {SoundSettings} */ (JSON.parse(JSON.stringify(SOUND_SETTINGS.defaults))),
  });
}

/**
 * 音量を刻みで上げ下げした設定（0〜1 に収め、上げたら消音を解く）。
 * @param {SoundSettings} s
 * @param {"bgm" | "se"} channel
 * @param {-1 | 1} dir
 * @returns {SoundSettings}
 */
export function stepVolume(s, channel, dir) {
  const volume = Math.round(Math.min(1, Math.max(0, s[channel].volume + dir * SOUND_SETTINGS.step)) * 100) / 100;
  return { ...s, [channel]: { volume, muted: dir > 0 ? false : s[channel].muted } };
}

/**
 * 「フォーカスが外れたら止める」を切り替えた設定（ない古い設定は ON とみなす）。
 * @param {SoundSettings} s
 * @returns {SoundSettings}
 */
export function togglePauseOnBlur(s) {
  return { ...s, pauseOnBlur: !(s.pauseOnBlur ?? true) };
}

/**
 * 消音を切り替えた設定。
 * @param {SoundSettings} s
 * @param {"bgm" | "se"} channel
 * @returns {SoundSettings}
 */
export function toggleMute(s, channel) {
  return { ...s, [channel]: { ...s[channel], muted: !s[channel].muted } };
}

/**
 * この 1 手で仲間を食べたか（GD 48 章。眠っていて食べられなかったターンは除く）。
 * @param {GameState} prev
 * @param {GameState} next
 * @param {Action} action
 * @returns {boolean}
 */
export function isMeal(prev, next, action) {
  const id = action.type === "eat" ? action.id : undefined;
  return id !== undefined && prev.allies.some((a) => a.id === id) && !next.allies.some((a) => a.id === id) && prev.player.ail.sleep === 0;
}

/** 早送りに合わせて音を縮める（高さは変えない） @param {readonly import("@kit/sound").Tone[]} tones @param {number} [speed] @returns {readonly import("@kit/sound").Tone[]} */
export const hasten = (tones, speed = 1) => (speed === 1 ? tones : tones.map((t) => ({ ...t, at: (t.at ?? 0) / speed, duration: t.duration / speed })));

/**
 * 曲 1 周の長さ（ミリ秒）。
 * @param {import("@kit/sound").Song} song
 * @returns {number}
 */
export function songMs(song) {
  return songLength(song.tracks.map((t) => parseTrack(t.notes))) * stepSeconds(song.bpm, song.stepsPerBeat) * 1000;
}

/** @param {GameState} state @returns {number} 仲間の合成値の合計 */
function fuseTotal(state) {
  return state.allies.reduce((n, a) => n + (a.fuse ?? 0), 0);
}
