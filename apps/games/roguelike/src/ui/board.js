import { HERO_LOOK } from "../data/hero-look.js";
// 盤面をドット絵で canvas に描く（ボス部屋の絵・オーラ・演出を含む）。描画のみ。
import { drawEffectMarks, unitEffects } from "./effects.js";
import { themeKey } from "../data/themes/index.js";
import { actorPainter } from "./actor-draw.js";
import { trackMotion } from "./actor-motion.js";
import { pointToCell } from "@kit/input";
import { SPRITE_SIZE, ITEM_SPRITES, SEAL_SPRITE, GRAVE_SPRITE, CHEST_SPRITE, SHRINE_SPRITE, WAYPOINT_SPRITE } from "../data/sprites/index.js";
import { UNKNOWN_COLOR } from "../data/view.js";
import { boardRange, lookOffset, scrollOffset } from "./camera.js";
import { boardCell } from "./layout.js";
import { currentUiScale, pixelRatio } from "./ui-scale.js";
import { ambientParticles, themeTileLayers } from "./scenery.js";
import { inCells, sizeOf } from "../core/body.js";
import { partyView } from "../core/vision.js";
import { stairsSealed } from "../core/units.js";
import { TILE } from "../data/dungeon.js";
import { spriteCanvas, makePixelated } from "./sprite-cache.js";
import { bossTileLayers, drawBossMarks } from "./boss-room.js";
import { drawFlash, drawOverlays } from "./fx-draw.js";
import { speciesById } from "../data/monsters.js";
import { drawGearMarks } from "./gear-marks.js";
import { drawItemShadow, drawItemGlint, drawOfferHeart, drawQuarryMark, drawReach, unitMark } from "./board-marks.js";
import { drawFoeBar } from "./foe-hp.js";
import { drawFloorMarks, drawMirror, drawMound } from "./midboss-marks.js";
import { ART_FX, ART_LINGER } from "../data/art-fx.js";
import { drawBeatAura } from "./art-draw.js";
import { drawFoeState } from "./foe-marks.js";
import { SEEN_SHADE, CHARGE_AURA, FORM_AURA, MIDBOSS_MARKS, MIGHTY_AURA } from "../data/board-view.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { itemById } from "../data/items.js";
import { auraPainter } from "./actor-aura.js";
import { hasAura, isMighty } from "./rank-aura.js";
import { auraOf, rankOf } from "../core/stats.js";
import { EPIC_GEAR } from "../data/epic-gear.js";
import { wearsEpic } from "./epic.js";
import { drawStars, itemSparkle, sparkleStars } from "./sparkle.js";
import { cellHash } from "./scenery.js";
import { drawMeat, drawMindMarks } from "./hunger-mind-draw.js";
import { drawEntrances, drawGround } from "./ground.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("./fx.js").FxFrame} FxFrame */

/**
 * 盤面を作る。element（枠）を置いた大きさいっぱいに canvas を広げ、プレイヤー中心にスクロールして描く。
 * 拡大率はデバイスピクセルで整数倍なのでぼけない。枠の大きさが変わったら onResize を呼ぶ。
 * @param {() => void} onResize 枠の大きさが変わったとき（描き直しを頼む）
 * @returns {{ element: HTMLElement, draw: (state: GameState, timeMs: number, fx: FxFrame | null, facing: import("@kit/grid").Dir, reduced?: boolean, foeHp?: boolean, heroLook?: import("../data/hero-look.js").HeroLook, quality?: import("./ss-aura.js").Quality) => void, cellAt: (clientX: number, clientY: number) => import("@kit/grid").Point, touchAt: (clientX: number, clientY: number) => import("@kit/grid").Point | null, cellRect: (cell: import("@kit/grid").Point) => { left: number, top: number, width: number, height: number }, setPreview: (reach: import("../core/skill-choice.js").SkillReach | null) => void, setLook: (drag: import("./camera.js").Offset | null) => void }}
 * draw の fx はその時刻の演出（なければ null）、facing は主人公の向き、reduced は「動きを減らす」（景色の舞う粒を弱める。アイテムのきらめきは止め、キラキラは瞬かせない）、foeHp は敵の HP バーを出すか（GD 92 章）、quality は「戦闘演出」の設定（SS のオーラに効く。GD 191 章）。
 * cellAt は最後に描いた範囲で引き、touchAt は指で押した位置（マス単位の小数。最後に押したのがマウスなら null）、cellRect はマスの画面上の位置（ツールチップの基準）。setPreview はスキルの範囲（GD 27.1）、setLook は見渡すためにつかんで動かした量（画面の px。null で主人公が中心に戻る。GD 251 章）。どちらも次に描くときから
 * マスは盤面に入る範囲だけを調べ、景色（state.theme）の絵で描く（GD 22.2）
 */
export function createBoard(onResize) {
  const element = document.createElement("div");
  Object.assign(element.style, { position: "relative", overflow: "hidden", background: UNKNOWN_COLOR, minWidth: "0", minHeight: "0" });
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", display: "block" });
  makePixelated(canvas);
  element.append(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("createBoard: 2d context を取得できません");
  new ResizeObserver(onResize).observe(element);
  let pointer = "mouse"; // 最後に押した指の種類
  element.addEventListener("pointerdown", (e) => { pointer = e.pointerType; });
  /** 最後に描いたときのスクロール位置と 1 マスの大きさ（デバイスピクセル）、CSS px あたりのデバイスピクセル */
  let view = { ox: 0, oy: 0, cell: SPRITE_SIZE, ratio: 1 };
  /** 駒の向きと歩き始めの時刻 @type {Map<number | "player", import("./actor-motion.js").Motion>} */
  let motions = new Map();
  /** @type {GameState | null} */
  let previousState = null;
  /** 使う前に盤面に出す、スキルの届く範囲 @type {import("../core/skill-choice.js").SkillReach | null} */
  let preview = null;
  /** @type {import("./camera.js").Offset | null} */
  let look = null;

  return {
    element,
    draw(state, timeMs, fx, facing, reduced = false, foeHp = true, heroLook = HERO_LOOK.default, quality = "normal") {
      const { width, height } = state.map;
      const ratio = pixelRatio();
      const { width: w, height: h, cell } = boardCell({ width: element.clientWidth, height: element.clientHeight }, ratio, currentUiScale(), element.dataset.phone === "true");
      const scale = cell / SPRITE_SIZE;
      const base = { x: scrollOffset(state.player.x, cell, w), y: scrollOffset(state.player.y, cell, h) };
      const dots = ratio / currentUiScale(); // 画面の px あたり
      const at = look ? lookOffset(state, base, { x: look.x * dots, y: look.y * dots }, cell, { width: w, height: h }) : base;
      view = { ox: at.x, oy: at.y, cell, ratio };
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        canvas.style.width = `${w / ratio}px`;
        canvas.style.height = `${h / ratio}px`;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = UNKNOWN_COLOR;
      ctx.fillRect(0, 0, w, h);
      const shake = fx ? fx.shake : { x: 0, y: 0 };
      ctx.setTransform(1, 0, 0, 1, Math.round(-view.ox + shake.x * cell), Math.round(-view.oy + shake.y * cell));

      const visible = new Set(partyView(state));
      const sealed = stairsSealed(state);
      const boss = state.bossRoom ? state.monsters.find((m) => speciesById(m.species).boss)?.species : undefined;
      const range = boardRange({ x: Math.floor((at.x + w / 2) / cell), y: Math.floor((at.y + h / 2) / cell) }, width, height, Math.ceil(w / cell) + 2, Math.ceil(h / cell) + 2);
      /** 見えていないが覚えているマス（ボス部屋は今までどおり暗い絵なので除く） @type {import("@kit/grid").Point[]} */
      const shaded = [];
      for (let y = range.y0; y <= range.y1; y++) for (let x = range.x0; x <= range.x1; x++) {
        const i = y * width + x;
        const isVisible = visible.has(i);
        if (!isVisible && state.seen[i] !== 1) continue;
        const bossLayers = state.bossRoom && bossTileLayers(state.bossRoom, state.map.tiles[i], x, y, isVisible, timeMs, boss);
        const layers = bossLayers || themeTileLayers(themeKey(state.theme, state.look), state.map.tiles[i], x, y, true);
        if (!isVisible && !bossLayers) shaded.push({ x, y });
        for (const l of layers) ctx.drawImage(spriteCanvas(l.rows, l.palette, scale), x * cell, y * cell);
        if (!bossLayers) drawGround(ctx, state, x, y, cell, scale);
        if (sealed && state.map.tiles[i] === TILE.stairs) {
          ctx.drawImage(spriteCanvas(SEAL_SPRITE.rows, isVisible || !bossLayers ? SEAL_SPRITE.palettes.lit : SEAL_SPRITE.palettes.seen, scale), x * cell, y * cell);
        }
      }
      drawEntrances(ctx, state, cell, scale);

      const painter = actorPainter(ctx, cell, timeMs, fx);
      const aura = auraPainter(ctx, cell, scale, timeMs, fx, reduced, quality);
      drawBossMarks(ctx, state, visible, cell, scale, timeMs);
      /** @param {import("@kit/grid").Point} p */
      const visibleFx = p => visible.has(Math.round(p.y) * width + Math.round(p.x));
      for (const w of state.waypoints ?? []) {
        const i = w.y * width + w.x;
        const look = WAYPOINT_SPRITE.palettes;
        if (visible.has(i) || state.seen[i] === 1) ctx.drawImage(spriteCanvas(WAYPOINT_SPRITE.rows, w.lit ? look.lit : look.dark, scale), w.x * cell, w.y * cell);
      }
      for (const c of state.chests ?? []) {
        if (visible.has(c.y * width + c.x) || state.seen[c.y * width + c.x] === 1) ctx.drawImage(spriteCanvas(CHEST_SPRITE.rows, CHEST_SPRITE.palettes.lit, scale), c.x * cell, c.y * cell);
      }
      for (const c of state.shrines ?? []) { // 授けの石（GD 158 章）
        if (visible.has(c.y * width + c.x) || state.seen[c.y * width + c.x] === 1) ctx.drawImage(spriteCanvas(SHRINE_SPRITE.rows, SHRINE_SPRITE.palettes.lit, scale), c.x * cell, c.y * cell);
      }
      for (const g of state.graves ?? []) {
        if (visible.has(g.y * width + g.x) || state.seen[g.y * width + g.x] === 1) ctx.drawImage(spriteCanvas(GRAVE_SPRITE.rows, GRAVE_SPRITE.palettes.lit, scale), g.x * cell, g.y * cell);
      }
      ctx.globalAlpha = SEEN_SHADE.alpha;
      ctx.fillStyle = SEEN_SHADE.color;
      for (const p of shaded) ctx.fillRect(p.x * cell, p.y * cell, cell, cell);
      ctx.globalAlpha = 1;
      drawFloorMarks(ctx, state, (x, y) => visible.has(y * width + x), cell, scale, timeMs);
      const disguises = state.monsters.flatMap((m) => (m.disguised ? [{ kind: uniqueMidBoss(m.species)?.disguise ?? "", x: m.x, y: m.y }] : [])); // 化けた中ボスはアイテムに見せる
      for (const it of [...state.items, ...disguises]) {
        if (!visible.has(it.y * width + it.x)) continue;
        const sprite = ITEM_SPRITES[it.kind];
        if (!sprite) continue;
        const epic = itemById(it.kind).rarity === "epic";
        if (epic) aura.epic(it.x, it.y, cellHash(it.x, it.y), true, EPIC_GEAR.floorAura);
        drawItemShadow(ctx, it.x * cell, it.y * cell, cell);
        ctx.drawImage(spriteCanvas(sprite.rows, sprite.palette, scale), it.x * cell, it.y * cell);
        const rare = itemSparkle(itemById(it.kind).rarity);
        if (rare) drawStars(ctx, sparkleStars(rare, cellHash(it.x, it.y), timeMs, reduced), it.x * cell, it.y * cell, cell, scale);
        else if (!reduced) drawItemGlint(ctx, it, cell, scale, timeMs);
        if (epic) aura.epic(it.x, it.y, cellHash(it.x, it.y), false, EPIC_GEAR.floorAura);
      }
      if (previousState && (state.seed !== previousState.seed || state.floor !== previousState.floor || state.turn < previousState.turn)) motions.clear();
      previousState = state;
      const previousMotions = motions;
      motions = new Map();
      /** @param {number | "player"} id @param {import("@kit/grid").Point} at */
      const follow = (id, at) => {
        const motion = trackMotion(previousMotions.get(id) ?? null, at, timeMs);
        motions.set(id, motion);
        return motion;
      };
      const seenMonsters = state.monsters.filter(m => !m.disguised && inCells(visible, m, width));
      const foes = seenMonsters.filter(m => !m.under).map(m => {
        const motion = follow(m.id, m);
        const charging = m.home && (m.charge ?? 0) > 0 && uniqueMidBoss(m.species)?.style === "charge";
        return { m, style: charging ? CHARGE_AURA : FORM_AURA[m.species] ?? MIGHTY_AURA, actor: painter.monster({ ...m, ...motion, facing: m.facing ?? motion.facing, asleep: m.ail.sleep > 0 || m.sleep > 0 || m.dormant }) };
      });
      const allies = state.allies.map(a => {
        const o = fx?.offsets[String(a.id)] ?? { x: 0, y: 0 };
        const epic = wearsEpic(a.equipment) && !isMighty(a) && (!hasAura(a) || auraOf(rankOf(a.ivs)) !== null); // もう丸い光のある仲間には重ねない（SS の炎とは両方出す）
        return { a, epic, x: a.x + o.x, y: a.y + o.y, actor: painter.monster({ ...a, ...follow(a.id, a), asleep: a.ail.sleep > 0 }) };
      });
      const player = painter.hero({ ...state.player, ...follow("player", state.player), id: "player", facing, asleep: state.player.ail.sleep > 0 }, heroLook);
      const fallen = painter.fallenActors(visibleFx);
      fallen("shadow");
      for (const { actor } of foes) actor.shadow();
      for (const { actor } of allies) actor.shadow();
      player.shadow();
      // 後ろのオーラ → 仲間の輪 → 駒の絵の順（GD 219 章）。輪がオーラに埋もれず、どの駒の絵も隠さない
      for (const { m, actor, style } of foes) aura.rank(m, actor.figure, true, style);
      for (const { a, epic, x, y, actor } of allies) {
        if (epic) aura.epic(x, y, a.id, true, EPIC_GEAR.wornAura);
        aura.rank(a, actor.figure, true);
      }
      if (quality !== "off") for (const u of [state.player, ...state.allies]) { // 群れの鼓動が続いている間の光（GD 249.7）
        const o = fx?.offsets[u === state.player ? "player" : String(/** @type {import("../core/monster.js").Ally} */ (u).id)] ?? { x: 0, y: 0 };
        if (u.beat) drawBeatAura(ctx, u.x + o.x, u.y + o.y, cell, timeMs, reduced || quality === "light", ART_LINGER.beat);
      }
      const hero = { ...state.player, id: /** @type {const} */ ("player") };
      const inSight = (/** @type {import("@kit/grid").Point} */ p) => visible.has(p.y * width + p.x);
      for (const u of [...foes.map(({ m }) => m), ...state.allies.filter(inSight), hero]) aura.burn(u, true); // 状態異常の印と同じ相手だけ
      for (const { a, actor } of allies) if (unitMark(state, a) === "ally") actor.ring();
      fallen("draw");
      for (const m of seenMonsters) if (m.under) drawMound(ctx, m, cell);
      for (const { m, actor, style } of foes) {
        if (m.shade) ctx.globalAlpha = MIDBOSS_MARKS.shadeAlpha;
        if (m.aloft) ctx.globalAlpha = MIDBOSS_MARKS.aloftAlpha;
        actor.draw();
        ctx.globalAlpha = 1;
        aura.burn(m, false);
        aura.rank(m, actor.figure, false, style);
        aura.shiny(m);
        if (m.facing) drawMirror(ctx, m, cell, scale);
        drawFoeState(ctx, m, cell, scale);
      }
      const asking = state.offer; // 倒した所に立って返事を待つ（GD 219 章）。倒れる演出の間は出さない
      const asker = asking && visible.has(asking.y * width + asking.x) && !fx?.overlays.some(({ effect: e }) => e.kind === "fallen" || (e.kind === "particles" && e.ghost))
        ? painter.monster({ ...asking, id: undefined, home: null }) : null;
      asker?.shadow();
      asker?.draw();
      for (const { a, epic, x, y, actor } of allies) { // 仲間は離れていても、いつも見える（GD 76 章）
        if (fx?.mind?.kind === "meat" && fx.mind.id === a.id) drawMeat(ctx, x * cell, y * cell, sizeOf(a) * cell);
        else {
          for (const { at, alpha } of fx?.trails[String(a.id)] ?? []) { // 残像
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(Math.round((a.x + at.x - x) * cell), Math.round((a.y + at.y - y) * cell));
            actor.draw();
            ctx.restore();
          }
          actor.draw();
        }
        aura.rank(a, actor.figure, false);
        if (inSight(a)) aura.burn(a, false);
        if (epic) aura.epic(x, y, a.id, false, EPIC_GEAR.wornAura);
        aura.shiny(a);
        drawGearMarks(ctx, a.equipment, a.x * cell, a.y * cell, cell, scale);
      }
      const heroEpic = wearsEpic(state.player.equipment);
      const step = fx?.offsets.player ?? { x: 0, y: 0 };
      if (heroEpic) aura.epic(state.player.x + step.x, state.player.y + step.y, 0, true, EPIC_GEAR.wornAura);
      player.draw();
      aura.burn(hero, false);
      if (heroEpic) aura.epic(state.player.x + step.x, state.player.y + step.y, 0, false, EPIC_GEAR.wornAura);
      if (asker) drawOfferHeart(ctx, asker.figure); // 上のマスの駒に隠れないよう、駒のあとに描く
      for (const u of [...foes.map(({ m }) => m), ...state.allies.filter(inSight), state.player]) {
        if ("species" in u && u.id === state.quarry?.id) drawQuarryMark(ctx, u, cell, scale);
        drawEffectMarks(ctx, unitEffects(state, u), u.x * cell, u.y * cell, scale); // 一時的な効果の印（GD 62 章）
      }
      if (foeHp) for (const m of state.monsters) if (inCells(visible, m, width)) drawFoeBar(ctx, state, m, fx?.offsets[String(m.id)] ?? { x: 0, y: 0 }, cell, scale);
      if (fx?.mind) drawMindMarks(ctx, state, fx.mind, cell);
      if (fx?.dim) { // 大技のため: 主人公だけを明るく残す
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = fx.dim;
        ctx.fillStyle = ART_FX.dim.color;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
        ctx.setTransform(1, 0, 0, 1, Math.round(-view.ox + shake.x * cell), Math.round(-view.oy + shake.y * cell));
        player.draw();
        aura.burn(hero, false);
      }
      if (preview) drawReach(ctx, preview, cell, scale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const p of ambientParticles(themeKey(state.theme, state.look), w, h, cell, timeMs, reduced)) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (!fx) return;
      ctx.setTransform(1, 0, 0, 1, Math.round(-view.ox + shake.x * cell), Math.round(-view.oy + shake.y * cell));
      drawOverlays(ctx, fx.overlays.filter(({effect}) => visibleFx(effect.at) && (effect.kind !== "shot" || visibleFx(effect.to))), cell);
      drawFlash(ctx, fx.flash, w, h);
    },
    setPreview(reach) { preview = reach; },
    setLook(drag) { look = drag; },
    cellRect(c) {
      const r = canvas.getBoundingClientRect();
      const ratio = view.ratio / currentUiScale(); // 画面の px あたり
      const size = view.cell / ratio;
      return { left: r.left + (c.x * view.cell - view.ox) / ratio, top: r.top + (c.y * view.cell - view.oy) / ratio, width: size, height: size };
    },
    touchAt(clientX, clientY) {
      if (pointer !== "touch") return null;
      const zero = this.cellRect({ x: 0, y: 0 });
      return { x: (clientX - zero.left) / zero.width, y: (clientY - zero.top) / zero.height };
    },
    cellAt(clientX, clientY) {
      return pointToCell(clientX, clientY, canvas.getBoundingClientRect(), { offsetX: view.ox, offsetY: view.oy, cellSize: view.cell, pixelRatio: view.ratio / currentUiScale() });
    },
  };
}
