// 冒険中に Esc で開くメニュー（GD 198 章）の項目と文言。{…} はキーの案内（GD 37.1）。

/** @typedef {"resume" | "settings" | "help" | "records" | "leave"} PauseItemId */

/** 上から並べる順。back は閉じる・戻るの音で選ぶもの @type {readonly Readonly<{ id: PauseItemId, label: string, back?: boolean }>[]} */
export const PAUSE_ITEMS = Object.freeze([
  Object.freeze({ id: "resume", label: "冒険に戻る", back: true }),
  Object.freeze({ id: "settings", label: "設定{（O）}" }),
  Object.freeze({ id: "help", label: "遊び方{（H）}" }),
  Object.freeze({ id: "records", label: "記録{（B）}" }),
  Object.freeze({ id: "leave", label: "セーブしてタイトルへ", back: true }),
]);

export const PAUSE_TEXT = Object.freeze({ title: "ひと休み", hint: "{↑↓ と Enter で選ぶ / Esc で戻る}" });
