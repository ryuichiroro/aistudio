// 実績の保存と、達成したときのログ（GD 188 章）。判定は core/achievements.js。
import { createStore } from "@kit/storage";
import { ACHIEVEMENTS, ACHIEVEMENT_STORE } from "../data/achievements.js";
import { activePerks, departSlots, dexFacts, hasTopAlly, isAchieved, migrateAchieved, newAchievements, nushiJoined, nushiTotal, offersDeclined, isPassive, openDungeons, recordsInRun, stockLevel, stockLimit, withPerks } from "../core/achievements.js";
import { clearCounts, savedCount, supportsMade } from "../core/achievement-counts.js";
import { missingTitles, ownedTitles, withHeroTitle, wornTitle } from "../core/hero-title.js";
import { lockClasses, unlockClasses } from "../core/class-lock.js";
import { copyState } from "../core/copy.js";
import { pushLog } from "../core/log.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */

/** @param {Pick<Storage, "getItem" | "setItem">} [storage] 既定は localStorage */
export function createAchievementStore(storage) {
  return createStore({ ...ACHIEVEMENT_STORE, defaults: /** @type {import("../core/achievements.js").Achieved} */ ({ done: [] }), validate: isAchieved, migrate: migrateAchieved, storage });
}

/**
 * 起動時に、これまでの記録で満たしている実績を知らせずに達成済みにする。
 * @param {{ store: ReturnType<typeof createAchievementStore>, records: import("../core/achievements.js").Records, enabled: boolean, played?: boolean, runIds?: readonly string[], runSupports?: number, clears?: () => readonly import("../core/expeditions.js").ClearEntry[], onEarned?: (ids: readonly string[]) => void }} options enabled が false（開発用の ?debug）なら達成も保存もしない。played は遊んだ記録があるか（なければ仲間のクラスをロックして始める。GD 220 章）。runIds は途中セーブの獲得分、runSupports は途中セーブに控えた援護の累計。clears は保存されたクリア記録（クリアしたターンだけ読む）。onEarned は新しく達成したときに呼ぶ（起動時の分は呼ばない）。
 */
export function createAchievements({ store, records, enabled, played = true, runIds, runSupports = 0, clears = () => [], onEarned }) {
  const saved = store.load();
  let done = saved.done;
  /** 効果を OFF にした実績の id（GD 199 章） @type {string[]} */
  let off = Array.isArray(saved.off) ? saved.off.filter((id) => typeof id === "string") : [];
  /** 選んだ称号（GD 221 章） @type {import("../core/hero-title.js").ChosenTitle} */
  let title = saved.title === null || typeof saved.title === "string" ? saved.title : undefined;
  const active = () => activePerks(done, off);
  const perked = (/** @type {GameState} */ state) => withPerks(state, active(), title);
  /** 仲間のクラスがロック中か。解放したら戻らない */
  let locked = enabled && (saved.classLocked === true || !played);
  const save = () => store.save({ done, nushi, ...(declined > 0 ? { declined } : {}), ...(supports > 0 ? { supports } : {}), ...(off.length > 0 ? { off } : {}), ...(locked ? { classLocked: true } : {}), ...(title !== undefined ? { title } : {}) });
  let earned = enabled && Array.isArray(runIds) ? runIds.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)) : [];
  /** 仲間にしたぬしの累計。加わったターンに保存し、減らさない */
  let nushi = nushiTotal(saved, records);
  let savedNushi = saved.nushi;
  /** 申し出を断った累計（GD 258 章）。ぬしの累計と同じく、断ったターンに保存し、減らさない。記録がなければ 0 から */
  let declined = Number.isSafeInteger(saved.declined) ? Math.max(0, saved.declined ?? 0) : 0;
  let savedDeclined = declined;
  /** 後ろからの援護の累計（GD 260 章）。減らさない。毎ターンはここに保存せず、途中セーブに控えた数（ターンごと）と多いほうを使う。冒険の終わりとページを離れるときに flush で保存する */
  let supports = Math.max(savedCount(saved.supports), savedCount(runSupports));
  let savedSupports = savedCount(saved.supports);
  /** 最後に見た図鑑と、そこから分かること（図鑑は変わると別のものになるので、同じなら計算し直さない） @type {{ dex: import("../core/dex.js").Dex, facts: import("../core/achievements.js").DexFacts } | null} */
  let seen = null;
  /** @param {import("../core/dex.js").Dex | undefined} dex */
  const factsOf = (dex) => {
    if (dex && dex !== seen?.dex) seen = { dex, facts: dexFacts(dex) };
    return seen?.facts;
  };
  /** @param {readonly import("../core/log.js").GameEvent[]} events @param {import("../core/achievements.js").Records} known @returns {string[]} 新しく達成した id */
  const achieve = (events, known) => {
    const fresh = enabled ? newAchievements(events, known, done) : [];
    if (enabled && (fresh.length > 0 || nushi !== (savedNushi ?? 0) || declined !== savedDeclined)) {
      done = [...done, ...fresh];
      save();
      savedNushi = nushi;
      savedDeclined = declined;
      savedSupports = supports;
    }
    return fresh;
  };
  /** 新しく達成した実績をログに足した state（なければ同じ state） @param {GameState} state @param {readonly string[]} fresh @returns {GameState} */
  const announce = (state, fresh) => {
    if (fresh.length === 0) return state;
    earned = [...earned, ...fresh];
    onEarned?.(fresh);
    const next = { ...perked(state), log: [...state.log] };
    for (const a of ACHIEVEMENTS) if (fresh.includes(a.id)) pushLog(next, a.log);
    return next;
  };
  /** 解放済みなのにロック中の冒険（解放の前に触れた道しるべからのやり直しなど）を解放する @param {GameState} state @returns {GameState} */
  const release = (state) => {
    if (locked || !state.classLocked) return state;
    const draft = { ...copyState(state), events: state.events };
    unlockClasses(draft);
    return draft;
  };
  if (locked && !saved.classLocked) save(); // 次に開いたときは遊んだ記録があるので、ロック中だと覚えておく
  achieve([], { ...records, nushi, declined, supports });
  return {
    /** 今回の実績を引き継ぐのは、同じ冒険の続きから始めるとき @param {boolean} resumed */
    begin: (resumed) => { if (!resumed) earned = []; },
    /** 今回獲得した実績の id @returns {readonly string[]} */
    earned: () => earned,
    /** 後ろからの援護の累計。途中セーブに控える */
    supports: () => supports,
    /** まだ保存していない援護の累計を保存する（なければ何もしない） */
    flush() {
      if (!enabled || supports === savedSupports) return;
      save();
      savedSupports = supports;
    },
    /** 1 ターン進んだあとの state を、一度だけ渡す。新しい実績を保存してログに足した state を返す。 @param {GameState} state @param {import("../core/dex.js").Dex} [dex] このターンを反映した図鑑（省けば前に渡したもの） @returns {GameState} */
    check: (state, dex) => {
      if (locked && !state.classLocked) { locked = false; save(); }
      nushi += nushiJoined(state.events);
      declined += offersDeclined(state.events);
      supports += supportsMade(state.events);
      return announce(perked(state), achieve(state.events, recordsInRun(state, nushi, factsOf(dex), declined, { supports, ...(state.status === "cleared" ? clearCounts(clears(), state) : {}) })));
    },
    /** クリア後にストックが変わったとき（登録・更新）に渡す。返すものは check と同じ @param {GameState} state @param {readonly import("../core/expeditions.js").StockEntry[]} stock @returns {GameState} */
    checkStock: (state, stock) => announce(state, achieve([], { cleared: false, topAlly: hasTopAlly(stock), topTeam: false, nushi, declined, supports, fuse: 0, heroMax: false, allyMax: false })),
    /** 冒険を始める・続ける・やり直すときの state に、達成済みで ON の実績の効果（合成の上がり幅・称号・仲間の極意）とクラスの解放を載せる @param {GameState} state @returns {GameState} */
    equip: (state) => release(perked(state)),
    /** 作ったばかりの冒険に、クラスのロックを載せる @param {GameState} state @returns {GameState} */
    fresh: (state) => (locked ? lockClasses(state) : state),
    /** 仲間のクラスがロック中か */
    classLocked: () => locked,
    /** 効果を OFF にした実績の id */
    off: () => off,
    /** 達成済みのパッシブの ON / OFF を切り替えて保存する。効くのは次に equip したとき @param {string} id @returns {boolean} 切り替えたか */
    toggle(id) {
      if (!enabled || !done.includes(id) || !ACHIEVEMENTS.some((a) => a.id === id && isPassive(a))) return false;
      off = off.includes(id) ? off.filter((x) => x !== id) : [...off, id];
      save();
      return true;
    },
    /** 名乗る称号を選んで保存する。null は称号なし。持っていないものは選べない @param {string | null} id @returns {boolean} 選べたか */
    wear(id) {
      if (!enabled || (id !== null && !ownedTitles(done).some((t) => t.id === id))) return false;
      title = id;
      save();
      return true;
    },
    /** 名乗る称号だけを今の選び方に合わせた state。ほかは変えない @param {GameState} state @returns {GameState} */
    titled: (state) => withHeroTitle(state, done, title),
    /** 手に入れた称号・名乗っている称号・まだ持っていない称号の数 */
    titles: () => ({ owned: ownedTitles(done), worn: wornTitle(done, title), missing: missingTitles(done) }),
    /** 達成済みの id */
    done: () => done,
    /** いま選べるダンジョン */
    dungeons: () => openDungeons(done),
    /** いま出発時にストックから連れて行ける数 */
    departSlots: () => departSlots(active()),
    /** いまストックから連れて行く仲間が始まる Lv */
    stockLevel: () => stockLevel(active()),
    /** いま連れて帰った仲間を残しておける数 */
    stockLimit: () => stockLimit(done),
  };
}
