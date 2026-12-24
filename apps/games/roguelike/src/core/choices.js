// 途中セーブの各待ち枠を優先キューとして読む。選択から派生する入れ替えは必ず先に解決する。
/** @typedef {import("./reduce.js").GameState} GameState */
/** @typedef {Extract<import("./ally-class.js").AllyPick, {kind:"class"}>} ClassPick */
/** @typedef {import("./allies.js").Offer} Offer */

/**
 * 解禁済みで未習得の異なる技を習得表の順で返す。
 * @param {readonly {id:string, level:number}[]} learn
 * @param {number} level
 * @param {readonly {id:string}[]} known
 * @param {string} [pending] 入れ替え待ちの技
 */
export function availableSkills(learn, level, known, pending) {
  const ids = learn.filter(c => c.level <= level && c.id !== pending && !known.some(k => k.id === c.id));
  return [...new Set(ids.map(c => c.id))];
}

/** 表示と入力で共通の先頭。
 * @param {GameState} state */
export function currentChoice(state) {
  if (state.skillOffer) return "learn";
  if (state.allyPick) return "allyPick";
  if (state.artChoice) return "art";
  if (state.levelChoice) return "choose";
  if (state.offer) return "recruit";
  return state.stairsPrompt ? "stairs" : null;
}

/** 加入・復活の順に並べ、同じ仲間の再復活は古い要求を置き換える。
 * @param {GameState} draft @param {ClassPick} pick */
export function queueClass(draft, pick) {
  if (!draft.allyPick || (draft.allyPick.kind === "class" && draft.allyPick.who === pick.who)) {
    draft.allyPick = pick;
    return;
  }
  const queue = draft.classQueue ?? [];
  draft.classQueue = queue.some(p => p.who === pick.who)
    ? queue.map(p => p.who === pick.who ? pick : p) : [...queue, pick];
}

/** 申し出を順番に残す。ぬし専用モンスターの優先は維持する。
 * @param {GameState} draft @param {Offer} offer @param {boolean} priority */
export function queueOffer(draft, offer, priority) {
  const queue = draft.offerQueue ?? [];
  if (!draft.offer) draft.offer = offer;
  else if (priority) {
    draft.offerQueue = [draft.offer, ...queue];
    draft.offer = offer;
  } else draft.offerQueue = [...queue, offer];
}

/** ターン中に倒れた仲間への質問を除き、次のクラス選択を先頭にする。
 * @param {GameState} draft */
export function advanceClass(draft) {
  const alive = (/** @type {number} */ id) => draft.allies.some(a => a.id === id);
  if (draft.skillOffer && draft.skillOffer.who !== "player" && !alive(draft.skillOffer.who)) draft.skillOffer = null;
  if (draft.allyPick && !alive(draft.allyPick.who)) draft.allyPick = null;
  if (draft.allyPick || !draft.classQueue) return;
  const [next, ...rest] = draft.classQueue.filter(p => alive(p.who));
  draft.allyPick = next ?? null;
  if (rest.length) draft.classQueue = rest;
  else delete draft.classQueue;
}
