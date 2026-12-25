// 枠の外を押して画面を閉じる（GD 196 章）。どの画面を閉じるかは main.js の handleInput（閉じる）に任せ、ここは閉じてよいかと、外を押したかだけを見る。

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../ui/render.js").ViewState} ViewState */
/** @typedef {{ x: number, y: number }} Point */

/** 押してから離すまでにこれより動いたら、スワイプとみなして閉じない（px） */
const MOVE_LIMIT = 10;

/**
 * いま手前にある画面が、枠の外を押して閉じてよいものか。確かめる順は main.js の handleInput と同じ。
 * 閉じると断ったことになる画面（連れて帰る仲間選び・仲間の申し出・スキルを覚える・レベルアップの選択）と、外を押す操作を別に使う画面（地図・向き選び）は含めない。
 * @param {GameState} state
 * @param {ViewState} view
 * @param {{ expeditions: boolean, registering: boolean, overlay: boolean }} open 記録やストックの画面、そのうち連れて帰る仲間選び（入れ替えも）、ステータスなどの重ねる画面が開いているか
 * @returns {boolean}
 */
export function closesOutside(state, view, open) {
  if (open.registering) return false;
  if (open.expeditions || view.naming) return true;
  if (view.started && state.bossOffer) return false;
  if (view.pause !== null || view.help !== null || view.soundOpen || view.dexOpen || view.titleMenu) return true;
  if (!view.started) return false;
  if (state.status !== "playing") return false;
  if (view.nushi || view.hungerGuide) return true;
  if (view.mapOpen && view.mapAsk) return true;
  if (view.mapOpen || view.aiming !== null || view.skillAim !== null || view.turning) return false;
  if (state.skillOffer || state.artChoice || state.levelChoice || state.allyPick) return false;
  if (open.overlay) return true;
  return !state.offer && Boolean(view.foot || state.stairsPrompt);
}

/** 枠の外か（data-backdrop は、枠の後ろを覆う幕） @param {EventTarget | null} target @returns {boolean} */
function isOutside(target) {
  return target instanceof Element && (target.matches("[data-backdrop]") || !target.closest("[data-dialog]"));
}

/** 枠の外でも、押すと今までどおり効くもの */
const WORKING = "button, a, input, select, summary, [role=button], [data-cheer]";

/**
 * 選ぶまで閉じない窓（仲間の申し出。GD 231 章）の外を押したら nudge を呼ぶ。クリックは止めず、ボタンを押したときと、押してほかの画面が開いたときは呼ばない。
 * bindOutsideClose より先につなぐ（上に重ねた画面を閉じただけのクリックを数えないため）。
 * @param {Document} doc
 * @param {{ front: () => boolean, nudge: () => void }} handlers front はその窓がいちばん手前に見えているか
 */
export function bindOutsideNudge(doc, { front, nudge }) {
  doc.addEventListener("click", (e) => {
    if (!front() || !isOutside(e.target) || (e.target instanceof Element && e.target.closest(WORKING))) return;
    setTimeout(() => { if (front()) nudge(); });
  }, true);
}

/**
 * 枠の外を押したら close を呼ぶ。そのクリックは下の盤面やボタンには届けない。
 * 押したときから開いていて、押す・離すの両方が枠の外のときだけ閉じる。タッチで文字の入力中なら、キーボードをしまうだけにする。
 * @param {Document} doc
 * @param {{ canClose: () => boolean, close: () => void }} handlers
 */
export function bindOutsideClose(doc, { canClose, close }) {
  /** @type {(Point & { typing: boolean }) | null} */
  let pressed = null;
  doc.addEventListener("pointerdown", (e) => {
    const typing = e.pointerType === "touch" && doc.activeElement instanceof HTMLInputElement && doc.activeElement.type === "text";
    pressed = e.isPrimary && isOutside(e.target) && canClose() ? { x: e.clientX, y: e.clientY, typing } : null;
  }, true);
  doc.addEventListener("click", (e) => {
    const from = pressed;
    pressed = null;
    if (!from || !isOutside(e.target) || !canClose()) return;
    e.preventDefault();
    e.stopPropagation();
    if (!from.typing && Math.hypot(e.clientX - from.x, e.clientY - from.y) <= MOVE_LIMIT) close();
  }, true);
}
