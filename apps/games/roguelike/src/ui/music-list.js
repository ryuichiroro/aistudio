// 曲の試聴ページの一覧（画面なしの計算）: 今の曲を番号順に並べ、昔の版を下に付け、曲名か番号で絞り込む。
import { MUSIC_CATALOG, OLD_MUSIC_CATALOG } from "../data/music-catalog.js";

/** @typedef {typeof MUSIC_CATALOG[number]} SongEntry */
/** @typedef {typeof OLD_MUSIC_CATALOG[number]} OldEntry */
/** @typedef {Readonly<{ entry: SongEntry, olds: readonly OldEntry[] }>} MusicRow 今の曲と、その昔の版（古い順） */

/** 全部の曲を番号順に並べた一覧 @type {readonly MusicRow[]} */
export const MUSIC_ROWS = Object.freeze([...MUSIC_CATALOG].sort((a, b) => a.no - b.no)
  .map((entry) => Object.freeze({ entry, olds: OLD_MUSIC_CATALOG.filter((old) => old.of === entry.id) })));

/** 全角と半角、大文字と小文字、ひらがなとカタカナの違いをなくす @param {string} text */
const plain = (text) => text.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** 言葉がすべて当たるか。数字だけの言葉は番号そのもの、ほかは曲名・id・「旧2」の一部 @param {SongEntry | OldEntry} entry @param {readonly string[]} words */
function matches(entry, words) {
  const text = plain(`${entry.title} ${entry.id}${"old" in entry ? ` 旧${entry.old}` : ""}`);
  return words.every((word) => (/^\d+$/.test(word) ? Number(word) === entry.no : text.includes(word)));
}

/** 1 曲を調べる（当たらなければ空） @param {MusicRow} row @param {readonly string[]} words @returns {{ row: MusicRow, open: boolean }[]} */
function hit(row, words) {
  if (matches(row.entry, words)) return [{ row, open: false }];
  return row.olds.some((old) => matches(old, words)) ? [{ row, open: true }] : [];
}

/**
 * 曲名か番号（「7」「No.07」）で絞り込む。空なら全部。
 * @param {string} query 空白で区切ると、すべてに当たる曲だけ
 * @param {readonly MusicRow[]} [rows]
 * @returns {{ row: MusicRow, open: boolean }[]} open は、昔の版だけが当たったので開いて見せる曲（「旧2」など）
 */
export function searchMusic(query, rows = MUSIC_ROWS) {
  const words = plain(query).replace(/no\.?\s*(?=\d)/g, " ").split(/\s+/).filter(Boolean);
  return rows.flatMap((row) => hit(row, words));
}
