// ログ。draft（reduce 内で複製した state）を直接書き換える。
import { LOG_LIMIT } from "../data/rules.js";

/**
 * ログに 1 行足す（古い行は LOG_LIMIT を超えた分だけ捨てる）。
 * @param {{ log: string[] }} draft
 * @param {string} text
 */
export function pushLog(draft, text) {
  draft.log.push(text);
  if (draft.log.length > LOG_LIMIT) draft.log.splice(0, draft.log.length - LOG_LIMIT);
}
