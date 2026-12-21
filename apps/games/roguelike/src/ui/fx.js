import { SUPPORT, ELEMENT_FX } from "../data/element-fx.js";
import { attackPose, damageColor, recoil, frameOf, unitAt, bloodOf, visibleAt } from "./combat-fx.js";
// 演出（GD 13 章）: 前後の state の事実（state.events）から演出を作り、時刻ごとの描き方を返す。DOM を使わない（描くのは fx-draw.js と board.js）。
import { createHitStop, createTimeline, reduceMotion } from "@kit/fx";
import { FX, COMBAT, CRITICAL_FX, FX_COLORS, FX_TEXT, FLOOR_BANNER, HUNGER_BANNER } from "../data/fx.js";
import { skillById } from "../data/skills.js";
import { ELEMENTS, SKILL_FX, lookOf } from "../data/skill-fx.js";
import { EPIC_STRIKE, epicLook } from "../data/epic-gear.js";
import { epicWeaponOf, leadsHits } from "./epic.js";
import { eventTimes, isShot } from "./fx-timing.js";
/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/log.js").UnitRef} UnitRef */
/** @typedef {import("@kit/grid").Point} Point */
/** @typedef {import("../data/skill-fx.js").Look} Look */
/**
 * タイムラインに入れる演出 1 つ。位置はマス。
 * @typedef {{ kind: "lunge", unit: UnitRef, dx: number, dy: number, amplitude: number }
 *   | { kind: "strike", at: Point, slash: boolean, flip?: boolean, angle: number, light: boolean }
 *   | { kind: "critical", at: Point, angle: number, seed: number, light: boolean }
 *   | { kind: "blink", unit: UnitRef, times: number, push?: Point }
 *   | { kind: "attackPose", unit: UnitRef, duration: number, leadMs: number, direction: Point }
 *   | { kind: "popup", at: Point, text: string, color: string, lane?: number, critical?: boolean, light?: boolean }
 *   | { kind: "particles", at: Point, seed: number, ghost?: { species:string, size?:number, shiny?:boolean, nushi?:boolean, disguised?:boolean, under?:number }, light?:boolean }
 *   | { kind: "glow", at: Point, color?: string }
 *   | { kind: "fallen", at: Point, species: string, size: number, waiting?: boolean, duration?: number, fade?: boolean, shiny?:boolean, nushi?:boolean, home?: Point | null, vinnagiForm?: number }
 *   | { kind: "shot", light?: boolean, at: Point, to: Point, look?: Look, item?: string }
 *   | { kind: "wave", light?: boolean, at: Point, look: Look, radius: number }
 *   | { kind: "burst", light?: boolean, at: Point, look: Look, seed: number, size?: number }
 *   | { kind: "blood", at: Point, dx: number, dy: number, color: string, count: number, seed: number, velocity?: number }
 *   | { kind: "shake", amplitude: number, angle?: number }
 *   | { kind: "flash", peak: number }
 *   | { kind: "banner", text: string, color: string }
 *   | { kind: "hold" }} Effect strike の flip は逆向きの斬撃、shot は at から to へ飛ぶもの（item は投げたアイテム）、wave は周りに広がる波、burst は属性の当たり（size は大きさの倍率）、blood は (dx, dy) へ飛ぶ血しぶき（GD 46 章）。hold はクリア / ゲームオーバー画面を出すのを待つ間
 */
/** @typedef {Extract<Effect, { kind: "strike" | "critical" | "popup" | "particles" | "glow" | "fallen" | "shot" | "wave" | "burst" | "blood" }>} Overlay 盤面の上に重ねて描くもの */
/**
 * ある時刻の描き方。
 * @typedef {object} FxFrame
 * @property {Point} shake 画面のずれ（マス）
 * @property {number} flash 画面全体のフラッシュの不透明度
 * @property {Record<string, Point>} offsets 駒（String(UnitRef)）のずれ（マス）
 * @property {Record<string, Point>} recoil 被弾だけの変位
 * @property {Record<string, true>} blinks 白く描く駒
 * @property {Record<string, import("./actor-motion.js").ActionPose>} poses 駒の戦闘ポーズと経過時間
 * @property {{ effect: Overlay, t: number }[]} overlays
 * @property {{ text: string, t: number, color: string } | null} banner 大きな名前の表示
 */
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
      if (!next.events.length) return;
      const visible = options.visibility?.(next) ?? (() => true);
      const light = options.reduced();
      const times = eventTimes(next.events);
      let lastCritical = -Infinity;
      next.events.forEach((e, i) => {
        if (options.off?.() && ["attack","damage","defeat","allyDown","venom","heal","skill","effect","throw","blast","guard","counter","crash"].includes(e.kind)) return;
        if (e.kind === "attack" || e.kind === "throw" || e.kind === "guard" || e.kind === "counter") {
          if (!visible(e.from) || !visible(e.to)) return;
        } else if (e.kind !== "danger" && "at" in e && !visible(e.at)) return;
        if (e.kind === "effect" && e.from && !visible(e.from)) return;
        if (e.kind === "blast" && !e.cells.some(visible)) return;
        const { start, hit } = times[i];
        /** @type {(effect: Effect, duration: number, delay?: number) => void} */
        const add = (effect, duration, delay = 0) => {
          if (light && (effect.kind === "burst" || effect.kind === "wave" || effect.kind === "shot")) effect.light = true;
          const track = effect.kind === "blink" || effect.kind === "lunge" || effect.kind === "attackPose" ? actors : timeline;
          track.add(effect, duration, now, { delay: start + delay, speed });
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
            const lunge = tune(FX.lunge);
            add({ kind: "lunge", unit: e.attacker, dx: e.to.x - e.from.x, dy: e.to.y - e.from.y, amplitude: lunge.amplitude }, lunge.duration);
            const hitAt = hit - start;
            const look = e.skill ? lookOf(e.skill) : null;
            const shot = isShot(e);
            const pose = attackPose(e.attacker, e.from, e.to, shot ? 0 : hitAt);
            add(pose, pose.duration);
            if (look && shot) add({ kind: "shot", at: e.from, to: e.to, look }, hitAt);
            if (!e.hit) { add({ kind: "popup", at: e.to, text: FX_TEXT.miss, color: FX_COLORS.miss }, FX.popup.duration, hitAt); break; }
            const angle = Math.atan2(e.to.y - e.from.y, e.to.x - e.from.x);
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
              const slash = e.attacker === "player" || next.allies.some(a => a.id === e.attacker);
              add({ kind: "strike", at: e.to, slash, angle, light }, FX.strike.duration, hitAt);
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
            if (ally) add({ kind: "fallen", at: e.at, species: ally.species, size: 1, duration, fade: true, shiny: ally.shiny, nushi: ally.nushi }, duration, FX.lunge.duration / 2);
            add({ kind: "particles", at: e.at, seed: e.id }, duration, FX.lunge.duration / 2);
            break;
          }
          case "defeat": {
            const unit = prev.monsters.find(m => m.id === e.id);
            const ghost = unit ?? (e.species ? { species: e.species, size: e.size } : undefined);
            const trialArt = unit?.vinnagiForm === undefined ? {} : { vinnagiForm: unit.vinnagiForm };
            if (ghost && prev !== next && hit > 0 && !unit?.disguised && !unit?.under) {
              timeline.add({ kind: "fallen", at: e.at, species: ghost.species, size: ghost.size ?? 1, waiting: true, shiny: unit?.shiny, nushi: unit?.nushi, home: unit?.home, ...trialArt }, hit, now, { speed });
            }
            add({ kind: "particles", at: e.at, seed: e.id, light, ghost }, FX.defeat.duration, FX.lunge.duration / 2);
            if (e.boss) {
              const flash = tune(FX.bossDefeat.flash);
              add({ kind: "flash", peak: flash.peak }, flash.duration, FX.lunge.duration / 2);
              const duration = FX.bossDefeat.endDelay + flash.duration;
              if (e.species) add({ kind: "fallen", at: e.at, species: e.species, size: e.size ?? 1, duration, ...trialArt }, duration, FX.lunge.duration / 2);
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
            add({ kind: "popup", at, text: FX_TEXT.heal(e.amount), color: FX_COLORS.heal }, FX.popup.duration);
            break;
          }
          case "damage": {
            const blink = tune(FX.blink);
            const { again } = e;
            const wait = again ? hit - start : 0;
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
          case "venom": { // 毒のダメージ: 紫に光って点滅し、「毒 −8」を出す（GD 121 章）
            const blink = tune(FX.blink);
            add({ kind: "glow", at: e.at, color: FX_COLORS.poison }, FX.venom.glow);
            add({ kind: "blink", unit: e.unit, times: blink.times }, blink.duration);
            add({ kind: "popup", at: e.at, text: FX_TEXT.venom(e.amount), color: FX_COLORS.poison }, FX.venom.popup);
            break;
          }
          case "effect":
            if (e.effect === "boost") {
              add({ kind: "burst", at: e.at, look: SUPPORT.boost, seed: i }, ELEMENT_FX.supportMs);
              break;
            }
            if (e.effect === "sleep" || e.effect === "poison" || e.effect === "bind" || e.effect === "enchant" || e.effect === "haze" || e.effect === "weaken") {
              const wait = isShot(e) ? hit - start : 0;
              if (isShot(e)) add({ kind: "shot", at: e.from, to: e.at, look: lookOf(e.skill) }, wait);
              if (e.effect === "weaken") add({ kind: "burst", at: e.at, look: SUPPORT.weaken, seed: i }, ELEMENT_FX.supportMs, wait);
              else if (e.skill) add({ kind: "burst", at: e.at, look: lookOf(e.skill), seed: e.at.x * 31 + e.at.y + i }, SKILL_FX.hit.duration, wait);
              add({ kind: "popup", at: e.at, text: FX_TEXT[e.effect], color: FX_COLORS[e.effect] }, FX.popup.duration, wait);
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
          case "nushi": { // ぬしが現れた（GD 32 章）: フラッシュと文字。階に入ったときは景色の名前のあとに出す
            const after = next.events.some((x) => x.kind === "floor") ? FLOOR_BANNER.duration : 0;
            const flash = tune(FX.nushi.flash);
            add({ kind: "flash", peak: flash.peak }, flash.duration, after);
            add({ kind: "banner", text: e.name ?? FX_TEXT.nushi, color: FX_COLORS.nushi }, FX.nushi.banner, after);
            break;
          }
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
          case "hint": add({ kind: "banner", text: e.text, color: FX_COLORS.hint }, FX.hint.banner); break;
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
    /** @param {number} now @returns {boolean} 終了画面を出すのを待っているか */
    holding: (now) => timeline.active(now).some((a) => a.data.kind === "hold"),
    clear() { timeline.clear(); actors.clear(); hitStop.clear(); },
  };
}
