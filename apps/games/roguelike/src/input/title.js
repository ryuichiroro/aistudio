// タイトル → 名前 → 冒険 → 終了画面 → タイトルの流れ（GD 58 章）。判断だけをして、描画は ui に任せる。
import { createStore } from "@kit/storage";
import { HERO_LOOK, HERO_CHOICES } from "../data/hero-look.js";
import { HERO_NAME } from "../data/hero-name.js";
import { HERO_START_FACING } from "../data/sprites/index.js";
import { cleanHeroName, withHeroName } from "../core/hero-name.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {Pick<import("../ui/render.js").ViewState, "started" | "resumable" | "naming" | "heroName" | "heroLook" | "lastRank" | "facing" | "titleMenu">} TitleView */

/**
 * 決めた名前の保存先。まだ決めたことがなければ null、空は「あなた」を選んだ。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage
 */
export function createHeroNameStore(storage) {
  return createStore({ key: HERO_NAME.key, version: HERO_NAME.version, defaults: /** @type {string | null} */ (null), validate: /** @returns {v is string | null} */ (/** @type {unknown} */ v) => v === null || typeof v === "string", storage });
}

/** @typedef {import("../data/hero-look.js").HeroLook} HeroLook */
/** 前に選んだ主人公。冒険データと分け、未選択と選択済みを区別する。
 * @param {Pick<Storage, "getItem" | "setItem">} [storage] */
export function createHeroLookStore(storage) {
  return createStore({ key: HERO_LOOK.key, version: HERO_LOOK.version, storage,
    defaults: /** @type {HeroLook | null} */ (null),
    validate: /** @returns {v is HeroLook | null} */ (/** @type {unknown} */ v) => v === null || HERO_CHOICES.some(c => c.id === v),
  });
}

/** 前に選んだ主人公（まだなければ最初の主人公） @param {ReturnType<typeof createHeroLookStore>} store */
export const lastHero = (store) => store.load() ?? HERO_LOOK.default;

/**
 * 名前を聞くのは、まだ決めたことがないときの新しい冒険だけ。決めた名前は view.heroName に入れ、以降の冒険でも使う。
 * @param {object} ctx
 * @param {TitleView} ctx.view
 * @param {() => GameState} ctx.state
 * @param {(state: GameState) => void} ctx.setState
 * @param {() => GameState} ctx.fresh 新しいシードの冒険を作る
 * @param {() => void} ctx.discard 保存した続きを捨てる
 * @param {() => void} ctx.keep 今の冒険を保存する（名前を変えた・タイトルに戻る）
 * @param {(resumed: boolean) => void} ctx.onBegin 冒険が始まった
 * @param {(start: import("./expeditions.js").Begin) => boolean} [ctx.beforeNew] 新しい冒険の前に同行者を選ぶ画面を開いたか
 * @param {{ load: () => string | null, save: (name: string) => unknown }} ctx.names
 * @param {ReturnType<typeof createHeroLookStore>} [ctx.looks]
 * @param {() => void} ctx.redraw
 * @param {import("../ui/selection-sound.js").Select} [ctx.select]
 */
export function createTitle({ view, state, setState, fresh, discard, keep, onBegin, beforeNew, names, looks, redraw, select = () => {} }) {
  view.heroName = names.load();
  /** 絵は冒険の主人公。主人公の id のない前の途中セーブなら、保存してある見た目（GD 249 章） */
  const showHero = () => { const { hero } = state(); view.heroLook = HERO_CHOICES.find((h) => h.id === hero)?.id ?? looks?.load() ?? undefined; };
  showHero();
  const begin = () => {
    const resumed = view.resumable;
    Object.assign(view, { started: true, lastRank: -1, resumable: false, naming: null, titleMenu: null });
    select("depart");
    onBegin(resumed);
  };
  /** @type {import("./expeditions.js").Begin} */
  const startNew = (prepare) => {
    const made = withHeroName(view.resumable ? fresh() : state(), view.heroName ?? "");
    const next = prepare ? prepare(made) : made;
    if (!next) return false;
    if (view.resumable) { discard(); view.facing = HERO_START_FACING; view.resumable = false; }
    if (prepare && next.hero) looks?.save(/** @type {HeroLook} */ (next.hero)); // 選んだ主人公を覚えるのは、出発が決まったときだけ
    setState(next);
    showHero();
    begin();
    return true;
  };
  /** 新しい冒険を始める。名前と同行者を決めるまで、保存した続きは残す。選ぶ画面が出ずにすぐ始まるときは、続きが消えることを確かめる（GD 247 章）。 */
  const beginNew = () => {
    if (view.heroName === null) { view.naming = "first"; return; }
    if (beforeNew?.(startNew)) return;
    if (view.resumable) view.titleMenu = "restart";
    else startNew();
  };
  return {
    /** 決定: 終了画面 → タイトル、続きがあれば続きから、なければ新しい冒険 */
    confirm() {
      if (view.started) { setState(fresh()); showHero(); view.facing = HERO_START_FACING; view.started = false; }
      else if (view.resumable) begin();
      else beginNew();
      redraw();
    },
    /** 「はじめから」 */
    restart() { beginNew(); redraw(); },
    /** 続きが消えることの確認で「はじめから」 */
    startOver() { if (view.titleMenu === "restart") startNew(); redraw(); },
    /** 設定の「セーブしてタイトルへ」: 冒険を保存してタイトルに戻る。そのまま続きから始められる（GD 90 章） */
    leave() {
      if (!view.started || state().status !== "playing") return;
      setState({ ...state(), events: [] }); // 続きを始めたときに、直前のターンの演出を繰り返さない
      keep();
      Object.assign(view, { started: false, resumable: true });
      redraw();
    },
    /** 設定の「主人公の名前」: 名前の画面を開く */
    rename() { view.naming = "rename"; redraw(); },
    /** 名前の画面の答え。null は戻る @param {string | null} text */
    name(text) {
      const mode = view.naming;
      if (!mode) return;
      view.naming = null;
      if (text !== null) {
        view.heroName = cleanHeroName(text);
        names.save(view.heroName);
        if (mode === "first") beginNew();
        else if (view.started || view.resumable) { // 途中の冒険の名前も変える。events は空にして、直前のターンの演出を繰り返さない
          setState({ ...withHeroName(state(), text), events: [] });
          if (state().status === "playing") keep();
        }
      }
      redraw();
    },
  };
}
