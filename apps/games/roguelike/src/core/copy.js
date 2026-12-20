// reduce の中で 1 ターン分だけ書き換えてよい state の複製。

/** @typedef {import("./reduce.js").GameState} GameState */

/**
 * 1 ターン分だけ書き換えてよい複製。map と seen は書き換えないので共有する（seen は新しい配列に差し替える）。
 * @param {GameState} state
 * @returns {GameState}
 */
export function copyState(state) {
  return {
    ...state,
    player: { ...state.player, equipment: { ...state.player.equipment }, ail: { ...state.player.ail }, skills: state.player.skills.map((s) => ({ ...s })) },
    monsters: state.monsters.map((m) => ({ ...m, goal: m.goal && { ...m.goal }, skills: m.skills.map((s) => ({ ...s })), ail: { ...m.ail } })), // home・buff・omen は書き換えないので共有
    allies: state.allies.map((a) => ({ ...a, goal: a.goal && { ...a.goal }, equipment: { ...a.equipment }, skills: a.skills.map((s) => ({ ...s })), ail: { ...a.ail } })),
    offer: state.offer && { ...state.offer, ivs: { ...state.offer.ivs }, skills: state.offer.skills.map((s) => ({ ...s })) },
    items: state.items.map((it) => ({ ...it })),
    inventory: state.inventory.slice(),
    ...(state.counts ? { counts: state.counts.slice() } : {}),
    log: state.log.slice(),
    events: [],
    retreat: { ...state.retreat },
    candles: state.candles.map((c) => ({ ...c })),
    ...(state.vinnagi ? { vinnagi: { ...state.vinnagi } } : {}),
    ...(state.marks ? { marks: state.marks.map((k) => ({ ...k })) } : {}),
  };
}
