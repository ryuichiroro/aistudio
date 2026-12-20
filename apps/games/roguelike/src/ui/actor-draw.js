import { outlineOutside } from "@kit/pixel";
import { NUSHI_PAD } from "../data/nushi-look.js";
import { HERO_LOOK } from "../data/hero-look.js";
import { COMBAT, FX, FX_COLORS } from "../data/fx.js";
import { SPRITE_SIZE, MONSTER_SPRITES } from "../data/sprites/index.js";
import { dotScale, spriteCanvas, whitePalette } from "./sprite-cache.js";
import { ACTOR_SHADOW } from "../data/actor-animation.js";
import { attackFacing, chooseActorFrame, heroAnimation, monsterAnimation } from "./actor-motion.js";
import { drawAllyRing } from "./board-marks.js";
import { sizeOf } from "../core/body.js";
import { speciesById } from "../data/monsters.js";

/** @typedef {import("@kit/pixel").Pixmap} Pixmap */
/** @typedef {import("@kit/pixel").Palette} Palette */
/** @typedef {import("@kit/grid").Dir} Dir */
/** @typedef {import("../data/actor-animation.js").ActorFrame} ActorFrame */
/** @typedef {import("./actor-motion.js").ActionPose} ActionPose */
/** @typedef {import("../core/body.js").Body & { id?: number | "player", movedAt?: number, facing?: Dir, asleep?: boolean }} Unit */
/** @typedef {Unit & { species: string, shiny?: boolean, nushi?: boolean, home?: import("@kit/grid").Point | null, vinnagiForm?: number }} Monster */
/** @typedef {"plain" | "outline"} HeroStyle */
/** @typedef {{ rows: Pixmap, palette: Palette, left: number, top: number, dotX: number, dotY: number, foot: import("@kit/grid").Point, shadowSize: "small" | "medium" | "large", dot: number }} Figure 画面に置いた絵（オーラを重ねる基準）。dotX・dotY は絵の 1 ドット、dot は盤面の 1 ドット */

/** @type {WeakMap<Pixmap, { palette: Palette, cell: number, outline: string, canvas: HTMLCanvasElement }[]>} */
const heroCanvases = new WeakMap();
/** @type {WeakMap<Pixmap, WeakMap<Palette, Map<string, HTMLCanvasElement>>>} */
const monsterOutlines = new WeakMap();

/** @param {Pixmap} rows @param {Palette} palette @param {string} color */
function outlinedMonster(rows, palette, color) {
  let byPalette = monsterOutlines.get(rows);
  if (!byPalette) { byPalette = new WeakMap(); monsterOutlines.set(rows, byPalette); }
  let byColor = byPalette.get(palette);
  if (!byColor) { byColor = new Map(); byPalette.set(palette, byColor); }
  let canvas = byColor.get(color);
  if (!canvas) {
    const art = outlineOutside(rows, palette, color);
    canvas = spriteCanvas(art.rows, art.palette, 1);
    byColor.set(color, canvas);
  }
  return canvas;
}

/** 元絵を 1 マスいっぱいに描き（64px のマスで 1 ドットが 2px ちょうど）、足元をマスの下端に揃え、外側にだけ元絵の 1 ドット幅の輪郭を付ける。
 * 輪郭はマスの中だけに出る（足の裏の下と、頭がマスの上端に届く所は切れる）。
 * @param {Pixmap} rows @param {Palette} palette @param {number} cell @param {string} outline */
function heroCell(rows, palette, cell, outline) {
  let entries = heroCanvases.get(rows);
  if (!entries) { entries = []; heroCanvases.set(rows, entries); }
  const cached = entries.find(e => e.palette === palette && e.cell === cell && e.outline === outline);
  if (cached) return cached.canvas;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = cell;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  ctx.imageSmoothingEnabled = false;
  const top = heroTop(rows, cell);
  if (outline) {
    const edged = outlineOutside(rows, palette, outline);
    const dot = cell / rows.length, size = cell + dot * 2;
    ctx.drawImage(spriteCanvas(edged.rows, edged.palette, 1), -dot, top - dot, size, size);
  } else ctx.drawImage(spriteCanvas(rows, palette, 1), 0, top, cell, cell);
  entries.push({ palette, cell, outline, canvas });
  return canvas;
}

/** @param {Pixmap} rows @param {number} cell */
function heroTop(rows, cell) {
  const bottom = rows.findLastIndex(row => /[^.]/u.test(row)) + 1;
  return cell - Math.round(cell * bottom / rows.length);
}

/**
 * 盤面とプレビューで共通の駒の描画。踏み込みと点滅を同じ時刻で適用する。
 * @param {CanvasRenderingContext2D} ctx @param {number} cell @param {number} timeMs
 * @param {import("./fx.js").FxFrame | null} fx
 */
export function actorPainter(ctx, cell, timeMs, fx) {
  const scale = cell / SPRITE_SIZE;
  /** 絵と付け位置を同じ拡縮・踏み込み・反動で画面に置く。
   * @param {Unit} unit @param {ActorFrame} frame @param {Palette} palette @param {keyof Pick<typeof ACTOR_SHADOW, "small" | "medium" | "large">} shadowSize
   * @param {boolean} padded @param {HeroStyle} [hero] @param {string} [outline] */
  function place(unit, frame, palette, shadowSize, padded, hero, outline) {
    const key = String(unit.id);
    const size = sizeOf(unit), body = size * cell;
    const o = fx?.offsets[key];
    const push = fx?.recoil[key];
    const blink = fx?.blinks[key];
    const pal = blink ? whitePalette(palette) : palette;
    const px = Math.round((unit.x + (o?.x ?? 0) + (push?.x ?? 0)) * cell);
    const py = Math.round((unit.y + (o?.y ?? 0) + (push?.y ?? 0)) * cell);
    const { rows } = frame;
    const columns = [...rows[0]].length;
    const dotX = padded ? scale * size : body / columns;
    const dotY = padded ? scale * size : body / rows.length;
    const left = padded ? px - NUSHI_PAD.side * dotX : px;
    const top = padded ? py - NUSHI_PAD.top * dotY : hero ? py + heroTop(rows, cell) : py;
    const project = (/** @type {import("@kit/grid").Point} */ p) => ({ x: left + p.x * dotX, y: top + p.y * dotY });
    const anchors = { head: project(frame.anchors.head), hand: project(frame.anchors.hand), foot: project(frame.anchors.foot) };
    return {
      anchors,
      /** @type {Figure} */
      figure: { rows, palette, left, top, dotX, dotY, foot: anchors.foot, shadowSize, dot: scale },
      draw() {
        if (hero) {
          const outline = hero === "plain" ? "" : blink ? FX_COLORS.blink : HERO_LOOK.boardOutline;
          ctx.drawImage(heroCell(rows, pal, cell, outline), px, py);
        } else if (outline) {
          ctx.drawImage(outlinedMonster(rows, pal, outline), left - dotX, top - dotY, (columns + 2) * dotX, (rows.length + 2) * dotY);
        } else ctx.drawImage(spriteCanvas(rows, pal, padded ? dotX : dotScale(rows, scale * size)), left, top, columns * dotX, rows.length * dotY);
      },
      shadow() {
        const { foot } = anchors;
        const s = ACTOR_SHADOW[shadowSize];
        ctx.save();
        ctx.globalAlpha *= ACTOR_SHADOW.alpha;
        ctx.fillStyle = ACTOR_SHADOW.color;
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y, s.width * scale / 2, s.height * scale / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
      /** @param {boolean} front */
      ring(front) { drawAllyRing(ctx, anchors.foot, body, scale * size, front); },
    };
  }

  /** @param {Monster} unit @param {ActionPose} [action] @param {string} [outline] */
  function monster(unit, action = fx?.poses[String(unit.id)], outline) {
    const animation = monsterAnimation(unit, attackFacing(unit.facing ?? "s", action));
    const { boss, unique } = speciesById(unit.species);
    const medium = boss || unique || unit.nushi || unit.home || MONSTER_SPRITES[unit.species].frames[0].length >= ACTOR_SHADOW.mediumArtSize;
    const shadowSize = sizeOf(unit) > 1 ? "large" : medium ? "medium" : "small";
    return place(unit, chooseActorFrame(animation, timeMs, unit.movedAt ?? -Infinity, !!unit.asleep, action), animation.palette, shadowSize, animation.padded, undefined, outline);
  }

  /** @param {Unit & { equipment: import("./hero.js").Worn }} unit @param {import("../data/hero-look.js").HeroLook} look @param {HeroStyle} [style] */
  function hero(unit, look, style = "outline") {
    const animation = heroAnimation(unit.equipment, unit.facing ?? "s", look);
    const frame = chooseActorFrame(animation, timeMs, unit.movedAt ?? -Infinity, !!unit.asleep, fx?.poses[String(unit.id)]);
    return place(unit, frame, animation.palette, "medium", false, style);
  }

  /** @param {(p:import("@kit/grid").Point)=>boolean} [visible] */
  function fallenActors(visible) {
    /** @type {{actor: ReturnType<typeof monster>, opacity: number, shadowOnly: boolean}[]} */
    const fallen = [];
    for (const { effect: e, t } of fx?.overlays ?? []) {
      if (e.kind === "fallen" && (!visible || visible(e.at))) {
        const margin = (e.size - 1) / 2;
        const actor = monster({ ...e, x: e.at.x - margin, y: e.at.y - margin }, e.waiting ? undefined : { kind: "fallen", elapsed: t * (e.duration ?? FX.defeat.duration) });
        fallen.push({ actor, opacity: e.fade ? 1 - t : 1, shadowOnly: false });
      } else if (e.kind === "particles" && e.ghost && t < COMBAT.echo && (!visible || visible(e.at))) {
        const ghost = e.ghost;
        if (ghost.disguised || ghost.under || speciesById(ghost.species).boss) continue;
        const margin = ((ghost.size ?? 1) - 1) / 2;
        const actor = monster({ ...ghost, x: e.at.x - margin, y: e.at.y - margin }, { kind: "fallen", elapsed: t * FX.defeat.duration });
        fallen.push({ actor, opacity: 1 - t / COMBAT.echo, shadowOnly: true });
      }
    }
    /** @param {"shadow" | "draw"} layer */
    return layer => {
      for (const { actor, opacity, shadowOnly } of fallen) {
        if (layer === "draw" && shadowOnly) continue;
        ctx.save();
        ctx.globalAlpha *= opacity;
        actor[layer]();
        ctx.restore();
      }
    };
  }
  return { hero, monster, fallenActors };
}
