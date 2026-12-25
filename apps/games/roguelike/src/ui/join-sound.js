// 仲間になった音の選び方と鳴らし方（GD 274 章）。音のデータは data/join-sound.js。
import { effectMs } from "@kit/sound";
import { bossFormNumber } from "../core/boss-recruit.js";
import { uniqueMidBoss } from "../data/midbosses.js";
import { speciesById } from "../data/monsters.js";
import { CHOICE_SOUNDS } from "../data/choice-sound.js";
import { JOIN_PLAY, JOIN_SOUNDS } from "../data/join-sound.js";
import { SFX } from "../data/sound.js";

/** @typedef {import("../data/join-sound.js").JoinSound} JoinSound */
/** @typedef {import("./selection-sound.js").SelectionSound} SelectionSound */

/**
 * 仲間の格に合う音。格は大ボス・ぬし専用・中ボス・ぬしの順に見て、色違いが重なればきらめきの付いた音にする。
 * @param {Pick<import("../core/monster.js").Ally, "species" | "shiny" | "nushi">} ally
 * @returns {JoinSound}
 */
export function joinSoundOf({ species, shiny, nushi }) {
  const rank = bossFormNumber(species) > 0 ? "joinBoss" : speciesById(species).lord ? "joinLord" : uniqueMidBoss(species) ? "joinMidboss" : nushi ? "joinNushi" : null;
  if (!rank) return shiny ? "joinShiny" : "joinNormal";
  return shiny ? `${rank}Shiny` : rank;
}

/** 仲間になった音か @param {SelectionSound} kind @returns {kind is JoinSound} */
const isJoin = (kind) => Object.hasOwn(JOIN_SOUNDS, kind);

/**
 * 決定音と仲間になった音を鳴らす係。仲間になった音は決定音を兼ね、鳴っている間だけ BGM を下げる。軽い・ふつうの決定音では途切れず、次の大事な決定音にはゆずる。
 * @param {ReturnType<typeof import("@kit/sound").createSound>} engine
 */
export function createChoicePlayer(engine) {
  let endsAt = 0;
  let length = 0;
  return {
    /** @param {SelectionSound} kind */
    play(kind) {
      if (isJoin(kind)) {
        const { tones } = JOIN_SOUNDS[kind];
        engine.stopEffect("choice", 5); // 押した音の余韻と重ねない
        engine.playEffect(tones, 0, { solo: JOIN_PLAY.solo, duck: JOIN_PLAY.duck });
        length = effectMs(tones);
        endsAt = engine.status().time * 1000 + length;
        return;
      }
      if (CHOICE_SOUNDS[kind].tier === "big") { engine.stopEffect(JOIN_PLAY.solo, JOIN_PLAY.cutMs); length = 0; }
      engine.playEffect(SFX[CHOICE_SOUNDS[kind].sfx], 0, { solo: "choice" });
    },
    /** 仲間になった音の残り（ミリ秒。鳴っていなければ 0） @returns {number} */
    joinLeft: () => Math.max(0, Math.min(length, endsAt - engine.status().time * 1000)),
  };
}
