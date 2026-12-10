// 音量とミュートの設定（純粋関数）。

/** @typedef {{ volume: number, muted: boolean }} ChannelSetting */
/** @typedef {{ bgm: ChannelSetting, se: ChannelSetting, pauseOnBlur?: boolean }} SoundSettings pauseOnBlur はフォーカスが外れたら止めるか（ないときは止める） */

/**
 * 設定として正しい形か（音量は 0〜1 の数、ミュートは真偽値、pauseOnBlur はないか真偽値）。保存した値の検査に使う。
 * @param {unknown} v
 * @returns {v is SoundSettings}
 */
export function isSoundSettings(v) {
  /** @param {any} c */
  const ok = (c) => c !== null && typeof c === "object" && typeof c.volume === "number" && Number.isFinite(c.volume)
    && c.volume >= 0 && c.volume <= 1 && typeof c.muted === "boolean";
  const blur = /** @type {any} */ (v)?.pauseOnBlur;
  return v !== null && typeof v === "object" && ok(/** @type {any} */ (v).bgm) && ok(/** @type {any} */ (v).se) && (blur === undefined || typeof blur === "boolean");
}

/**
 * 実際にかける音量（ミュートなら 0）。
 * @param {ChannelSetting} c
 * @returns {number}
 */
export function effectiveVolume(c) {
  return c.muted ? 0 : c.volume;
}
