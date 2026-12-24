// 大技の演出の組み立て（GD 249.7）: ため → 決め → 余韻を、今ある閃光・揺れ・停止・踏み込み・数字と、大技だけの形（art-draw.js）に分ける。DOM を使わない。
import { chebyshev } from "@kit/grid";
import { ART_FX, ART_LINGER, ART_TIME } from "../data/art-fx.js";
import { FX, FX_COLORS, FX_TEXT } from "../data/fx.js";
import { SKILL_FX } from "../data/skill-fx.js";
import { skillById } from "../data/skills.js";
import { attackPose, bloodOf, damageColor, recoil } from "./combat-fx.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./fx-types.js").Effect} Effect */
/** 大技だけの形。look は色、size は大きさの倍率、light は動きを減らす（止まった光） @typedef {{ kind: "art", shape: "gather" | "burst" | "line" | "shatter" | "moon" | "ring" | "slash" | "tornado" | "wave" | "pillar" | "pulse" | "flame" | "call", at: Point, look: import("../data/art-fx.js").ArtColors, seed: number, light: boolean, size?: number, angle?: number }} ArtEffect */
/** at は大技の初めからの時刻 @typedef {{ effect: Effect, duration: number, at: number }} Cue */

/**
 * 大技 1 回分の演出。off（戦闘演出 OFF）なら名前の帯だけ、light（軽量・動きを減らす）なら帯と止まった光と数字だけ。
 * @param {import("./art-timing.js").ArtShow} show
 * @param {GameState} next
 * @param {GameState} prev
 * @param {{ light: boolean, off: boolean, visible: (at: Point) => boolean }} options
 * @returns {{ cues: Cue[], stop: { at: number, duration: number } | null }}
 */
export function artCues(show, next, prev, { light, off, visible }) {
  const { look: { colors, scene, blow = 1 }, strike, total, hits, leads } = show;
  /** @type {Cue[]} */
  const cues = [];
  /** 全体の長さをはみ出さない @type {(effect: Effect, duration: number, at?: number) => void} */
  const add = (effect, duration, at = 0) => { cues.push({ effect, at, duration: Math.min(duration, total - at) }); };
  add({ kind: "banner", text: skillById(show.skill).name, color: colors.core, band: colors.main }, total);
  if (off) return { cues, stop: null };
  const home = { x: next.player.x, y: next.player.y };
  let seed = next.turn * 7;
  /** @type {(shape: ArtEffect["shape"], at: Point, duration: number, time: number, more?: Partial<ArtEffect>) => void} */
  const art = (shape, at, duration, time, more) => add({ kind: "art", shape, at, look: colors, seed: seed++, light, ...more }, duration, time);
  const attacks = next.events.slice(show.cast, show.end).filter((e) => e.kind === "attack");
  const party = [next.player, ...next.allies].map(({ x, y }) => ({ x, y }));

  if (!light) {
    add({ kind: "dim", peak: ART_FX.dim.peak, rise: ART_FX.dim.inMs / total, hold: strike / total }, total);
    art("gather", home, ART_TIME.charge, 0);
    add({ kind: "flash", peak: ART_FX.flash.peak }, ART_FX.flash.duration, strike);
    add({ kind: "shake", amplitude: ART_FX.shake.amplitude }, ART_FX.shake.duration, strike);
    leads.forEach((at, i) => { // 決めに向かって強くなる
      const { from, to, duration } = ART_FX.lead;
      add({ kind: "shake", amplitude: from + (to - from) * (i + 1) / leads.length }, duration, at);
    });
  }

  attacks.forEach((e, i) => {
    if (e.kind !== "attack" || !visible(e.to)) return;
    const at = hits[i];
    const last = at === strike;
    const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
    const near = visible(e.from);
    if (scene === "line") {
      art("line", e.to, ART_FX.line.duration, at, { angle });
      if (e.hit) art("shatter", e.to, ART_FX.line.shatter, light ? at : at + ART_FX.line.shatterDelay);
    }
    if (scene === "cross") {
      art("slash", e.to, ART_FX.cross.duration, at, { angle: (i % 2 ? -1 : 1) * ART_FX.cross.tilt });
      if (last) art("tornado", e.to, ART_FX.cross.tornado, at);
    }
    if (e.hit) art("burst", e.to, ART_FX.burst.duration, at, { size: blow * (last ? 1 : ART_FX.burst.small), angle });
    if (!light && near) {
      if (scene === "hunt") {
        const { dash, gap, trail } = ART_FX.hunt;
        add({ kind: "lunge", unit: e.attacker, dx: e.to.x - e.from.x, dy: e.to.y - e.from.y, amplitude: Math.max(FX.lunge.amplitude, Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y) - gap), trail }, dash, at - dash / 2);
      } else if (i === 0 || scene === "cross") add({ kind: "lunge", unit: e.attacker, dx: e.to.x - e.from.x, dy: e.to.y - e.from.y, amplitude: chebyshev(e.from, e.to) > 1 ? FX.lunge.amplitude : FX.support.lunge.amplitude }, FX.lunge.duration, at - FX.lunge.duration / 2);
      const pose = attackPose(e.attacker, e.from, e.to, FX.lunge.duration / 2);
      add(pose, pose.duration, at - FX.lunge.duration / 2);
    }
    if (!e.hit) { add({ kind: "popup", at: e.to, text: FX_TEXT.miss, color: FX_COLORS.miss }, FX.popup.duration, at); return; }
    if (!light) {
      add({ kind: "blink", unit: e.target, times: 1, push: recoil(e.to, e.from, e.damage, false) }, FX.blink.duration, at);
      const { max, duration } = SKILL_FX.blood;
      if (e.damage > 0) add({ kind: "blood", at: e.to, dx: e.to.x - e.from.x, dy: e.to.y - e.from.y, color: bloodOf(next, prev, e.target), count: max, seed: seed++ }, duration, at);
    }
    const dealt = e.damage > 0;
    const { sides, outward } = ART_FX.popup;
    const shift = scene === "moon" ? Math.sign(e.to.x - e.from.x) * outward : attacks.length > 1 ? sides[i % sides.length] : 0;
    add({ kind: "popup", at: e.to, light, text: dealt ? FX_TEXT.damage(e.damage) : FX_TEXT.blocked, color: dealt ? damageColor(e.target, e.critical === true) : FX_COLORS.miss, ...(dealt ? { rim: colors.main } : {}), shift }, total, at);
  });

  switch (scene) {
    case "moon":
      art("moon", home, ART_FX.moon.duration, light ? strike : strike - ART_FX.moon.lead);
      art("ring", home, ART_FX.moon.ringMs, strike, { size: ART_FX.moon.ring });
      break;
    case "bloom":
      art("wave", home, ART_FX.bloom.duration, strike);
      for (const p of party) if (visible(p)) art("pillar", p, ART_FX.bloom.pillarMs, strike);
      break;
    case "beat":
      hits.forEach((at) => art("pulse", home, at === strike ? total : ART_FX.beat.duration, at, { size: at === strike ? ART_FX.beat.radius : ART_FX.beat.first }));
      for (const p of party) if (visible(p)) art("flame", p, ART_FX.beat.flame, strike);
      break;
    case "hunt": {
      const foe = attacks[0];
      if (foe?.kind === "attack" && visible(foe.to)) art("call", foe.to, hits[0] - ART_TIME.charge / 2, light ? 0 : ART_TIME.charge / 2);
    }
  }
  const boss = next.events.slice(show.cast, show.end).some((e) => e.kind === "defeat" && e.boss);
  if (boss) add({ kind: "hold" }, total);
  if (next.status === "dead") add({ kind: "hold" }, total); // 大技を見せてから、終了画面を出す
  return { cues, stop: light ? null : { at: strike, duration: ART_FX.stop } };
}

/**
 * 大技の演出を流す。
 * @param {import("./art-timing.js").ArtShow} show @param {GameState} next @param {GameState} prev @param {Parameters<typeof artCues>[3]} options
 * @param {(effect: Effect, duration: number, at: number) => void} put @param {(at: number, duration: number) => void} freeze 盤面を止める
 */
export function playArt(show, next, prev, options, put, freeze) {
  const { cues, stop } = artCues(show, next, prev, options);
  for (const c of cues) put(c.effect, c.duration, c.at);
  if (stop) freeze(stop.at, stop.duration);
}

/**
 * 若葉の息吹が続いているターンの小さな光: 回復した者の足元に出す。
 * @param {GameState} next @param {GameState} prev @param {number} i 回復の事実の番目 @param {Point} at @param {boolean} light
 * @param {(effect: ArtEffect, duration: number) => void} add 息吹の回復でなければ呼ばない（同じ者の最後の回復だけに出す）
 */
export function breathLight(next, prev, i, at, light, add) {
  const heal = next.events[i];
  if (!prev.breath || heal.kind !== "heal" || next.events.findLastIndex((e) => e.kind === "heal" && e.unit === heal.unit) !== i) return;
  add({ kind: "art", shape: "pillar", at, look: ART_LINGER.breath, seed: i, light, size: ART_FX.heal.scale }, ART_FX.heal.duration);
}
