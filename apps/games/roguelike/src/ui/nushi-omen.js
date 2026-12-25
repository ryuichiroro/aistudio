// ぬしがいる階の、画面の縁の演出（GD 272 章）。段階は state から決め、作り置きの絵の濃さと位置だけをブラウザの動きで変える（盤面は描き直さない）。描画のみ。
import { playerPower } from "../core/effective.js";
import { isOpenNushi, nushiHere } from "../core/nushi-notice.js";
import { OMEN_ENTER as E, OMEN_MIST as M, OMEN_STAGE as S, OMEN_VEIL as V } from "../data/nushi-omen.js";
import { hpBar } from "./status-bar.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** lord はぬし専用モンスターがいるか（紫にする） @typedef {{ stage: number, lord: boolean }} Omen */
/** key は最後に「気づいたとき」を済ませた階 @typedef {{ key: string, started: boolean }} OmenMemory */

/** まだ何も見ていない @type {OmenMemory} */
export const NO_OMEN = Object.freeze({ key: "", started: false });

/** 今の段階。姿を隠しているぬしは数えない（いることが分かってしまう） @param {GameState} state @returns {Omen} */
export function omenOf(state) {
  const open = state.status === "playing" ? state.monsters.filter(isOpenNushi) : [];
  if (open.length === 0) return { stage: S.none, lord: false };
  return { stage: nushiHere(state) ? S.room : S.floor, lord: open.some((m) => m.lair !== undefined) };
}

/**
 * 冒険を見るたびに進める。enter は「気づいたとき」の演出を出すか（階ごとに 1 回。続きから始めたときにもういるぬしでは出さない）。
 * @param {OmenMemory} memory
 * @param {GameState} state
 * @param {{ started: boolean, resumed: boolean }} view started は冒険中か（タイトルでは何も出さない）、resumed は途中セーブからの冒険か
 * @returns {{ memory: OmenMemory, omen: Omen, enter: boolean }}
 */
export function stepOmen(memory, state, { started, resumed }) {
  if (!started) return { memory: { ...memory, started: false }, omen: { stage: S.none, lord: false }, enter: false };
  const omen = omenOf(state), key = `${state.adventureId ?? ""}:${state.seed}:${state.floor}`;
  const fresh = omen.stage !== S.none && memory.key !== key;
  return { memory: { key: fresh ? key : memory.key, started: true }, omen, enter: fresh && !(resumed && !memory.started) };
}

/**
 * 縁の濃さと、動かすか。戦闘演出が OFF なら出さず、軽量・動きを減らすでは色だけ。HP か空腹の危険の知らせが出ていれば、薄くして止める。
 * @param {number} stage @param {{ quality: string, reduced: boolean, danger: boolean }} how
 * @returns {{ opacity: number, moving: boolean, rate: number, enters: boolean }} rate は脈と霧の速さ、enters は「気づいたとき」を出してよいか
 */
export function omenLook(stage, { quality, reduced, danger }) {
  const still = quality !== "normal" || reduced;
  const opacity = quality === "off" ? 0 : V.opacity[stage] * (danger ? V.dim : 1);
  return { opacity, moving: opacity > 0 && !still && !danger, rate: stage === S.room ? V.roomRate : 1, enters: opacity > 0 && !still };
}

/** 盤面の枠いっぱいの、押せない重ね @param {Partial<CSSStyleDeclaration>} [style] @param {string} [tag] */
function sheet(style = {}, tag = "div") {
  const el = document.createElement(tag);
  Object.assign(el.style, { position: "absolute", inset: "0", pointerEvents: "none" }, style);
  return el;
}

/** 縁に沿って霧を置いた絵。1 回だけ描く @param {number} turn 何枚目か */
function mistSheet(turn) {
  const canvas = /** @type {HTMLCanvasElement} */ (sheet({ inset: `-${M.over}%`, width: `${100 + M.over * 2}%`, height: `${100 + M.over * 2}%` }, "canvas"));
  canvas.width = canvas.height = M.size;
  const ctx = canvas.getContext("2d");
  for (let i = 0; ctx && i < M.puffs; i++) {
    const wave = (/** @type {number} */ k) => Math.abs(Math.sin((i + 1) * k + turn * 2.3)); // 決まった散らばり（ゲームの乱数は使わない）
    const along = ((i + turn / 2) / M.puffs) * 4, side = Math.floor(along) % 4, at = along % 1, depth = M.spread * wave(12.9);
    const [x, y] = [[at, depth], [1 - depth, at], [1 - at, 1 - depth], [depth, 1 - at]][side].map((n) => n * M.size);
    const r = M.size * M.radius * (0.7 + wave(7.7) * 0.8), color = M.colors[i % M.colors.length];
    const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
    puff.addColorStop(0, `rgba(${color}, ${M.alpha})`);
    puff.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = puff;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return canvas;
}

/**
 * 縁の演出を盤面の枠に置く。canvas のすぐ上なので、あとから置く地図・札・窓には重ならない。
 * @param {HTMLElement} board 盤面の枠（中の最初の要素が盤面の canvas）
 * @returns {{ update: (state: GameState, view: { started: boolean, resumed?: boolean, mind?: { stage: number } | null }, quality: string, reduced: boolean, covered: boolean) => void }} covered は窓が開いているか、戦いの演出の間か（「気づいたとき」は、終わるまで待つ）
 */
export function createNushiOmen(board) {
  const picture = /** @type {HTMLElement} */ (board.firstElementChild);
  const box = sheet({ display: "none", overflow: "hidden" });
  box.dataset.bar = "nushiOmen";
  box.setAttribute("aria-hidden", "true");
  board.append(box);
  /** 使うときに作る色ごとの重ね @type {Partial<Record<"nushi" | "lord", { element: HTMLElement, moves: Animation[] }>>} */
  const veils = {};
  /** @param {"nushi" | "lord"} kind */
  const veilOf = (kind) => {
    const known = veils[kind];
    if (known) return known;
    const element = sheet({ opacity: "0" });
    const tint = sheet({ background: `radial-gradient(ellipse at center, transparent ${V.clear}%, ${kind === "lord" ? V.lordColor : V.color} 100%)` });
    element.append(tint);
    const loop = (/** @type {HTMLElement} */ el, /** @type {Keyframe[]} */ frames, /** @type {number} */ duration) => { const a = el.animate(frames, { duration, iterations: Infinity, easing: "ease-in-out" }); a.pause(); return a; };
    const moves = [loop(tint, [{ opacity: 1 }, { opacity: V.pulseTo }, { opacity: 1 }], V.pulseMs)];
    if (kind === "lord") M.driftMs.forEach((ms, i) => {
      const mist = mistSheet(i), way = i === 0 ? 1 : -1;
      element.append(mist);
      const at = (/** @type {number} */ x, /** @type {number} */ y) => ({ transform: `translate(${x * way * M.drift}%, ${y * M.drift}%)` });
      moves.push(loop(mist, [at(-1, 0.4), at(0.2, -1), at(1, 0.3), at(-0.3, 1), at(-1, 0.4)], ms));
    });
    box.append(element);
    return (veils[kind] = { element, moves });
  };

  /** 「気づいたとき」の 1 回。終わったら片付ける @param {boolean} lord */
  const enter = (lord) => {
    const dark = sheet({ background: "#000", opacity: "0" });
    const { clientWidth: w, clientHeight: h } = board, size = Math.min(w, h) * E.light;
    const light = sheet({ inset: "auto", left: `${-size / 2}px`, top: `${-size / 2}px`, width: `${size}px`, height: `${size}px`, opacity: "0", background: `radial-gradient(circle, ${lord ? E.lordLightColor : E.lightColor}, transparent 70%)` });
    box.append(dark, light);
    dark.animate([{ opacity: 0 }, { opacity: E.dark, offset: 0.2 }, { opacity: 0 }], { duration: E.ms, easing: "ease-out" });
    const corner = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ opacity, /** @type {number} */ offset) => ({ transform: `translate(${x}px, ${y}px)`, opacity, offset });
    const half = w / (w + h) / 2; // 縁を同じ速さで 1 周する
    const run = light.animate([corner(0, 0, 0, 0), corner(w, 0, 0.9, half), corner(w, h, 0.9, 0.5), corner(0, h, 0.9, 0.5 + half), corner(0, 0, 0, 1)], { duration: E.ms });
    run.onfinish = run.oncancel = () => { dark.remove(); light.remove(); };
    const steps = [1, -0.8, 0.6, -0.4, 0.2].map((k, i) => ({ transform: `translate(${k * E.shakePx}px, ${(i % 2 ? 0.5 : -0.5) * k * E.shakePx}px)` }));
    picture.animate([{ transform: "none" }, ...steps, { transform: "none" }], { duration: E.shakeMs });
  };

  let memory = NO_OMEN, shown = "", floor = "", due = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let rest;
  return {
    update(state, view, quality, reduced, covered) {
      const step = stepOmen(memory, state, { started: view.started, resumed: view.resumed === true });
      memory = step.memory;
      const { stage, lord } = step.omen;
      const danger = stage !== S.none && ((view.mind?.stage ?? 0) > 0 || hpBar(state.player.hp, playerPower(state).hp).danger);
      const look = omenLook(stage, { quality, reduced, danger });
      if (step.enter) { due = true; floor = memory.key; }
      if (stage === S.none || !look.enters || floor !== memory.key) due = false;
      const key = JSON.stringify([look, lord]);
      if (key !== shown) {
        shown = key;
        clearTimeout(rest);
        const kind = lord ? "lord" : "nushi";
        if (look.opacity > 0) { box.style.display = "block"; veilOf(kind); void box.offsetWidth; } // 出した直後でも、なめらかに濃くする
        for (const [k, veil] of Object.entries(veils)) {
          const on = look.opacity > 0 && k === kind;
          Object.assign(veil.element.style, { transition: `opacity ${look.opacity > 0 ? V.fadeMs : V.clearMs}ms ease-out`, opacity: String(on ? look.opacity : 0) });
          for (const move of veil.moves) {
            if (!on || !look.moving) { move.pause(); continue; }
            move.updatePlaybackRate(look.rate); // 今の位置から速さだけを変える
            move.play();
          }
        }
        if (look.opacity === 0) rest = setTimeout(() => { box.style.display = "none"; }, V.clearMs);
      }
      if (due && !covered) { due = false; enter(lord); }
    },
  };
}
