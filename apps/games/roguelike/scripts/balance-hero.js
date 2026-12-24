// 主人公ごとの戦い方（GD 249 章）を、自動プレイがどれだけ使えたかを数える（measure.js から使う）。主人公の指定がない冒険では使わない。state と events を見るだけで、ゲームは変えない。
import { DIRECTIONS } from "@kit/grid";
import { distance } from "../src/core/body.js";
import { artAim, artNeedsDir, artOf, artWait, chainFoes, encoreLeft } from "../src/core/hero-arts.js";
import { cooldownOf } from "../src/core/gear-effects.js";
import { stepInPath } from "../src/core/step-in.js";
import { canSee, roomAt } from "../src/core/vision.js";
import { heroKit } from "../src/data/heroes.js";

/** @typedef {import("../src/core/reduce.js").GameState} GameState */
/** @typedef {import("../src/core/reduce.js").Action} Action */
/** 大技の数。turns は覚えてからのターン、fight はそのうち敵が見えていたターン、opens は受付の回数、chance は出せる相手がいたターン、beat は群れの鼓動が効いていたターン（beatFight は敵が見えていた分） @typedef {{ turns: number, fight: number, opens: number, chance: number, uses: number, beat: number, beatFight: number }} ArtCount */
/**
 * fight は敵が見えていたターン、skill は専用技を使った回数、skillReady はそのうち使える状態だったターン。
 * traitHits は特性が効いた回数（剣士は届く仲間がいた自分の攻撃、旅人は風の交代、魔物使いはそばに仲間がいて仲間が攻撃した数）、traitBase はその元になる数（剣士は自分の攻撃、旅人は仲間との入れ替わり、魔物使いは仲間の攻撃）。
 * far・near は 2 マス先と隣への踏み込み、farHall は部屋の外での 2 マス先、farChance は 2 マス先へ踏み込めたターン（farChanceHall は部屋の外）。
 * plain・haste は、待ちの短縮（集中・時縮めの指輪）がないときとあるときの大技の数。art は覚えた大技
 * @typedef {{ fight: number, skill: number, skillReady: number, traitHits: number, traitBase: number, far: number, near: number, farHall: number, farChance: number, farChanceHall: number, art: string | null, artFloor: number | null, plain: ArtCount, haste: ArtCount }} HeroCount
 */

/** @returns {ArtCount} */
const noArt = () => ({ turns: 0, fight: 0, opens: 0, chance: 0, uses: 0, beat: 0, beatFight: 0 });

/** @returns {HeroCount} */
export const heroCount = () => ({ fight: 0, skill: 0, skillReady: 0, traitHits: 0, traitBase: 0, far: 0, near: 0, farHall: 0, farChance: 0, farChanceHall: 0, art: null, artFloor: null, plain: noArt(), haste: noArt() });

/** 敵が見えているか @param {GameState} s */
const inFight = (s) => s.monsters.some((m) => !m.disguised && !m.under && canSee(s.map, s.player, m));

/** 今すぐ大技を出せる相手がいるか（回復と鼓動は、敵が見えていれば） @param {GameState} s @param {boolean} fight */
function artChance(s, fight) {
  const art = artOf(s);
  if (!art || encoreLeft(s) === 0 || artWait(s) > 0) return false;
  if (artNeedsDir(art)) return DIRECTIONS.some((d) => artAim(s, d)?.why === null);
  const kind = art.art?.kind;
  if (kind === "gale") return chainFoes(s).length > 0;
  return kind === "breath" || kind === "beat" ? fight : artAim(s)?.why === null;
}

/**
 * 1 手の前後を見比べて c に書き足す。
 * @param {HeroCount} c
 * @param {GameState} before
 * @param {GameState} s
 * @param {Action} action
 */
export function recordHero(c, before, s, action) {
  const kit = heroKit(before.hero);
  if (!kit) return;
  if (!before.player.art && s.player.art) { c.art = s.player.art; c.artFloor = s.floor; }
  if (s.turn === before.turn) return;
  const p = before.player;
  const fight = inFight(before);
  const slot = p.skills.findIndex((k) => k.id === kit.skill.id);
  const ready = p.skills[slot]?.cd === 0;
  const far = kit.skill.stepIn && ready ? DIRECTIONS.some((d) => stepInPath(before, kit.skill.stepIn ?? 0, d).to !== null) : false;
  const hall = roomAt(before.map, p) === null;
  if (fight) c.fight++;
  if (fight && ready) c.skillReady++;
  if (far) { c.farChance++; if (hall) c.farChanceHall++; }
  if (action.type === "skill" && action.slot === slot) {
    c.skill++;
    if (kit.skill.stepIn && action.dir) {
      const { to } = stepInPath(before, kit.skill.stepIn, action.dir);
      if (to) { c.far++; if (hall) c.farHall++; } else c.near++;
    }
  }
  countTrait(c, before, s, kit);
  const art = artOf(before);
  if (!art) return;
  const n = cooldownOf(p, art.cooldown, art.steady, art.kind) < art.cooldown ? c.haste : c.plain;
  n.turns++;
  if (fight) n.fight++;
  if (s.encore && s.encore.until !== before.encore?.until) n.opens++;
  if (artChance(before, fight)) n.chance++;
  if (action.type === "art") n.uses++;
  if (p.beat) { n.beat++; if (fight) n.beatFight++; }
}

/** @param {HeroCount} c @param {GameState} before @param {GameState} s @param {NonNullable<ReturnType<typeof heroKit>>} kit */
function countTrait(c, before, s, { trait }) {
  for (const e of s.events) {
    if (trait.swap && e.kind === "swap" && e.unit !== undefined) c.traitBase++;
    if (e.kind !== "attack") continue;
    if (trait.assist && e.attacker === "player") { c.traitBase++; if ((e.backers ?? 0) > 0) c.traitHits++; }
    if (trait.pack && before.allies.some((a) => a.id === e.attacker)) {
      const { range } = trait.pack;
      c.traitBase++;
      if (s.allies.some((a) => a.hp > 0 && distance(s.player, a) <= range)) c.traitHits++;
    }
  }
  if (trait.swap) c.traitHits += s.allies.filter((a) => a.galeTurn === before.turn && before.allies.find((b) => b.id === a.id)?.galeTurn !== a.galeTurn).length;
}
