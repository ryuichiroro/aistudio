// roguelike の起動。P1 以降で状態の生成・入力・描画をここで接続する。

/**
 * アプリのルート要素を取得する。
 * @returns {HTMLElement}
 */
function getRoot() {
  const root = document.getElementById("app");
  if (!root) throw new Error("#app not found");
  return root;
}

getRoot().dataset.ready = "true";
