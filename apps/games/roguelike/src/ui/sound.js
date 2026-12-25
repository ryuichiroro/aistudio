// 音（GD 14 章）: @kit/sound で効果音と BGM を鳴らし、設定を保存する。最初のクリックかキー入力までは鳴らさない。
// 何をいつ鳴らすかは ui/sound-cues.js が決める。曲選びの乱数はゲームの乱数と別（シードに影響しない）。
import { createSound, effectiveVolume, shouldPause, watchPage } from "@kit/sound";
import { AUDIO_DEBUG, MUSIC_FADE_MS, SFX } from "../data/sound.js";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../data/music/index.js";
import { chooseMusic, createSoundSettingsStore, hasten, isMeal, soundCues } from "./sound-cues.js";
import { createSoundPanel } from "./sound-panel.js";
import { showAudioDebug } from "./audio-debug.js";
import { bindSelectionSounds, createSelectionFeedback } from "./selection-sound.js";
import { createChoicePlayer } from "./join-sound.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("./sound-cues.js").MusicChoice} MusicChoice */

/** ゲームで流す曲（id → 曲） @type {Readonly<Record<string, import("@kit/sound").Song>>} */
const SONGS = Object.freeze({ titleTheme: TITLE_SONG, ...NORMAL_SONGS, ...BOSS_SONGS, ...EVENT_SONGS });
/** @param {Exclude<MusicChoice, null | { kind: "stop" }>} choice */
const songId = (choice) => (choice.kind === "title" ? "titleTheme" : choice.song);

/**
 * 音の係を作り、設定画面を root に置く。
 * @param {HTMLElement} root
 * @param {{ onClose: () => void, lead?: HTMLElement[], extra?: HTMLElement[], onSong?: (id: string) => void }} handlers onSong はゲームの場面で曲が流れ始めた（音量 0 や消音でも。図鑑の聞き直しでは呼ばない）、onClose は設定画面を閉じた、lead は設定画面の上、extra は設定画面に足す行
 */
export function createGameSound(root, handlers) {
  const engine = createSound();
  const store = createSoundSettingsStore();
  let settings = store.load();
  engine.setSettings(settings);
  /** @type {GameState | null} */
  let seen = null;
  /** @type {MusicChoice} */
  let current = null;
  let panelOpen = false;
  /** 出来事の曲が流れている間か（終わったら current に戻す） */
  let eventOn = false;
  /** 図鑑で聞き直している曲の id（GD 269 章。終わったら current に戻す） @type {string | null} */
  let listening = null;

  let page = { visible: true, focused: true };
  const applyPause = () => engine.setPaused(shouldPause({ ...page, pauseOnBlur: settings.pauseOnBlur ?? true }));
  watchPage((next) => {
    page = next;
    applyPause();
  });

  /** @param {Event} event */
  const unlock = (event) => {
    if (document.visibilityState === "hidden") return;
    if (event.isTrusted && (!page.focused || !page.visible)) {
      page = { visible: true, focused: true };
      if (engine.paused()) applyPause();
    }
    // Safari では音の時計が止まって無音のままになることがある。止まっているかは engine が測り、そのときだけ作り直す（GD 14.1）。
    engine.unlock({ recreate: event.isTrusted && event.type !== "pointerdown" });
  };
  for (const type of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) document.addEventListener(type, unlock, { capture: true });
  const choices = createChoicePlayer(engine);
  const selection = createSelectionFeedback(choices.play);
  bindSelectionSounds(root, selection);

  const panel = createSoundPanel({
    onChange(next) {
      settings = next;
      store.save(next);
      engine.setSettings(next);
      applyPause();
      panel.update(settings, panelOpen);
    },
    onClose: handlers.onClose,
    lead: handlers.lead,
    extra: handlers.extra,
  });
  root.append(panel.element);
  if (new URLSearchParams(location.search).has(AUDIO_DEBUG.param)) showAudioDebug(root, engine.status);

  /** current の曲を流す（止めるなら止める） */
  const playCurrent = () => {
    const fadeMs = eventOn || listening ? MUSIC_FADE_MS : 0;
    eventOn = false;
    listening = null;
    if (!current || current.kind === "stop") engine.stopMusic({ fadeMs });
    else engine.playMusic(SONGS[songId(current)], { fadeMs: MUSIC_FADE_MS }); // 階を移るときは重ねて切り替える（GD 23 章）
  };
  /** 出来事の曲を 1 周流し、終わったら current に戻す @param {import("@kit/sound").Song} song */
  const playEvent = (song) => {
    eventOn = true;
    listening = null;
    engine.playMusic(song, { fadeMs: MUSIC_FADE_MS, onEnd: playCurrent });
  };

  return {
    /** 図鑑の聞き直し（GD 269 章）。場面の曲が変わったら、そちらが勝つ */
    listen: {
      /** 曲をくり返し流す。ほかの曲を聞いていれば切り替える @param {string} id */
      play(id) {
        if (!SONGS[id]) return;
        eventOn = false;
        listening = id;
        engine.playMusic(SONGS[id], { fadeMs: MUSIC_FADE_MS });
      },
      /** やめて、今の場面の曲に戻す */
      stop() { if (listening) playCurrent(); },
      /** @returns {string | null} 聞いている曲の id */
      playing: () => listening,
      /** @returns {boolean} BGM の音量が 0 か消音か */
      silent: () => effectiveVolume(settings.bgm) === 0,
    },
    element: panel.element,
    closeAs: panel.closeAs,
    selection,
    /** 効果音を 1 つ鳴らす @param {import("../data/sound.js").SfxName} name @param {number} [delay] ミリ秒 */
    play: (name, delay = 0) => engine.playEffect(SFX[name], delay),
    /** 仲間になった音の残り（ミリ秒）。重ねたくない音は、これだけ遅らせる（GD 274 章） */
    joinLeft: choices.joinLeft,
    /**
     * reduce の前後で効果音を鳴らす。仲間を食べたら不気味な曲を 1 周流す（GD 48.1）。speed は早送りの倍率。
     * @param {GameState} prev @param {GameState} next @param {Action} action @param {number} speed
     */
    effects(prev, next, action, speed) {
      for (const c of soundCues(prev, next, action, speed)) engine.playEffect(hasten(SFX[c.name], c.speed), c.delay);
      if (!isMeal(prev, next, action)) return;
      playEvent(EVENT_SONGS.darkMeal);
      handlers.onSong?.("darkMeal");
    },
    /**
     * 描き直すたびに BGM の切り替えと設定画面の表示を更新する。
     * @param {GameState} state
     * @param {boolean} started 冒険を開始したか（終了画面を含む）
     * @param {boolean} soundOpen 設定画面を出すか
     */
    update(state, started, soundOpen) {
      const choice = chooseMusic(seen, state, started, current);
      const moved = seen !== null && (seen.seed !== state.seed || seen.floor !== state.floor || state.turn < seen.turn);
      seen = state;
      if (choice) current = choice;
      // 出来事の曲の間は、階を移れば同じ曲の階でもすぐ替える。食べて倒れたときは、不気味な曲が終わってから止める
      if (eventOn ? moved || (choice && choice.kind !== "stop") : choice) {
        playCurrent();
        if (current && current.kind !== "stop") handlers.onSong?.(songId(current));
      }
      panelOpen = soundOpen;
      panel.update(settings, soundOpen);
    },
  };
}
