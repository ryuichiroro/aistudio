// 音の時計（AudioContext.currentTime）の見張り。state が running でも時計が止まって無音になる Safari の不具合を見分ける。

/**
 * 測る間隔と、比べてよい間隔の下限・上限（ミリ秒）。上限より空いたら、端末が眠っていたとみなして測り直す。
 * stalls は、続けて何回進んでいなければ「止まっている」とみなすか
 */
const WATCH = Object.freeze({ intervalMs: 400, minGapMs: 300, maxGapMs: 3000, stalls: 2 });

/**
 * 時計の見張りを作る。鳴らしてよい間（画面が見えていて一時停止中でない間）だけ start しておく。
 * stop と start をまたいだ値は比べない。見張るだけで、再開や作り直しは使う側が行う。
 * @param {() => Pick<AudioContext, "state" | "currentTime"> | null} context 今の AudioContext
 */
export function createClockWatch(context) {
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;
  /** @type {{ ctx: object, state: string, time: number, at: number } | null} */
  let last = null;
  let still = 0;
  /** 操作の中で再開を試したか（running でない音は、試したあとの時計だけで判断する） */
  let tried = false;

  const measure = () => {
    const ctx = context();
    if (!ctx || (ctx.state !== "running" && !tried)) { last = null; still = 0; return; }
    const now = { ctx, state: ctx.state, time: ctx.currentTime, at: performance.now() };
    const gap = last ? now.at - last.at : 0;
    if (!last || last.ctx !== ctx || last.state !== now.state || gap > WATCH.maxGapMs) still = 0;
    else if (now.time !== last.time) { still = 0; tried = false; }
    else if (gap < WATCH.minGapMs) return;
    else still++;
    last = now;
  };
  const stop = () => {
    if (timer !== null) clearInterval(timer);
    timer = null;
    last = null;
    still = 0;
    tried = false;
  };

  return {
    /** 見張りを始める（前の記録は捨てる） */
    start() {
      stop();
      timer = setInterval(measure, WATCH.intervalMs);
      /** @type {any} */ (timer).unref?.(); // Node では、見張りだけのために終了を待たせない
    },
    /** 見張りをやめ、記録を捨てる */
    stop,
    /** 操作の中で再開を試したことを伝える */
    tried() { if (context()?.state !== "running") tried = true; },
    /** @returns {boolean} 続けて測っても時計が進まず、今も止まったままか */
    stalled() {
      const ctx = context();
      return ctx !== null && last !== null && last.ctx === ctx && still >= WATCH.stalls && ctx.currentTime === last.time;
    },
  };
}
