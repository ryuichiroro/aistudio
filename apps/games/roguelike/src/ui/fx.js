import { SUPPORT, ELEMENT_FX } from "../data/element-fx.js";
import { attackPose, damageColor, recoil, frameOf, unitAt, bloodOf, visibleAt } from "./combat-fx.js";
// 演出（GD 13 章）: 前後の state の事実（state.events）から演出を作り、時刻ごとの描き方を返す。DOM を使わない（描くのは fx-draw.js と board.js）。
import { createHitStop, createTimeline, reduceMotion } from "@kit/fx";
import { FX, COMBAT, CRITICAL_FX, FX_COLORS, FX_TEXT, FLOOR_BANNER, HUNGER_BANNER } from "../data/fx.js";
import { skillById } from "../data/skills.js";
import { ELEMENTS, SKILL_FX, lookOf } from "../data/skill-fx.js";
import { EPIC_STRIKE, epicLook } from "../data/epic-gear.js";
import { epicWeaponOf, leadsHits } from "./epic.js";
import { burnRises } from "./burn-aura.js"; import { slashEffect } from "./fx-slash.js"; import { windEffects } from "./fx-wind.js"; import { breathLight, playArt } from "./art-show.js"; import { artShow } from "./art-timing.js";
import { eventTimes, isAct, isShot } from "./fx-timing.js"; import { hintStays } from "./fx-hint.js";
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/log.js").UnitRef} UnitRef */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("./fx-types.js").Effect} Effect */
/** @typedef {import("./fx-types.js").Overlay} Overlay */
/** @typedef {import("./fx-types.js").FxFrame} FxFrame */
/**
 * 演出の管理を作る。reduced() が true のときは揺れ・フラッシュ・踏み込みを弱く短く、点滅を 1 回にする。
 * @param {{ reduced: () => boolean, off?: () => boolean, visibility?: typeof visibleAt }} options
 */
export function createFx(options) {
  /** @type {ReturnType<typeof createTimeline<Effect>>} */
  const timeline = createTimeline();
  /** @type {ReturnType<typeof createTimeline<Effect>>} */
  const actors = createTimeline();
  const hitStop = createHitStop();
  /**
   * @template {{ duration: number, amplitude?: number, peak?: number, times?: number }} S
   * @param {S} spec
   * @returns {S}
   */
  const tune = (spec) => reduceMotion(spec, options.reduced(), FX.reduced);
  return {
    /**
     * next の事実から演出を足す。speed は早送りの倍率。
     * @param {GameState} next
     * @param {number} now
     * @param {number} speed
     * @param {GameState} [prev] 前の state（このターンに倒れた者の種族を知るため）
     */
    play(next, now, speed, prev = next) {
      timeline.remove((e) => e.kind === "banner" && e.by !== undefined && !hintStays(next, prev, e.by)); if (!next.events.length) return;
      const visible = options.visibility?.(next) ?? (() => true);
      const light = options.reduced();
      const times = eventTimes(next.events);
      const show = artShow(next.events); // 大技（GD 249.7）
      const put = (/** @type {Effect} */ effect, /** @type {number} */ duration, /** @type {number} */ delay) => (["blink", "lunge", "attackPose"].includes(effect.kind) ? actors : timeline).add(effect, duration, now, { delay, speed });
      if (show) playArt(show, next, prev, { light, off: !!options.off?.(), visible }, put, (at, duration) => hitStop.add(now + at / speed, duration / speed));
      let lastCritical = -Infinity; const rises = burnRises(prev);
      next.events.forEach((e, i) => {
        if (show?.owned.has(i)) return;
        if (options.off?.() && ["attack","damage","defeat","allyDown","venom","heal","skill","effect","throw","blast","guard","counter","crash","swap"].includes(e.kind)) return;
        if (e.kind === "attack" || e.kind === "throw" || e.kind === "guard" || e.kind === "counter") {
          if (!visible(e.from) || !visible(e.to)) return;
        } else if (e.kind !== "danger" && "at" in e && !visible(e.at)) return;
        if (e.kind === "effect" && e.from && !visible(e.from)) return;
        if (e.kind === "blast" && !e.cells.some(visible)) return;
        const { start, hit } = times[i];
        /** @type {(effect: Effect, duration: number, delay?: number) => void} */
        const add = (effect, duration, delay = 0) => {
          if (light && (effect.kind === "burst" || effect.kind === "wave" || effect.kind === "shot")) effect.light = true;
          put(effect, duration, start + delay);
        };
        /** 血しぶき: from から見て奥へ飛ぶ（from がなければ全方向） @type {(target: UnitRef, at: Point, damage: number, from?: Point, critical?: boolean) => void} */
        const bleed = (target, at, damage, from = at, critical = false) => {
          const b = SKILL_FX.blood;
          const count = Math.ceil(Math.min(b.max, b.base + damage * b.perDamage) * (light ? b.reduced : 1) * (critical ? CRITICAL_FX.blood.intensity : 1));
          const duration = critical ? CRITICAL_FX.blood.duration : b.duration;
          const velocity = critical ? CRITICAL_FX.particleVelocity : undefined;
          add({ kind: "blood", at, dx: at.x - from.x, dy: at.y - from.y, color: bloodOf(next, prev, target), count, seed: at.x * 31 + at.y * 17 + next.turn * 7 + i, velocity }, duration, e.kind === "attack" || (e.kind === "damage" && e.again) ? hit - start : 0);
        };
        switch (e.kind) {
          case "attack": {
            const lunge = tune(e.allySupport ? FX.support.lunge : FX.lunge);
            if (e.allySupport) add({ kind: "glow", at: e.from, color: FX_COLORS.support }, FX.support.glow); // 援護した仲間を光らせ、頭上に出す（GD 223 章）
            if (e.allySupport) add({ kind: "popup", at: e.from, text: FX_TEXT.support, color: FX_COLORS.support }, FX.support.popup);
            add({ kind: "lunge", unit: e.attacker, dx: e.to.x - e.from.x, dy: e.to.y - e.from.y, amplitude: lunge.amplitude }, lunge.duration);
            const hitAt = hit - start;
            const look = e.skill ? lookOf(e.skill) : null;
            const shot = isShot(e);
            const pose = attackPose(e.attacker, e.from, e.to, shot ? 0 : hitAt);
            add(pose, pose.duration);
            if (look && shot) add({ kind: "shot", at: e.from, to: e.to, look }, hitAt);
            if (!e.hit) { add({ kind: "popup", at: e.to, text: FX_TEXT.miss, color: FX_COLORS.miss }, FX.popup.duration, hitAt); break; }
            const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
            const slash = slashEffect(e, angle, light);
            if (slash) add(slash, slash.slash.duration, hitAt);
            if (e.critical) {
              const { duration } = tune(CRITICAL_FX);
              const { stop, shake } = CRITICAL_FX;
              const seed = e.to.x * 31 + e.to.y + next.turn * 7 + i;
              if (e.damage > 0) bleed(e.target, e.to, e.damage, e.from, true);
              add({ kind: "critical", at: e.to, angle, seed, light }, duration, hitAt);
              if (!light && hit - lastCritical >= stop + shake.duration) {
                lastCritical = hit;
                hitStop.add(now + hit / speed, stop / speed);
                add({ kind: "shake", amplitude: shake.amplitude, angle }, shake.duration, hitAt + stop);
              }
              add({ kind: "blink", unit: e.target, times: 0, push: recoil(e.to, e.from, e.damage, light) }, tune(COMBAT.recoil).duration, hitAt);
              const dealt = e.damage > 0;
              add({ kind: "popup", at: e.to, critical: dealt, light, text: dealt ? FX_TEXT.damage(e.damage) : FX_TEXT.blocked, color: dealt ? damageColor(e.target, true) : FX_COLORS.miss }, duration, hitAt);
              break;
            }
            const epic = epicWeaponOf(e, next, prev);
            if (epic) { // エピックの武器: 大きな赤い当たりが 2 つ重なり、輪が広がって画面が揺れる（GD 71 章）。スキルなら、その上にスキルの当たりも重ねる（GD 107 章）
              const red = epicLook(epic);
              const seed = e.to.x * 31 + e.to.y + i;
              const shake = tune(EPIC_STRIKE.shake);
              const flash = tune(EPIC_STRIKE.flash);
              add({ kind: "burst", at: e.to, look: red, seed, size: EPIC_STRIKE.size }, EPIC_STRIKE.duration, hitAt);
              add({ kind: "burst", at: e.to, look: { ...red, hit: "shards" }, seed: seed + 1, size: EPIC_STRIKE.echo.size }, EPIC_STRIKE.duration, hitAt + EPIC_STRIKE.echo.delay);
              add({ kind: "wave", at: e.to, look: red, radius: EPIC_STRIKE.wave }, EPIC_STRIKE.duration, hitAt);
              if (leadsHits(next.events, i)) {
                add({ kind: "shake", amplitude: shake.amplitude }, shake.duration, hitAt);
                add({ kind: "flash", peak: flash.peak }, flash.duration, hitAt);
              }
            }
            if (look) add({ kind: "burst", at: e.to, look, seed: e.to.x * 31 + e.to.y + i }, SKILL_FX.hit.duration, hitAt);
            if (!look) {
              const ours = e.attacker === "player" || next.allies.some(a => a.id === e.attacker);
              add({ kind: "strike", at: e.to, slash: ours, angle, light }, FX.strike.duration, hitAt);
            }
            if (e.damage > 0) bleed(e.target, e.to, e.damage, e.from);
            add({ kind: "blink", unit: e.target, times: tune(FX.blink).times, push: recoil(e.to, e.from, e.damage, light) }, tune(COMBAT.recoil).duration, hitAt);
            const color = damageColor(e.target, false);
            add({ kind: "popup", at: e.to, text: e.damage > 0 ? FX_TEXT.damage(e.damage) : FX_TEXT.blocked, color: e.damage > 0 ? color : FX_COLORS.miss }, FX.popup.duration, hitAt);
            break;
          }
          case "throw":
            add({ kind: "shot", at: e.from, to: e.to, item: e.item }, hit - start);
            break;
          case "allyDown": {
            const ally = prev.allies.find(a => a.id === e.id);
            const duration = FX.defeat.duration;
            if (ally) add({ kind: "fallen", at: e.at, species: ally.species, size: 1, duration, fade: true, shiny: ally.shiny, nushi: ally.nushi, elite: ally.elite }, duration, FX.lunge.duration / 2);
            add({ kind: "particles", at: e.at, seed: e.id }, duration, FX.lunge.duration / 2);
            break;
          }
          case "defeat": {
            const ghost = prev.monsters.find(m => m.id === e.id) ?? (e.species ? { species: e.species, size: e.size } : undefined);
            const unit = prev.monsters.find(m => m.id === e.id);
            if (ghost && prev !== next && hit > 0 && !unit?.disguised && !unit?.under) {
              timeline.add({ kind: "fallen", at: e.at, species: ghost.species, size: ghost.size ?? 1, waiting: true, shiny: unit?.shiny, nushi: unit?.nushi, elite: unit?.elite, home: unit?.home }, hit, now, { speed });
            }
            add({ kind: "particles", at: e.at, seed: e.id, light, ghost }, FX.defeat.duration, FX.lunge.duration / 2);
            if (e.boss) {
              const flash = tune(FX.bossDefeat.flash);
              add({ kind: "flash", peak: flash.peak }, flash.duration, FX.lunge.duration / 2);
              if (e.species) add({ kind: "fallen", at: e.at, species: e.species, size: e.size ?? 1, duration: FX.bossDefeat.endDelay + flash.duration }, FX.bossDefeat.endDelay + flash.duration, FX.lunge.duration / 2);
              timeline.add({ kind: "hold" }, FX.bossDefeat.endDelay, now); // 早送りしない
            }
            break;
          }
          case "levelUp": {
            const at = unitAt(next, e.unit);
            if (at && visible(at)) add({ kind: "glow", at }, FX.levelUp.duration, FX.lunge.duration);
            break;
          }
          case "heal": {
            const at = unitAt(next, e.unit) ?? unitAt(prev, e.unit);
            if (!at || !visible(at)) break;
            add({ kind: "burst", at, look: SUPPORT.heal, seed: i }, ELEMENT_FX.supportMs);
            breathLight(next, prev, i, at, light, add);
            add({ kind: "popup", at, text: FX_TEXT.heal(e.amount), color: FX_COLORS.heal }, FX.popup.duration);
            break;
          }
          case "damage": {
            const blink = tune(FX.blink);
            const { again } = e, wait = again ? hit - start : 0;
            if (again) { // 同じ相手への 2 発目: もう一度踏み込んで、逆向きに斬る（GD 80 章）
              const lunge = tune(FX.lunge);
              add({ kind: "lunge", unit: again.unit, dx: again.to.x - again.from.x, dy: again.to.y - again.from.y, amplitude: lunge.amplitude }, lunge.duration);
              const pose = attackPose(again.unit, again.from, again.to, wait);
              add(pose, pose.duration);
            }
            add({ kind: "strike", at: again?.to ?? e.at, slash: again !== undefined, light, angle: again ? Math.atan2(again.to.y - again.from.y, again.to.x - again.from.x) : 0, flip: again !== undefined }, FX.strike.duration, wait);
            if (e.amount > 0) bleed(e.target, e.at, e.amount);
            add({ kind: "blink", unit: e.target, times: blink.times, push: again && recoil(again.to, again.from, e.amount, light) }, blink.duration, wait);
            add({ kind: "popup", at: again ? { x: again.to.x + FX.again.shift, y: again.to.y } : e.at, text: e.amount > 0 ? FX_TEXT.damage(e.amount) : FX_TEXT.blocked, color: e.amount > 0 ? damageColor(e.target, false) : FX_COLORS.miss }, FX.popup.duration, wait);
            break;
          }
          case "venom": { // 毒（紫）か炎上（橙）のダメージ: 光って点滅し、「毒 −8」を出す（GD 121・262 章）
            const blink = tune(FX.blink), color = e.burn ? FX_COLORS.burn : FX_COLORS.poison;
            add({ kind: "glow", at: e.at, color }, FX.venom.glow);
            add({ kind: "blink", unit: e.unit, times: blink.times }, blink.duration);
            add({ kind: "popup", at: e.at, text: e.burn ? FX_TEXT.burnt(e.amount) : FX_TEXT.venom(e.amount), color }, FX.venom.popup);
            break;
          }
          case "effect":
            if (e.effect === "boost") { add({ kind: "burst", at: e.at, look: SUPPORT.boost, seed: i }, ELEMENT_FX.supportMs); break; }
            if (e.effect === "sleep" || e.effect === "poison" || e.effect === "bind" || e.effect === "enchant" || e.effect === "haze" || e.effect === "burn" || e.effect === "weaken") {
              const wait = isShot(e) ? hit - start : 0;
              if (isShot(e)) add({ kind: "shot", at: e.from, to: e.at, look: lookOf(e.skill) }, wait);
              if (e.effect === "weaken") add({ kind: "burst", at: e.at, look: SUPPORT.weaken, seed: i }, ELEMENT_FX.supportMs, wait);
              else if (e.skill) add({ kind: "burst", at: e.at, look: lookOf(e.skill), seed: e.at.x * 31 + e.at.y + i }, SKILL_FX.hit.duration, wait);
              add({ kind: "popup", at: e.at, text: e.effect === "burn" ? FX_TEXT.burn(e.stage) : FX_TEXT[e.effect], color: FX_COLORS[e.effect] }, FX.popup.duration, wait);
              for (const r of rises(e, start + wait)) put(r.effect, r.duration, r.delay); // 足元の炎が燃え上がる（GD 262 章）
            }
            else if (e.effect === "warp") add({ kind: "particles", at: e.at, seed: e.at.x * 31 + e.at.y }, FX.defeat.duration);
            else {
              const near = next.events.some((x) => x.kind === "throw"); // はぜ玉は当たった所だけ、轟きの札は広く
              add({ kind: "wave", at: e.at, look: near ? ELEMENTS.fire : ELEMENTS.light, radius: near ? SKILL_FX.wave.radius : SKILL_FX.wave.blast }, SKILL_FX.wave.duration);
              const shake = tune(FX.blast.shake);
              const flash = tune(FX.blast.flash);
              add({ kind: "shake", amplitude: shake.amplitude }, shake.duration);
              add({ kind: "flash", peak: flash.peak }, flash.duration);
            }
            break;
          case "floor": // 階に入った: 景色の名前（GD 22.2）
            add({ kind: "banner", text: FX_TEXT.floor(e.floor, e.name), color: FX_COLORS.floorBanner }, FLOOR_BANNER.duration);
            break;
          case "hunger": // 満腹度の警告（GD 67 章）
            add({ kind: "banner", text: FX_TEXT.hunger[e.level], color: FX_COLORS.hunger[e.level] }, HUNGER_BANNER.duration);
            break;
          case "danger": { // ぬし専用モンスターの住みかに近づいた（GD 91 章）
            const flash = tune(FX.danger.flash);
            const shake = tune(FX.danger.shake);
            for (const n of [0, 1]) add({ kind: "flash", peak: flash.peak }, flash.duration, n * FX.danger.every);
            add({ kind: "shake", amplitude: shake.amplitude }, shake.duration);
            add({ kind: "banner", text: FX_TEXT.danger(e.stars), color: FX_COLORS.danger }, FX.danger.banner);
            break;
          }
          case "waypoint": // 道しるべが灯った（GD 53 章）
            add({ kind: "glow", at: e.at }, FX.levelUp.duration);
            add({ kind: "popup", at: e.at, text: FX_TEXT.waypoint(e.index + 1), color: FX_COLORS.glow }, FX.popup.duration);
            break;
          case "chest": // 宝箱が開いた（GD 108 章）
            add({ kind: "glow", at: e.at }, FX.levelUp.duration);
            add({ kind: "particles", at: e.at, seed: e.at.x * 31 + e.at.y }, FX.defeat.duration);
            add({ kind: "popup", at: e.at, text: FX_TEXT.chest, color: FX_COLORS.glow }, FX.popup.duration);
            break;
          case "notice": // 中ボスが気づいた: 頭上に「！」（GD 26.5）
            add({ kind: "popup", at: e.at, text: FX_TEXT.notice, color: FX_COLORS.notice }, FX.notice.duration);
            break;
          case "guard": case "counter": // かばった・反撃した者の頭上に出す（GD 164 章）
            add({ kind: "popup", at: e.from, text: FX_TEXT[e.kind], color: FX_COLORS.skill }, FX.notice.duration);
            break;
          case "swap": // 入れ替わった 2 つのマスの風（GD 249.3）
            for (const w of windEffects(e, next.hero, light)) if (visible(w.at)) add(w, w.wind.duration);
            break;
          case "crash": // 壁にぶつかった
            add({ kind: "popup", at: e.at, text: FX_TEXT.crash, color: FX_COLORS.notice }, FX.notice.duration);
            add({ kind: "particles", at: e.at, seed: e.at.x * 31 + e.at.y }, FX.defeat.duration);
            break;
          case "skill": // スキルの名前を使った者の上に出し、光らせる（効果は続く attack・heal・effect の演出）
            add({ kind: "popup", at: e.at, text: FX_TEXT.skill(skillById(e.skill).name), color: FX_COLORS.skill }, FX.popup.duration);
            add({ kind: "glow", at: e.at, color: lookOf(e.skill).colors[0] }, FX.skill.glow);
            if (["area", "daunt"].includes(skillById(e.skill).kind)) add({ kind: "wave", at: e.at, look: lookOf(e.skill), radius: (skillById(e.skill).range ?? 1) + SKILL_FX.wave.margin }, SKILL_FX.wave.duration);
            break;
          case "blast": { // 大ボスの予告した範囲攻撃（GD 25 章）
            const shake = tune(FX.blast.shake);
            const flash = tune(FX.blast.flash);
            add({ kind: "shake", amplitude: shake.amplitude }, shake.duration);
            add({ kind: "flash", peak: flash.peak }, flash.duration);
            for (const c of e.cells) if (visible(c)) add({ kind: "particles", at: c, seed: c.x * 31 + c.y }, FX.defeat.duration);
            break;
          }
          case "phase": { // 大ボスの関門と進化（evolve は属性。波が何度も広がる）
            const spec = e.evolve ? FX.evolve : FX.phase;
            const shake = tune(spec.shake);
            const flash = tune(spec.flash);
            add({ kind: "shake", amplitude: shake.amplitude }, shake.duration);
            add({ kind: "flash", peak: flash.peak }, flash.duration);
            add({ kind: "banner", text: e.name, color: e.evolve ? ELEMENTS[e.evolve].colors[0] : FX_COLORS.banner }, spec.banner);
            for (let n = 0; e.evolve && n < FX.evolve.waves; n++) add({ kind: "wave", at: e.at, look: ELEMENTS[e.evolve], radius: FX.evolve.radius }, SKILL_FX.wave.duration, n * FX.evolve.every);
            add({ kind: "particles", at: e.at, seed: e.at.x * 31 + e.at.y }, FX.defeat.duration);
            break;
          }
          case "hint": if (hintStays(next, prev, e.by)) add({ kind: "banner", text: e.text, color: FX_COLORS.hint, by: e.by }, FX.hint.banner); break;
          case "bossRoom": {
            const shake = tune(FX.bossEnter.shake);
            add({ kind: "shake", amplitude: shake.amplitude }, shake.duration);
            add({ kind: "banner", text: e.name, color: FX_COLORS.banner }, FX.bossEnter.banner);
            break;
          }
        }
      });
    },
    /**
     * now の描き方。
     * @param {number} now
     * @returns {FxFrame}
     */
    frame(now) {
      return frameOf([...actors.active(hitStop.time(now)), ...timeline.active(now)]);
    },
    /** @param {number} now @returns {number} ヒットストップを反映した盤面の描画時刻 */
    boardTime: (now) => hitStop.time(now),
    /** @param {number} now @returns {boolean} 動いている演出があるか */
    busy: (now) => timeline.busy(now) || actors.busy(now),
    /** @param {number} now 現在時刻 @returns {number} 表示中の演出数 */
    count: (now) => actors.active(hitStop.time(now)).filter(a => a.data.kind !== "attackPose").length + timeline.active(now).filter(a => a.data.kind !== "hold").length,
    /** @param {number} now @returns {boolean} 窓を待たせる演出が残っているか（始まる前も、ヒットストップで延びた分も含む。戦闘演出 OFF なら光は待たない。GD 256 章） */
    acting: (now) => timeline.busy(now, options.off?.() ? (e) => isAct(e) && e.kind !== "glow" : isAct) || actors.busy(hitStop.time(now)),
    clear() { timeline.clear(); actors.clear(); hitStop.clear(); },
  };
}
