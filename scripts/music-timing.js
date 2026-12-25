// ゲームのエンジンの予約を仮想時計で追う。実時間の CPU 負荷や実機の出音は測らない。
import { createSound, stepSeconds } from "../packages/sound/src/index.js";
import { BOSS_SONGS, NORMAL_SONGS } from "../apps/games/roguelike/src/data/music/index.js";

class Param {
  value = 0;
  setValueAtTime(value) { this.value = value; }
  setTargetAtTime() {}
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime() {}
  cancelScheduledValues() {}
}

class Context {
  sampleRate = 48_000;
  currentTime = 0;
  state = "running";
  destination = {};
  voices = new Set();
  gains = [];
  lastStart = 0;
  started = 0;
  late = 0;
  maxLate = 0;
  phaseError = 0;
  maxVoices = 0;
  step = 0;
  suspend() { this.state = "suspended"; return Promise.resolve(); }
  resume() { this.state = "running"; return Promise.resolve(); }
  createBuffer(_, size) {
    const data = new Float32Array(size);
    return { getChannelData: () => data };
  }
  createGain() {
    const gain = { gain: new Param(), connect() {}, disconnected: false, disconnect() { this.disconnected = true; } };
    if (this.gains.length < 3) this.gains.push(gain);
    return gain;
  }
  createStereoPanner() { return { pan: new Param(), connect() {} }; }
  createDelay() { return { delayTime: new Param(), connect() {} }; }
  createBiquadFilter() { return { frequency: new Param(), connect() {} }; }
  createBufferSource() { return this.createOscillator(); }
  createOscillator() {
    const node = {
      frequency: new Param(), detune: new Param(), connect() {}, end: Infinity,
      start: (when) => {
        const lfo = node.frequency.value === 5.5;
        if (!lfo) {
          this.started++;
          this.lastStart = Math.max(this.lastStart, when);
          const late = this.currentTime - when;
          if (late > 1e-7) {
            this.late++;
            this.maxLate = Math.max(this.maxLate, late);
          }
          if (this.step) {
            const index = Math.round((when - 0.05) / this.step);
            this.phaseError = Math.max(this.phaseError, Math.abs(when - (0.05 + index * this.step)));
          }
        }
        this.voices.add(node);
      },
      stop: (when = this.currentTime) => { node.end = when; },
    };
    return node;
  }
  collect() {
    this.maxVoices = Math.max(this.maxVoices, this.voices.size);
    for (const node of this.voices) {
      if (node.end > this.currentTime) continue;
      this.voices.delete(node);
      node.onended?.();
    }
  }
}

const realTimers = { setInterval, clearInterval, setTimeout };

/** エンジンの時計と壁時計を独立に進める。 */
function probe() {
  const context = new Context();
  const intervals = new Map();
  const timeouts = new Map();
  let sequence = 0;
  let audioMs = 0;
  let wall = 0;
  globalThis.setInterval = (fn) => { intervals.set(++sequence, fn); return sequence; };
  globalThis.clearInterval = (id) => { intervals.delete(id); };
  globalThis.setTimeout = (fn, ms) => { timeouts.set(++sequence, { fn, when: wall + ms }); return sequence; };
  const engine = createSound({ createContext: () => context });
  engine.unlock();
  return {
    context, engine,
    advance(ms, schedule = true) {
      wall += ms;
      if (context.state === "running") audioMs += ms;
      context.currentTime = audioMs / 1000;
      if (schedule) for (const fn of intervals.values()) fn();
      for (const [id, task] of timeouts) {
        if (task.when > wall) continue;
        timeouts.delete(id);
        task.fn();
      }
      context.collect();
    },
  };
}

function endurance(song) {
  const { engine, context, advance } = probe();
  context.step = stepSeconds(song.bpm, song.stepsPerBeat);
  engine.playMusic(song);
  const totals = [];
  const totalsVoices = [];
  for (let hour = 0; hour < 2; hour++) {
    const start = performance.now();
    context.maxVoices = 0;
    for (let i = 0; i < 72_000; i++) advance(50);
    totals.push(Math.round(performance.now() - start));
    totalsVoices.push(context.maxVoices);
  }
  engine.stopMusic();
  advance(50);
  return { started: context.started, late: context.late, phaseErrorSeconds: context.phaseError,
    maxVoicesByHour: totalsVoices, batchMsByHour: totals, voicesAfterStop: context.voices.size };
}

function stalled() {
  const { engine, context, advance } = probe();
  engine.playMusic(BOSS_SONGS.ironLord);
  for (let i = 0; i < 46; i++) advance(50);
  advance(600);
  return { late: context.late, maxLateMs: context.maxLate * 1000 };
}

function fadeAndPause() {
  const { engine, context, advance } = probe();
  engine.playMusic(NORMAL_SONGS.ruins);
  for (let i = 0; i < 46; i++) advance(50);
  const lastStartMs = (context.lastStart - context.currentTime) * 1000;
  const oldBus = context.gains[2];
  engine.playMusic(BOSS_SONGS.ironLord, { fadeMs: 700 });
  advance(50);
  engine.setPaused(true);
  const pausedAt = context.currentTime;
  advance(1000);
  const disconnectedWhilePaused = oldBus.disconnected;
  engine.setPaused(false);
  advance(50);
  return { lastStartMs, pausedAt, resumedAt: context.currentTime, disconnectedWhilePaused };
}

try {
  console.log(JSON.stringify({
    wingSongRise: endurance(BOSS_SONGS.wingSongRise), gatekeeper: endurance(BOSS_SONGS.gatekeeper),
    stalled600ms: stalled(), fadeAndPause: fadeAndPause(),
  }, null, 2));
} finally {
  Object.assign(globalThis, realTimers);
}
