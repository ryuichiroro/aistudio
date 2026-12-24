// 音（GD 14 章）: @kit/sound で効果音と BGM を鳴らし、設定を保存する。最初のクリックかキー入力までは鳴らさない。
// 何をいつ鳴らすかは ui/sound-cues.js が決める。曲選びの乱数はゲームの乱数と別（シードに影響しない）。
import { createSound, shouldPause, watchPage } from "@kit/sound";
import { AUDIO_DEBUG, MUSIC_FADE_MS, SELECTION_SFX, SFX } from "../data/sound.js";
import { BOSS_SONGS, EVENT_SONGS, NORMAL_SONGS, TITLE_SONG } from "../data/music/index.js";
import { chooseMusic, createSoundSettingsStore, hasten, isMeal, songMs, soundCues } from "./sound-cues.js";
import { createSoundPanel } from "./sound-panel.js";
import { showAudioDebug } from "./audio-debug.js";
import { bindSelectionSounds, createSelectionFeedback } from "./selection-sound.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("./sound-cues.js").MusicChoice} MusicChoice */

/**
 * 音の係を作り、設定画面を root に置く。
 * @param {HTMLElement} root
 * @param {{ onClose: () => void, lead?: HTMLElement[], extra?: HTMLElement[] }} handlers onClose は設定画面を閉じた、lead は設定画面の上、extra は設定画面に足す行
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
  /** 出来事の曲が流れている間のタイマー（終わったら current に戻す） @type {ReturnType<typeof setTimeout> | null} */
  let eventTimer = null;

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
  const selection = createSelectionFeedback(kind => engine.playEffect(SFX[SELECTION_SFX[kind]]));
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
    const fadeMs = eventTimer !== null ? MUSIC_FADE_MS : 0;
    if (eventTimer !== null) clearTimeout(eventTimer);
    eventTimer = null;
    if (!current || current.kind === "stop") engine.stopMusic({ fadeMs });
    else if (current.kind === "title") engine.playMusic(TITLE_SONG, { fadeMs: MUSIC_FADE_MS });
    else engine.playMusic(current.kind === "boss" ? BOSS_SONGS[current.song] : NORMAL_SONGS[current.song], { fadeMs: MUSIC_FADE_MS }); // 階を移るときは重ねて切り替える（GD 23 章）
  };
  /** 出来事の曲を 1 周流し、終わったら current に戻す @param {import("@kit/sound").Song} song */
  const playEvent = (song) => {
    if (eventTimer !== null) clearTimeout(eventTimer);
    engine.playMusic(song, { fadeMs: MUSIC_FADE_MS });
    eventTimer = setTimeout(playCurrent, songMs(song));
  };

  return {
    element: panel.element,
    closeAs: panel.closeAs,
    selection,
    /** 効果音を 1 つ鳴らす @param {import("../data/sound.js").SfxName} name @param {number} [delay] ミリ秒 */
    play: (name, delay = 0) => engine.playEffect(SFX[name], delay),
    /**
     * reduce の前後で効果音を鳴らす。仲間を食べたら不気味な曲を 1 周流す（GD 48.1）。speed は早送りの倍率。
     * @param {GameState} prev @param {GameState} next @param {Action} action @param {number} speed
     */
    effects(prev, next, action, speed) {
      for (const c of soundCues(prev, next, action, speed)) engine.playEffect(hasten(SFX[c.name], c.speed), c.delay);
      if (isMeal(prev, next, action)) playEvent(EVENT_SONGS.darkMeal);
    },
    /**
     * 描き直すたびに BGM の切り替えと設定画面の表示を更新する。
     * @param {GameState} state
     * @param {boolean} started 冒険を開始したか（終了画面を含む）
     * @param {boolean} soundOpen 設定画面を出すか
     */
    update(state, started, soundOpen) {
      const choice = chooseMusic(seen, state, started, current);
      seen = state;
      if (choice) {
        current = choice;
        if (choice.kind !== "stop" || eventTimer === null) playCurrent(); // 食べて倒れたときは、不気味な曲が終わってから止める
      }
      panelOpen = soundOpen;
      panel.update(settings, soundOpen);
    },
  };
}
