// レベルアップの札を消す時計（GD 240 章）: 札ごとの残り時間と、主人公が進めた手数を数える。DOM を使わない。
import { ALLY_GROWTH } from "../data/play-text.js";

/** @typedef {import("./play-text.js").AllyLevelView} AllyLevelView */
/** @typedef {AllyLevelView["id"]} CardId */

/**
 * 時計を作る。札は ms たつか、minMs より長く出ていて主人公が moves 手進めると消える。時間は step で渡した分だけ進むので、窓が開いている間は step を呼ばなければ止まる。
 * @param {{ ms: number, minMs: number, moves: number }} [rules]
 */
export function createGrowthClock(rules = ALLY_GROWTH) {
  /** @type {Map<CardId, { view: AllyLevelView, age: number, moves: number }>} */
  const cards = new Map();
  /** 終わった札を外す @returns {boolean} 外したか */
  const expire = () => {
    const before = cards.size;
    for (const [id, c] of cards) if (c.age >= rules.ms || (c.moves >= rules.moves && c.age >= rules.minMs)) cards.delete(id);
    return cards.size < before;
  };
  return {
    /** 札を出す。同じ仲間の札は新しい中身に替え、時間も手数も初めから @param {AllyLevelView} view */
    show(view) { cards.delete(view.id); cards.set(view.id, { view, age: 0, moves: 0 }); },
    /** 時間を進める @param {number} ms @returns {boolean} 消えた札があるか */
    step(ms) { for (const c of cards.values()) c.age += ms; return expire(); },
    /** 主人公が 1 手進めた（show より先に呼ぶ） @returns {boolean} 消えた札があるか */
    move() { for (const c of cards.values()) c.moves += 1; return expire(); },
    /** keep が false を返す札を外す @param {(id: CardId) => boolean} keep */
    keep(keep) { for (const id of cards.keys()) if (!keep(id)) cards.delete(id); },
    /** すべて消す */
    clear() { cards.clear(); },
    /** 出ている札（出た順） @returns {AllyLevelView[]} */
    views: () => [...cards.values()].map((c) => c.view),
  };
}

/**
 * 札の上で始めた操作を、下の盤面に届けない。離したときに onPress を呼ぶ（なぞっても、押している間に札が消えても同じ）。
 * @param {Pick<EventTarget, "addEventListener">} win window。押したのが札かを、先に確かめる
 * @param {Pick<EventTarget, "addEventListener">} board 盤面の枠（札はこの中にある）
 * @param {(target: EventTarget | null) => boolean} owns 札の上か
 * @param {() => void} onPress
 */
export function guardPress(win, board, owns, onPress) {
  let mine = false;
  win.addEventListener("pointerdown", (e) => { mine = owns(e.target); }, true);
  win.addEventListener("pointerup", () => { if (mine) onPress(); }, true);
  // 札が消えたあとの click は、下のマスに来る。次に押すまで mine のままなので、ここで止まる
  for (const type of ["pointerdown", "pointerup", "click"]) board.addEventListener(type, (e) => { if (mine) e.stopPropagation(); }, true);
}
