// 音のテスト用の偽物: 呼ばれたことを記録する AudioContext と、手で進める時計。

/** 予約どおりに変わる値（直線の変化だけを再現する） @param {{ currentTime: number }} ctx */
function fakeParam(ctx) {
  let from = { value: 0, at: 0 };
  let to = null;
  return {
    get value() {
      if (!to) return from.value;
      const t = to.at <= from.at ? 1 : Math.max(0, Math.min(1, (ctx.currentTime - from.at) / (to.at - from.at)));
      return from.value + (to.value - from.value) * t;
    },
    set value(v) { from = { value: v, at: ctx.currentTime }; to = null; },
    setValueAtTime(value, at) { from = { value, at }; to = null; },
    linearRampToValueAtTime(value, at) { to = { value, at }; },
    cancelScheduledValues() { from = { value: this.value, at: ctx.currentTime }; to = null; },
    setTargetAtTime() {}, exponentialRampToValueAtTime() {},
  };
}

export function fakeContext() {
  const calls = /** @type {string[]} */ ([]);
  const notes = [];
  const destination = { name: "destination" };
  const node = () => ({
    out: /** @type {any[]} */ ([]), gain: fakeParam(ctx), frequency: fakeParam(ctx),
    connect(to) { this.out.push(to); }, disconnect() { this.out = []; },
  });
  /** 鳴らし始めた音（when は鳴り始める時刻、calledAt は予約した時刻、止めたら stopped） */
  const sources = [];
  const source = () => ({ ...node(), start(when = 0) { this.when = when; this.calledAt = ctx.currentTime; sources.push(this); }, stop(at) { if (at === undefined) this.stopped = true; }, onended: null });
  const ctx = {
    /** 止めると、running のまま時計だけが進まない（Safari の不具合） */
    frozen: false,
    calls, notes, sources, currentTime: 0, state: "running", destination, sampleRate: 8000,
    createGain: () => node(),
    createOscillator: () => {
      calls.push("osc");
      const osc = source();
      const start = osc.start;
      return Object.assign(osc, { detune: fakeParam(ctx), type: "", start(when) { notes.push(this.frequency.value); start.call(this, when); } });
    },
    createStereoPanner: () => ({ ...node(), pan: fakeParam(ctx) }),
    createBiquadFilter: () => node(),
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createBufferSource: () => { calls.push("noise"); return { ...source(), buffer: null, loop: false }; },
    suspend: () => { calls.push("suspend"); ctx.state = "suspended"; return Promise.resolve(); },
    resume: () => { calls.push("resume"); ctx.state = "running"; return Promise.resolve(); },
    close: () => { calls.push("close"); ctx.state = "closed"; return Promise.resolve(); },
  };
  return ctx;
}

/**
 * タイマーと performance.now を偽物にする。pass(ms) で、running で止まっていない AudioContext の時計も一緒に進む。
 * @param {import("node:test").TestContext} t
 * @param {ReturnType<typeof fakeContext>[]} [contexts]
 */
export function fakeTime(t, contexts = []) {
  let now = 0;
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  t.mock.method(performance, "now", () => now);
  return {
    pass(ms) {
      for (let left = ms; left > 0; left -= 50) {
        now += 50;
        for (const c of contexts) if (c.state === "running" && !c.frozen) c.currentTime += 0.05;
        t.mock.timers.tick(50);
      }
    },
  };
}
