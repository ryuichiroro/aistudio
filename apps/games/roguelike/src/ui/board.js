// 盤面をドット絵で canvas に描く（ボス部屋の絵・オーラ・演出を含む）。描画のみ。
import { monsterLook } from "./nushi-look.js";
import { NUSHI_PAD } from "../data/nushi-look.js";
import { drawEffectMarks, unitEffects } from "./effects.js";
import { themeKey } from "../data/themes/index.js";
import { pickFrame } from "@kit/pixel";
import { pointToCell } from "@kit/input";
import { SPRITE_SIZE, IDLE_FRAME_MS, MONSTER_SPRITES, ITEM_SPRITES, SEAL_SPRITE, GRAVE_SPRITE, CHEST_SPRITE, SHRINE_SPRITE, WAYPOINT_SPRITE } from "../data/sprites/index.js";
import { UNKNOWN_COLOR, BOARD_VIEW } from "../data/view.js";
import { boardRange, fitScale, scrollOffset } from "./camera.js";
import { ambientParticles, themeTileLayers } from "./scenery.js";
import { inCells, sizeOf } from "../core/body.js";
import { partyView } from "../core/vision.js";
import { stairsSealed } from "../core/units.js";
import { TILE } from "../data/dungeon.js";
import { dotScale, spriteCanvas, makePixelated, whitePalette } from "./sprite-cache.js";
import { bossTileLayers, drawBossMarks } from "./boss-room.js";
import { drawFlash, drawOverlays } from "./fx-draw.js";
import { speciesById } from "../data/monsters.js";
import { heroImage, heroFrame, nextMotion } from "./hero.js";
import { drawGearMarks } from "./gear-marks.js";
import { drawAllyRing, drawItemShadow, drawItemGlint, drawPreview } from "./board-marks.js";
import { drawFoeBar } from "./foe-hp.js";
import { drawFloorMarks, drawMirror, drawMound } from "./midboss-marks.js";
import { SEEN_SHADE, CHARGE_AURA, CROWN_AURA, FORM_AURA, MIDBOSS_MARKS, MIGHTY_AURA } from "../data/board-view.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { itemById } from "../data/items.js";
import { auraMotes, drawAuraGlow, drawCrown, drawMotes, hasAura, isCrowned, isMighty } from "./rank-aura.js";
import { EPIC_GEAR } from "../data/epic-gear.js";
import { wearsEpic } from "./epic.js";
import { drawStars, itemSparkle, sparkleStars } from "./sparkle.js";
import { cellHash } from "./scenery.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("./fx.js").FxFrame} FxFrame */

/**
 * 盤面を作る。element（枠）を置いた大きさいっぱいに canvas を広げ、プレイヤー中心にスクロールして描く。
 * 拡大率はデバイスピクセルで整数倍なのでぼけない。枠の大きさが変わったら onResize を呼ぶ。
 * @param {() => void} onResize 枠の大きさが変わったとき（描き直しを頼む）
 * @returns {{ element: HTMLElement, draw: (state: GameState, timeMs: number, fx: FxFrame | null, facing: import("@kit/grid").Dir, reduced?: boolean, foeHp?: boolean) => void, cellAt: (clientX: number, clientY: number) => import("@kit/grid").Point, cellRect: (cell: import("@kit/grid").Point) => { left: number, top: number, width: number, height: number }, setPreview: (cells: readonly import("@kit/grid").Point[] | null) => void }}
 * draw の fx はその時刻の演出（なければ null）、facing は主人公の向き、reduced は「動きを減らす」（景色の舞う粒を弱める。アイテムのきらめきは止め、キラキラは瞬かせない）、foeHp は敵の HP バーを出すか（GD 92 章）。
 * cellAt は最後に描いた範囲で引き、cellRect はマスの画面上の位置（ツールチップの基準）。setPreview はスキルの範囲（GD 27.1。次に描くときから）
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
  /** 最後に描いたときのスクロール位置と 1 マスの大きさ（デバイスピクセル）、CSS px あたりのデバイスピクセル */
  let view = { ox: 0, oy: 0, cell: SPRITE_SIZE, ratio: 1 };
  /** 主人公の動いた時刻 @type {import("./hero.js").HeroMotion | null} */
  let motion = null;
  /** スキルの範囲として盤面にうっすら出すマス @type {readonly import("@kit/grid").Point[] | null} */
  let preview = null;

  return {
    element,
    draw(state, timeMs, fx, facing, reduced = false, foeHp = true) {
      const { width, height } = state.map;
      const ratio = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.floor(element.clientWidth * ratio));
      const h = Math.max(1, Math.floor(element.clientHeight * ratio));
      const scale = fitScale(w, h, SPRITE_SIZE, BOARD_VIEW.minCells, (BOARD_VIEW.maxCellPx * ratio) / SPRITE_SIZE);
      const cell = SPRITE_SIZE * scale;
      view = { ox: scrollOffset(state.player.x, cell, w), oy: scrollOffset(state.player.y, cell, h), cell, ratio };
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
      const range = boardRange(state.player, width, height, Math.ceil(w / cell) + 2, Math.ceil(h / cell) + 2);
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
        if (sealed && state.map.tiles[i] === TILE.stairs) {
          ctx.drawImage(spriteCanvas(SEAL_SPRITE.rows, isVisible || !bossLayers ? SEAL_SPRITE.palettes.lit : SEAL_SPRITE.palettes.seen, scale), x * cell, y * cell);
        }
      }

      /**
       * 駒を描く。演出の踏み込みでずらし、点滅中は白く描く。
       * @param {readonly Pixmap[]} frames @param {Palette} palette @param {number} x @param {number} y @param {string} key @param {number} [size] 体の一辺のマス数（大物は 2 倍で描き、占める 4 マスとぴったり重なる）
       */
      const drawActor = (frames, palette, x, y, key, size = 1) => {
        const o = fx?.offsets[key] ?? { x: 0, y: 0 };
        const pal = fx?.blinks[key] ? whitePalette(palette) : palette;
        const px = Math.round((x + o.x) * cell);
        const py = Math.round((y + o.y) * cell);
        const rows = pickFrame(frames, timeMs, IDLE_FRAME_MS);
        if (rows.length === SPRITE_SIZE + NUSHI_PAD.top) { // ぬしの絵は、角の分だけ体のマスの外へはみ出す（GD 88 章）
          ctx.drawImage(spriteCanvas(rows, pal, scale * size), px - NUSHI_PAD.side * scale * size, py - NUSHI_PAD.top * scale * size);
          return;
        }
        ctx.drawImage(spriteCanvas(rows, pal, dotScale(rows, scale * size)), px, py, cell * size, cell * size);
      };
      /** 色違いのキラキラ。踏み込みにも付いていく @param {import("../core/monster.js").Monster | import("../core/monster.js").Ally} m */
      const drawShiny = (m) => {
        if (!m.shiny) return;
        const o = fx?.offsets[String(m.id)] ?? { x: 0, y: 0 };
        drawStars(ctx, sparkleStars("shiny", m.id, timeMs, reduced), (m.x + o.x) * cell, (m.y + o.y) * cell, cell * sizeOf(m), scale * sizeOf(m));
      };
      /** S ランクの金色のオーラ（GD 48 章）と、中ボス・大ボス・ぬしの赤いオーラ（GD 51 章。両方なら赤い光に金の粒も）。back は体を包む光、そうでなければ前に重ねる粒 @param {import("../core/monster.js").Monster | import("../core/monster.js").Ally} m @param {boolean} back @param {import("./rank-aura.js").AuraStyle} [style] 赤いオーラの代わり */
      const drawRank = (m, back, style = MIGHTY_AURA) => {
        const mighty = isMighty(m);
        const ranked = hasAura(m);
        if (!mighty && !ranked) return;
        const o = fx?.offsets[String(m.id)] ?? { x: 0, y: 0 };
        const left = (m.x + o.x) * cell;
        const top = (m.y + o.y) * cell;
        const body = cell * sizeOf(m);
        const dot = scale * sizeOf(m);
        const crowned = isCrowned(m); // ランク S の中ボスは、さらに派手に（GD 111 章）
        if (back && crowned) drawCrown(ctx, left, top, body, dot, timeMs, reduced);
        if (back) { drawAuraGlow(ctx, left, top, body, timeMs, reduced, mighty ? style : undefined); return; }
        if (mighty) drawMotes(ctx, auraMotes(m.id, timeMs, reduced, style), left, top, body, dot, style);
        if (ranked) drawMotes(ctx, auraMotes(m.id, timeMs, reduced, crowned ? CROWN_AURA : undefined), left, top, body, dot);
      };
      /** エピックの赤いオーラ（GD 71 章。床のアイテムと、着けている者） @param {number} x @param {number} y @param {number} seed @param {boolean} back @param {import("./rank-aura.js").AuraStyle} style */
      const drawEpic = (x, y, seed, back, style) => {
        if (back) drawAuraGlow(ctx, x * cell, y * cell, cell, timeMs, reduced, style);
        else drawMotes(ctx, auraMotes(seed, timeMs, reduced, style), x * cell, y * cell, cell, scale, style);
      };
      if (state.bossRoom) drawBossMarks(ctx, state, visible, cell, scale, timeMs);
      for (const fallen of fx?.overlays ?? []) { // 倒れた大ボス（やられのコマ）
        const e = fallen.effect;
        if (e.kind !== "fallen") continue;
        const down = MONSTER_SPRITES[e.species]?.down;
        if (down) ctx.drawImage(spriteCanvas(down, MONSTER_SPRITES[e.species].palette, dotScale(down, scale * e.size)), (e.at.x - (e.size - 1) / 2) * cell, (e.at.y - (e.size - 1) / 2) * cell, cell * e.size, cell * e.size);
      }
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
        if (epic) drawEpic(it.x, it.y, cellHash(it.x, it.y), true, EPIC_GEAR.floorAura);
        drawItemShadow(ctx, it.x * cell, it.y * cell, cell);
        ctx.drawImage(spriteCanvas(sprite.rows, sprite.palette, scale), it.x * cell, it.y * cell);
        const rare = itemSparkle(itemById(it.kind).rarity);
        if (rare) drawStars(ctx, sparkleStars(rare, cellHash(it.x, it.y), timeMs, reduced), it.x * cell, it.y * cell, cell, scale);
        else if (!reduced) drawItemGlint(ctx, it, cell, scale, timeMs);
        if (epic) drawEpic(it.x, it.y, cellHash(it.x, it.y), false, EPIC_GEAR.floorAura);
      }
      for (const m of state.monsters) {
        if (m.disguised) continue;
        const seen = inCells(visible, m, width);
        if (m.under) { if (seen) drawMound(ctx, m, cell); continue; }
        const sprite = MONSTER_SPRITES[m.species];
        const look = monsterLook(m);
        const charging = m.home && (m.charge ?? 0) > 0 && uniqueMidBoss(m.species)?.style === "charge";
        const aura = charging ? CHARGE_AURA : FORM_AURA[m.species] ?? MIGHTY_AURA;
        const frames = sprite.attack && fx?.offsets[String(m.id)] ? [sprite.attack] : look.frames; // 踏み込み中は攻撃のコマ
        if (seen) drawRank(m, true, aura);
        if (m.shade) ctx.globalAlpha = MIDBOSS_MARKS.shadeAlpha;
        if (m.aloft) ctx.globalAlpha = MIDBOSS_MARKS.aloftAlpha;
        if (seen) drawActor(frames, look.palette, m.x, m.y, String(m.id), sizeOf(m));
        ctx.globalAlpha = 1;
        if (seen) { drawRank(m, false, aura); drawShiny(m); }
        if (seen && m.facing) drawMirror(ctx, m, cell, scale);
      }
      for (const a of state.allies) { // 仲間は離れていても、いつも見える（GD 76 章）
        const look = monsterLook(a);
        const o = fx?.offsets[String(a.id)] ?? { x: 0, y: 0 }; // 輪は踏み込みにも付いていく
        const ring = (/** @type {boolean} */ front) => drawAllyRing(ctx, Math.round((a.x + o.x) * cell), Math.round((a.y + o.y) * cell), cell, scale, front);
        const epic = wearsEpic(a.equipment) && !isMighty(a) && !hasAura(a); // もうオーラのある仲間には重ねない
        if (epic) drawEpic(a.x + o.x, a.y + o.y, a.id, true, EPIC_GEAR.wornAura);
        drawRank(a, true);
        ring(false);
        drawActor(look.frames, look.palette, a.x, a.y, String(a.id));
        ring(true);
        drawRank(a, false);
        if (epic) drawEpic(a.x + o.x, a.y + o.y, a.id, false, EPIC_GEAR.wornAura);
        drawShiny(a);
        drawGearMarks(ctx, a.equipment, a.x * cell, a.y * cell, cell, scale);
      }
      const lunge = fx?.offsets.player;
      motion = nextMotion(motion, state.player, timeMs);
      const { pose, index } = heroFrame(motion, timeMs, lunge !== undefined);
      const hero = heroImage(state.player.equipment, facing, pose, index);
      const heroEpic = wearsEpic(state.player.equipment);
      const step = lunge ?? { x: 0, y: 0 };
      if (heroEpic) drawEpic(state.player.x + step.x, state.player.y + step.y, 0, true, EPIC_GEAR.wornAura);
      drawActor([hero.rows], hero.palette, state.player.x, state.player.y, "player");
      if (heroEpic) drawEpic(state.player.x + step.x, state.player.y + step.y, 0, false, EPIC_GEAR.wornAura);
      for (const u of [...state.monsters.filter((m) => !m.disguised && !m.under && inCells(visible, m, width)), ...state.allies.filter((a) => visible.has(a.y * width + a.x)), state.player]) {
        drawEffectMarks(ctx, unitEffects(state, u), u.x * cell, u.y * cell, scale); // 一時的な効果の印（GD 62 章）
      }
      if (foeHp) for (const m of state.monsters) if (inCells(visible, m, width)) drawFoeBar(ctx, state, m, fx?.offsets[String(m.id)] ?? { x: 0, y: 0 }, cell, scale);
      if (preview) drawPreview(ctx, preview, cell, scale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (const p of ambientParticles(themeKey(state.theme, state.look), w, h, cell, timeMs, reduced)) {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (!fx) return;
      ctx.setTransform(1, 0, 0, 1, Math.round(-view.ox + shake.x * cell), Math.round(-view.oy + shake.y * cell));
      drawOverlays(ctx, fx.overlays, cell);
      drawFlash(ctx, fx.flash, w, h);
    },
    setPreview(cells) { preview = cells && cells.length > 0 ? cells : null; },
    cellRect(c) {
      const r = canvas.getBoundingClientRect();
      const size = view.cell / view.ratio;
      return { left: r.left + (c.x * view.cell - view.ox) / view.ratio, top: r.top + (c.y * view.cell - view.oy) / view.ratio, width: size, height: size };
    },
    cellAt(clientX, clientY) {
      return pointToCell(clientX, clientY, canvas.getBoundingClientRect(), { offsetX: view.ox, offsetY: view.oy, cellSize: view.cell, pixelRatio: view.ratio });
    },
  };
}
