/** タイトル画面の日本語。 */
export const TITLE_TEXT = Object.freeze({
  name: "ローグライク",
  subtitle: "仲間と潜る、マス目のローグライク",
  menu: "タイトルメニュー",
  start: "はじめる",
  resume: "続きから",
  back: "戻る",
  /** @param {{ floor: number, level: number, turn: number }} s */
  saveDetails: (s) => `${s.floor}F・Lv ${s.level}・${s.turn} ターン`,
});
