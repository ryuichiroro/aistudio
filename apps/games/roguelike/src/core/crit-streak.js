// 主人公の会心が続いた数（実績「会心の嵐」。GD 245 章）。乱数とダメージには関わらない。

/**
 * 主人公の攻撃 1 発の結果を数え、攻撃の事実に載せる項目を返す。会心なら 1 増え、ふつうの命中と外れで 0 に戻る（0 の間は state に項目を持たない）。draft を書き換える。
 * 事実に残すのは、1 ターンの途中で届いてから途切れても分かるようにするため。
 * @param {import("./reduce.js").GameState} draft
 * @param {boolean} critical 会心で当たったか
 * @returns {{ critStreak?: number }}
 */
export function countCrit(draft, critical) {
  if (!critical) { delete draft.critStreak; return {}; }
  draft.critStreak = (draft.critStreak ?? 0) + 1;
  return { critStreak: draft.critStreak };
}
