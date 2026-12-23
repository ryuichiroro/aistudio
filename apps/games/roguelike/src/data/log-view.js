// ログの見せ方（GD 228 章）の文言と、入りきらなくても残す知らせの見分け方。

/** 残す知らせ（rank が大きいほど先に残す）: 倒れた、危ない、倒した。文は messages.js・ally-danger.js・lords.js にあり、合っているかは test/log-view.test.js で確かめる @type {readonly Readonly<{ rank: number, match: RegExp }>[]} */
export const LOG_ALERTS = Object.freeze([
  Object.freeze({ rank: 3, match: /力尽きた……$|倒れて、冒険から離れていった……$/ }),
  Object.freeze({ rank: 2, match: /が危ない！（HP |^⚠ 危険！/ }),
  Object.freeze({ rank: 1, match: /を倒した！$|を打ち倒した！/ }),
]);

export const LOG_TEXT = Object.freeze({
  /** 同じ文が続いた数 @param {number} count */
  times: (count) => `×${count}`,
  /** 入りきらなかった行の数 @param {number} count */
  more: (count) => `ほか ${count} 行`,
});
