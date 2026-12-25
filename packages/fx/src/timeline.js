// 演出のタイムライン: 足した演出を時刻で管理し、今動いているものと経過の割合を返す。

/**
 * @template T
 * @typedef {{ data: T, start: number, duration: number }} Entry
 */

/**
 * 演出の並びを作る。時刻の単位は呼び出し側で決める（ミリ秒など）。
 * @template T
 * @returns {{
 *   add: (data: T, duration: number, now: number, options?: { delay?: number, speed?: number }) => void,
 *   active: (now: number) => { data: T, t: number }[],
 *   busy: (now: number, match?: (data: T) => boolean) => boolean,
 *   remove: (match: (data: T) => boolean) => void,
 *   clear: () => void,
 * }}
 * add の speed（既定 1）は早送りの倍率で、長さと遅れを 1/speed にする。active は終わったものを取り除いてから、始まっているものを足した順に返す。busy は、始まる前のものも含めて残っているか（match を渡すと、合うものだけを見る）。remove は match に合うものを、始まる前のものも含めて取り除く。
 */
export function createTimeline() {
  /** @type {Entry<T>[]} */
  let entries = [];
  return {
    add(data, duration, now, options = {}) {
      const speed = options.speed && options.speed > 0 ? options.speed : 1;
      entries.push({ data, start: now + (options.delay ?? 0) / speed, duration: duration / speed });
    },
    active(now) {
      entries = entries.filter((e) => now < e.start + e.duration);
      return entries.filter((e) => now >= e.start).map((e) => ({ data: e.data, t: e.duration > 0 ? (now - e.start) / e.duration : 1 }));
    },
    busy(now, match = () => true) {
      return entries.some((e) => now < e.start + e.duration && match(e.data));
    },
    remove(match) {
      entries = entries.filter((e) => !match(e.data));
    },
    clear() {
      entries = [];
    },
  };
}
