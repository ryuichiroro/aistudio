// 音（GD 14 章）: @kit/sound で効果音と BGM を鳴らし、設定を保存する。最初のクリックかキー入力までは鳴らさない。
// 何をいつ鳴らすかは ui/sound-cues.js が決める。曲選びの乱数はゲームの乱数と別（シードに影響しない）。
import { createSound, shouldPause, watchPage } from "@kit/sound";
import { createRng } from "@kit/rng";
import { SFX } from "../data/sound.js";
import { BOSS_SONGS, NORMAL_SONGS } from "../data/music/index.js";
import { chooseMusic, createSoundSettingsStore, soundCues } from "./sound-cues.js";
import { createSoundPanel } from "./sound-panel.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/reduce.js").Action} Action */
/** @typedef {import("./sound-cues.js").MusicChoice} MusicChoice */

/**
 * 音の係を作り、設定画面を root に置く。
 * @param {HTMLElement} root
 * @param {{ onClose: () => void, extra?: HTMLElement[] }} handlers onClose は設定画面を閉じた、extra は設定画面に足す行
 */
export function createGameSound(root, handlers) {
  const engine = createSound();
  const store = createSoundSettingsStore();
  let settings = store.load();
  engine.setSettings(settings);
  const musicRng = createRng(Math.floor(Math.random() * 0x100000000)); // 曲選び専用（ゲームの rngState に触れない）
  /** @type {GameState | null} */
  let seen = null;
  /** @type {MusicChoice} */
  let current = null;
  let menuKey = "";
  let panelOpen = false;

  let page = { visible: true, focused: true };
  const applyPause = () => engine.setPaused(shouldPause({ ...page, pauseOnBlur: settings.pauseOnBlur ?? true }));
  watchPage((next) => { page = next; applyPause(); }); // 見えない・フォーカスが外れたら止め、戻ったら続きから（GD 14.1）

  const unlock = () => engine.unlock();
  for (const type of ["pointerdown", "keydown"]) document.addEventListener(type, unlock, { capture: true });

  const panel = createSoundPanel({
    onChange(next) {
      settings = next;
      store.save(next);
      engine.setSettings(next);
      applyPause();
      engine.playEffect(SFX.menu);
      panel.update(settings, panelOpen);
    },
    onClose: handlers.onClose,
    extra: handlers.extra,
  });
  root.append(panel.element);

  return {
    /**
     * reduce の前後で効果音を鳴らす。speed は早送りの倍率。
     * @param {GameState} prev @param {GameState} next @param {Action} action @param {number} speed
     */
    effects(prev, next, action, speed) {
      for (const c of soundCues(prev, next, action, speed)) engine.playEffect(SFX[c.name], c.delay);
    },
    /**
     * 描き直すたびに呼ぶ: BGM の切り替え、画面（持ち物・仲間・地図・ステータス・設定）の開閉の音、設定画面の表示。
     * @param {GameState} state
     * @param {boolean} playing 冒険の画面か
     * @param {string} menus 開いている画面を表す文字列（変わったら開閉の音）
     * @param {boolean} soundOpen 設定画面を出すか
     */
    update(state, playing, menus, soundOpen) {
      const choice = chooseMusic(seen, state, playing, current, () => musicRng.float());
      seen = state;
      if (choice) {
        current = choice;
        if (choice.kind === "stop") engine.stopMusic();
        else engine.playMusic((choice.kind === "boss" ? BOSS_SONGS : NORMAL_SONGS)[choice.index]);
      }
      if (menus !== menuKey) { if (menuKey !== "") engine.playEffect(SFX.menu); menuKey = menus; }
      panelOpen = soundOpen;
      panel.update(settings, soundOpen);
    },
  };
}
