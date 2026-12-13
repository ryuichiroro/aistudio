// 演出（GD 13 章）: 前後の state の事実（state.events）から演出を作り、時刻ごとの描き方を返す。DOM を使わない（描くのは fx-draw.js と board.js）。
import { createTimeline, reduceMotion, lungeOffset, shakeOffset, flashAlpha, blinkOn } from "@kit/fx";
import { FX, DAMAGE_COLORS, FX_COLORS, FX_TEXT, FLOOR_BANNER, HUNGER_BANNER } from "../data/fx.js";
import { skillById } from "../data/skills.js";
import { BLOOD_COLORS, ELEMENTS, SKILL_FX, lookOf } from "../data/skill-fx.js";
import { centerOf } from "../core/body.js";
import { speciesById } from "../data/monsters.js";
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
 *   | { kind: "strike", at: Point, slash: boolean, flip?: boolean }
 *   | { kind: "blink", unit: UnitRef, times: number }
 *   | { kind: "popup", at: Point, text: string, color: string }
 *   | { kind: "particles", at: Point, seed: number }
 *   | { kind: "glow", at: Point, color?: string }
 *   | { kind: "fallen", at: Point, species: string, size: number }
 *   | { kind: "shot", at: Point, to: Point, look?: Look, item?: string }
 *   | { kind: "wave", at: Point, look: Look, radius: number }
 *   | { kind: "burst", at: Point, look: Look, seed: number, size?: number }
 *   | { kind: "blood", at: Point, dx: number, dy: number, color: string, count: number, seed: number }
 *   | { kind: "shake", amplitude: number }
 *   | { kind: "flash", peak: number }
 *   | { kind: "banner", text: string, color: string }
 *   | { kind: "hold" }} Effect strike の flip は逆向きの斬撃、shot は at から to へ飛ぶもの（item は投げたアイテム）、wave は周りに広がる波、burst は属性の当たり（size は大きさの倍率）、blood は (dx, dy) へ飛ぶ血しぶき（GD 46 章）。hold はクリア / ゲームオーバー画面を出すのを待つ間
 */
/** @typedef {Extract<Effect, { kind: "strike" | "popup" | "particles" | "glow" | "fallen" | "shot" | "wave" | "burst" | "blood" }>} Overlay 盤面の上に重ねて描くもの */
/**
 * ある時刻の描き方。
 * @typedef {object} FxFrame
 * @property {Point} shake 画面のずれ（マス）
 * @property {number} flash 画面全体のフラッシュの不透明度
 * @property {Record<string, Point>} offsets 駒（String(UnitRef)）のずれ（マス）
 * @property {Record<string, true>} blinks 白く描く駒
 * @property {{ effect: Overlay, t: number }[]} overlays
 * @property {{ text: string, t: number, color: string } | null} banner 大きな名前の表示
 */

/**
 * 演出の管理を作る。reduced() が true のときは揺れ・フラッシュ・踏み込みを弱く短く、点滅を 1 回にする。
 * @param {{ reduced: () => boolean }} options
 */
export function createFx(options) {
  /** @type {ReturnType<typeof createTimeline<Effect>>} */
  const timeline = createTimeline();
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
      const times = eventTimes(next.events);
      next.events.forEach((e, i) => {
        const { start, hit } = times[i];
        /** @type {(effect: Effect, duration: number, delay?: number) => void} */
        const add = (effect, duration, delay = 0) => timeline.add(effect, duration, now, { delay: start + delay, speed });
        /** 血しぶき: from から見て奥へ飛ぶ（from がなければ全方向） @type {(target: UnitRef, at: Point, damage: number, from?: Point) => void} */
        const bleed = (target, at, damage, from = at) => {
          const b = SKILL_FX.blood;
          const count = Math.ceil(Math.min(b.max, b.base + damage * b.perDamage) * (options.reduced() ? b.reduced : 1));
          add({ kind: "blood", at, dx: at.x - from.x, dy: at.y - from.y, color: bloodOf(next, prev, target), count, seed: at.x * 31 + at.y * 17 + next.turn * 7 + i }, b.duration, e.kind === "attack" || (e.kind === "damage" && e.again) ? hit - start : 0);
        };
        switch (e.kind) {
          case "attack": {
            const lunge = tune(FX.lunge);
            add({ kind: "lunge", unit: e.attacker, dx: e.to.x - e.from.x, dy: e.to.y - e.from.y, amplitude: lunge.amplitude }, lunge.duration);
            const hitAt = isShot(e) ? hit - start : lunge.duration / 2;
            const look = e.skill ? lookOf(e.skill) : null;
            const epic = epicWeaponOf(e, next, prev);
            if (look && isShot(e)) add({ kind: "shot", at: e.from, to: e.to, look }, hitAt);
            if (!e.hit) { add({ kind: "popup", at: e.to, text: FX_TEXT.miss, color: FX_COLORS.miss }, FX.popup.duration, hitAt); break; }
            const blink = tune(FX.blink);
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
            else if (!epic) add({ kind: "strike", at: e.to, slash: e.target !== "player" }, FX.strike.duration, hitAt);
            if (e.damage > 0) bleed(e.target, e.to, e.damage, e.from);
            add({ kind: "blink", unit: e.target, times: blink.times }, blink.duration, hitAt);
            const color = e.target === "player" ? FX_COLORS.playerDamage : damageColor(e.damage);
            add({ kind: "popup", at: e.to, text: e.damage > 0 ? FX_TEXT.damage(e.damage) : FX_TEXT.blocked, color: e.damage > 0 ? color : FX_COLORS.miss }, FX.popup.duration, hitAt);
            break;
          }
          case "throw":
            add({ kind: "shot", at: e.from, to: e.to, item: e.item }, hit - start);
            break;
          case "allyDown": add({ kind: "particles", at: e.at, seed: e.id }, FX.defeat.duration, FX.lunge.duration / 2); break;
          case "defeat":
            add({ kind: "particles", at: e.at, seed: e.id }, FX.defeat.duration, FX.lunge.duration / 2);
            if (e.boss) {
              const flash = tune(FX.bossDefeat.flash);
              add({ kind: "flash", peak: flash.peak }, flash.duration, FX.lunge.duration / 2);
              if (e.species) add({ kind: "fallen", at: e.at, species: e.species, size: e.size ?? 1 }, FX.bossDefeat.endDelay + flash.duration); // やられのコマ
              timeline.add({ kind: "hold" }, FX.bossDefeat.endDelay, now); // 早送りしない
            }
            break;
          case "levelUp": {
            const at = unitAt(next, e.unit);
            if (at) add({ kind: "glow", at }, FX.levelUp.duration, FX.lunge.duration);
            break;
          }
          case "heal":
            add({ kind: "popup", at: unitAt(next, e.unit) ?? next.player, text: FX_TEXT.heal(e.amount), color: FX_COLORS.heal }, FX.popup.duration);
            break;
          case "damage": {
            const blink = tune(FX.blink);
            const { again } = e;
            const wait = again ? hit - start : 0;
            if (again) { // 同じ相手への 2 発目: もう一度踏み込んで、逆向きに斬る（GD 80 章）
              const lunge = tune(FX.lunge);
              add({ kind: "lunge", unit: again.unit, dx: again.to.x - again.from.x, dy: again.to.y - again.from.y, amplitude: lunge.amplitude }, lunge.duration);
            }
            add({ kind: "strike", at: again?.to ?? e.at, slash: again !== undefined, flip: again !== undefined }, FX.strike.duration, wait);
            if (e.amount > 0) bleed(e.target, e.at, e.amount);
            add({ kind: "blink", unit: e.target, times: blink.times }, blink.duration, wait);
            add({ kind: "popup", at: again ? { x: again.to.x + FX.again.shift, y: again.to.y } : e.at, text: e.amount > 0 ? FX_TEXT.damage(e.amount) : FX_TEXT.blocked, color: e.amount > 0 ? damageColor(e.amount) : FX_COLORS.miss }, FX.popup.duration, wait);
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
            if (e.effect === "sleep" || e.effect === "poison" || e.effect === "bind" || e.effect === "enchant" || e.effect === "haze" || e.effect === "weaken") {
              const wait = isShot(e) ? hit - start : 0;
              if (isShot(e)) add({ kind: "shot", at: e.from, to: e.at, look: lookOf(e.skill) }, wait);
              if (e.skill) add({ kind: "burst", at: e.at, look: lookOf(e.skill), seed: e.at.x * 31 + e.at.y + i }, SKILL_FX.hit.duration, wait);
              add({ kind: "popup", at: e.at, text: FX_TEXT[e.effect], color: FX_COLORS[e.effect] }, FX.popup.duration, wait);
            }
            else if (e.effect === "boost") add({ kind: "glow", at: e.at }, FX.levelUp.duration);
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
            for (const c of e.cells) add({ kind: "particles", at: c, seed: c.x * 31 + c.y }, FX.defeat.duration);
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
      /** @type {FxFrame} */
      const out = { shake: { x: 0, y: 0 }, flash: 0, offsets: {}, blinks: {}, overlays: [], banner: null };
      for (const { data: e, t } of timeline.active(now)) {
        switch (e.kind) {
          case "lunge": out.offsets[String(e.unit)] = lungeOffset(t, e.dx, e.dy, e.amplitude); break;
          case "blink": if (blinkOn(t, e.times)) out.blinks[String(e.unit)] = true; break;
          case "shake": { const s = shakeOffset(t, e.amplitude); out.shake = { x: out.shake.x + s.x, y: out.shake.y + s.y }; break; }
          case "flash": out.flash = Math.max(out.flash, flashAlpha(t, e.peak)); break;
          case "banner": out.banner = { text: e.text, t, color: e.color }; break;
          case "hold": break;
          default: out.overlays.push({ effect: e, t });
        }
      }
      return out;
    },
    /** @param {number} now @returns {boolean} 動いている演出があるか */
    busy: (now) => timeline.busy(now),
    /** @param {number} now @returns {boolean} 終了画面を出すのを待っているか */
    holding: (now) => timeline.active(now).some((a) => a.data.kind === "hold"),
    clear: () => timeline.clear(),
  };
}

/**
 * 駒の今の位置。いなければ null。
 * @param {GameState} state
 * @param {UnitRef} unit
 * @returns {Point | null}
 */
function unitAt(state, unit) {
  if (unit === "player") return state.player;
  const u = state.allies.find((a) => a.id === unit) ?? state.monsters.find((m) => m.id === unit);
  return u ? centerOf(u) : null;
}

/**
 * 血しぶきの色（系統ごと）。このターンに倒れた者は前の state から探す。
 * @param {GameState} next
 * @param {GameState} prev
 * @param {UnitRef} unit
 * @returns {string}
 */
function bloodOf(next, prev, unit) {
  const found = [...next.monsters, ...next.allies, ...prev.monsters, ...prev.allies].find((u) => u.id === unit);
  return BLOOD_COLORS[unit === "player" || !found ? "player" : speciesById(found.species).lineage];
}

/** ダメージの数字の色: 30 を超えたら黄色、50 を超えたら赤（主人公が受けたものはいつも赤なので使わない。GD 87 章） @param {number} damage @returns {string} */
export function damageColor(damage) {
  return DAMAGE_COLORS.find((c) => damage > c.over)?.color ?? FX_COLORS.damage;
}
