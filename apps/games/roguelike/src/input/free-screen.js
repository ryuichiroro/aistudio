// 盤面がほかの画面で隠れているか、向きや対象を選んでいるか。遊びの途中で出す知らせと演出（GD 225・236 章）が、待つかどうかに使う。

/** @typedef {import("../ui/render-types.js").ViewState} ViewState */

/** 技・クラスの選択、申し出、階段の確認は state にあるので、ここでは見ない @param {ViewState} view @returns {boolean} */
export const covered = (view) => view.help !== null || view.soundOpen || view.dexOpen || Boolean(view.titleMenu) || view.pause !== null || view.mapOpen
  || view.foot !== null || view.aiming !== null || view.skillAim !== null || view.turning;
