// クリア後・冒険前の選択と、冒険とは別の保存（GD 12.2）。
import { createStore } from "@kit/storage";
import { EXPEDITIONS, EXPEDITION_TEXT as T } from "../data/expeditions.js";
import { addDefeat, defeatEntry } from "../core/defeats.js";
import { CLASSES } from "../data/classes.js";
import { HERO_CHOICES } from "../data/hero-look.js";
import { dungeonById } from "../data/dungeons.js";
import { inDungeon } from "./in-dungeon.js";
import { intoDungeon } from "../core/new-game.js";
import { createOrderPick } from "./order-pick.js";
import { allyOrderStatus, orderBy } from "../core/ally-order.js";
import { withBossMate } from "../core/boss-recruit.js";
import { clearEntry, emptyExpeditions, isExpeditions, recordClear, registerStock, releaseStock, soundExpeditions, startWithStock, stockRegistration } from "../core/expeditions.js";

/** @typedef {import("../core/reduce.js").GameState} GameState */
/** @typedef {import("../core/expeditions.js").Expeditions} Expeditions */
/** @typedef {import("../core/expeditions.js").ClearEntry} ClearEntry */
/** @typedef {import("../data/classes.js").ClassId} ClassId */
/** @typedef {(prepare?: (state: GameState) => GameState | null) => boolean} Begin */
/** @typedef {"history" | "stock" | "achievements" | "credits" | "register"} OpenPanel */
/** titles は実績画面から開く称号の一覧 @typedef {{ kind: OpenPanel | "titles" | "departure" | "dungeon" | "hero" } | { kind: "details" | "farewell" | "class", id: number } | { kind: "replace", ally: number, target?: number }} Panel */

/** @param {Pick<Storage, "getItem" | "setItem">} [storage] */
export function createExpeditionStore(storage) {
  const store = createStore({ key: EXPEDITIONS.key, version: EXPEDITIONS.version, defaults: emptyExpeditions(), validate: isExpeditions, storage });
  return { ...store, load: () => soundExpeditions(store.load()) };
}

/** @returns {string} 同じシードで始めても冒険ごとに異なる ID */
export function adventureId() {
  return crypto.getRandomValues(new Uint32Array(4)).join("-");
}

/**
 * ストックの操作と、クリア記録・出発の選択を管理する。
 * @param {{ store: ReturnType<typeof createExpeditionStore>, defeats?: ReturnType<typeof import("./defeats.js").createDefeatStore>, state: () => GameState, redraw: () => void, enabled: boolean, select?: import("../ui/selection-sound.js").Select, onBossMate?: (mate: import("../core/monster.js").Ally) => void, onStock?: (stock: readonly import("../core/expeditions.js").StockEntry[]) => void, achieved?: () => readonly string[], hero?: () => import("../data/hero-look.js").HeroLook, resumable?: () => boolean, dungeons?: () => readonly Readonly<import("../data/dungeons.js").Dungeon>[], slots?: () => number, stockLevel?: () => number, stockLimit?: () => number, classLocked?: () => boolean, viewOnly?: () => boolean }} options viewOnly は冒険中か（見るだけで、お別れ・称号・パッシブを変えられない。GD 252 章）、hero は前に選んだ主人公（あれば、出発の前にいつも主人公を選ぶ。GD 249 章）、resumable は保存した続きがあるか。achieved は達成済みの実績の id、slots はストックから連れて行ける数、stockLevel はその仲間が始まる Lv、stockLimit は残しておける数、classLocked は仲間のクラスがロック中か（クラスを選ばずに出発する。GD 220 章）、onStock は登録・更新でストックが変わったとき（実績。GD 188 章）。dungeons は選べるダンジョン（2 つ以上なら出発の前に選ぶ。GD 188 章）。onBossMate は大ボスの仲間がストックに入ったとき（図鑑の記録。GD 184 章）
 */
export function createExpeditionFlow({ store, defeats, state, redraw, enabled, select = () => {}, onBossMate, onStock, hero: usual, resumable = () => false, achieved = () => [], dungeons = () => [dungeonById()], slots = () => EXPEDITIONS.departSlots, stockLevel = () => EXPEDITIONS.startLevel, stockLimit = () => EXPEDITIONS.stockLimit, classLocked = () => false, viewOnly = () => false }) {
  let data = store.load(), lost = defeats?.load() ?? [];
  /** @type {Panel | null} */
  let panel = null;
  /** @type {Begin | null} */
  let begin = null;
  /** @type {ClearEntry | null} */
  let current = null;
  let dungeon = dungeonById().id;
  /** 選んでいる主人公 */
  let hero = usual?.();
  /** 出発に決めた仲間（選んだ順） @type {{ entry: import("../core/expeditions.js").StockEntry, role: ClassId | null }[]} */
  let party = [];
  let notice = "";
  let clearNotice = "";

  /** @param {Panel | null} next */
  function show(next) {
    panel = next;
    order.sync();
    notice = "";
    redraw();
  }

  /** 出発前の仲間の順番選び（GD 248 章） */
  const order = createOrderPick({
    ids: () => party.map((p) => p.entry.id), redraw, select, commit: (ids) => flow.reorderDeparture(ids),
    ready: () => panel?.kind === "departure" && allyOrderStatus(achieved(), party.length) === "ready",
  });

  /** 今回のクリアで「連れて帰らずに戻る」を選んだか */
  let skipped = false;

  /** @param {Expeditions} next */
  function save(next) {
    if (!store.save(next)) { select("blocked"); notice = T.saveFailed; redraw(); return false; }
    data = next;
    return true;
  }

  /** @param {number} id @param {number} [replaceId] */
  function register(id, replaceId) {
    const stored = store.load();
    const run = withBossMate(state());
    const next = registerStock(stored, run, id, replaceId, stockLimit());
    if (next === stored) { select("blocked"); data = stored; show(null); return; }
    if (!save(next)) return;
    const mate = run.bossMate;
    if (mate?.id === id) onBossMate?.(mate);
    onStock?.(next.stock);
    const ally = run.allies.find((entry) => entry.id === id);
    clearNotice = ally?.stockId === undefined ? T.saved : T.updated;
    select("join");
    show(null);
  }

  const flow = {
    order,
    view: () => ({ panel, data, defeats: lost, party, slots: slots(), stockLevel: stockLevel(), stockLimit: stockLimit(), dungeons: dungeons(), hero, resumable: resumable(), current, notice, clearNotice, canManage: enabled && !viewOnly(), viewOnly: viewOnly(), canRegister: enabled && current !== null &&
      !data.clears.find((entry) => entry.run === current?.run)?.registered &&
      data.clears.some((entry) => entry.run === current?.run) && withBossMate(state()).allies.length > 0 }),
    isOpen: () => panel !== null,
    /** 連れて帰る仲間を選んでいる途中か（入れ替えの相手選びと確認も） */
    isRegistering: () => panel?.kind === "register" || panel?.kind === "replace",
    /** @param {import("../data/keys.js").KeyAction} input */
    input(input) {
      if (input.type === "close") flow.close();
      else if (input.type === "slot" && order.active()) order.pressAt(input.index);
      else if (input.type === "slot" && panel?.kind === "class") {
        const choice = CLASSES[input.index];
        if (choice) flow.depart(choice.id); else select("blocked");
      }
      else if (input.type === "slot" && panel?.kind === "dungeon") {
        const choice = dungeons()[input.index];
        if (choice) flow.pickDungeon(choice.id); else select("blocked");
      }
      else if (input.type === "slot" && panel?.kind === "hero") {
        const choice = HERO_CHOICES[input.index];
        if (choice) flow.chooseHero(choice.id);
        select(choice ? "cursor" : "blocked");
      }
      else if (input.type === "confirm" && panel?.kind === "hero") flow.pickHero();
      else if (input.type === "confirm" && panel?.kind === "farewell") flow.farewell();
    },
    /** @param {number | null} time */
    cleared(time) {
      if (!enabled) return;
      const entry = clearEntry(state(), time, Date.now());
      current = entry && inDungeon(entry, state());
      clearNotice = "";
      skipped = false;
      if (!current) return;
      data = store.load();
      const next = recordClear(data, current);
      if (next === data || store.save(next)) data = next;
      else clearNotice = T.historySaveFailed;
    },
    /** 倒れて、やり直さずに終わった。同じ冒険は 1 回だけ残す @param {number | null} time */
    defeated(time) {
      const entry = enabled && defeats ? defeatEntry(state(), time, Date.now()) : null;
      clearNotice = "";
      if (!entry || !defeats) return;
      lost = addDefeat(defeats.load(), inDungeon(entry, state()));
      if (!defeats.save(lost)) clearNotice = T.historySaveFailed;
    },
    /** @param {OpenPanel} kind */
    open(kind) {
      if (kind === "register" && (!enabled || state().status !== "cleared")) return;
      data = store.load();
      select("open");
      show({ kind });
    },
    /** 実績画面から称号の一覧を開く。閉じると実績画面に戻る（GD 221 章） */
    openTitles() {
      if (panel?.kind !== "achievements" || viewOnly()) return;
      select("open");
      show({ kind: "titles" });
    },
    /** 1 つ前へ戻る。順番を並べる間は、並べるのをやめるだけ */
    close() {
      if (order.cancel()) return;
      select("cancel");
      if (panel?.kind === "titles") { show({ kind: "achievements" }); return; }
      if (panel?.kind === "details") show({ kind: "stock" });
      else if (panel?.kind === "farewell") show({ kind: "details", id: panel.id });
      else if (panel?.kind === "class") show({ kind: "departure" });
      else if (panel?.kind === "departure" && party.length > 0) { party = party.slice(0, -1); show({ kind: "departure" }); }
      else if (panel?.kind === "departure" && usual) show({ kind: "hero" });
      else if ((panel?.kind === "departure" || panel?.kind === "hero") && dungeons().length > 1) show({ kind: "dungeon" });
      else if (panel?.kind === "replace" && panel.target !== undefined) show({ kind: "replace", ally: panel.ally });
      else if (panel?.kind === "replace") show({ kind: "register" });
      else { begin = null; show(null); }
    },
    skipRegistration() {
      if (flow.isRegistering()) { skipped = true; select("cancel"); show(null); }
    },
    /**
     * クリア画面から帰る前に、連れて帰れる仲間がいて、まだ選びも断りもしていなければ仲間選びを開く。
     * @returns {boolean} 開いたか（true なら、まだ帰らない）
     */
    askRegistration() {
      if (skipped || state().status !== "cleared" || !flow.view().canRegister) return false;
      if (!withBossMate(state()).allies.some((ally) => "ivs" in stockRegistration(data.stock, ally))) return false;
      flow.open("register");
      return true;
    },
    /** @param {Begin} start @returns {boolean} ダンジョン・主人公・同行者を選ぶ画面を開いたか */
    beforeNew(start) {
      if (!enabled) return false;
      data = store.load();
      dungeon = dungeonById().id;
      const choosing = dungeons().length > 1;
      if (!choosing && !usual && data.stock.length === 0) return false;
      hero = usual?.();
      begin = start;
      party = [];
      panel = { kind: choosing ? "dungeon" : usual ? "hero" : "departure" };
      notice = "";
      return true;
    },
    /** ダンジョンを選ぶ。次は主人公選び。主人公を選ばないなら、ストックに仲間がいれば同行者選びへ、いなければ出発する @param {import("../data/dungeons.js").DungeonId} id */
    pickDungeon(id) {
      if (panel?.kind !== "dungeon" || !dungeons().some((d) => d.id === id)) return;
      dungeon = id;
      if (usual) { select("confirm"); show({ kind: "hero" }); return; }
      if (data.stock.length === 0) { flow.depart(); return; }
      select("confirm");
      show({ kind: "departure" });
    },
    /** 主人公を選び替える（保存は出発が決まったとき） @param {import("../data/hero-look.js").HeroLook} id */
    chooseHero(id) {
      if (panel?.kind !== "hero") return;
      hero = id;
      redraw();
    },
    /** 選んでいる主人公に決める。ストックに仲間がいれば同行者選びへ、いなければ出発する */
    pickHero() {
      if (panel?.kind !== "hero") return;
      if (data.stock.length === 0) { flow.depart(); return; }
      select("confirm");
      show({ kind: "departure" });
    },
    /** @param {number} id */
    inspect(id) {
      if (panel?.kind === "stock" && data.stock.some((entry) => entry.id === id)) { select("open"); show({ kind: "details", id }); }
    },
    askFarewell() {
      if (enabled && !viewOnly() && panel?.kind === "details") { select("open"); show({ kind: "farewell", id: panel.id }); }
    },
    farewell() {
      if (!enabled || viewOnly() || panel?.kind !== "farewell") return;
      const stored = store.load();
      const next = releaseStock(stored, panel.id);
      if (next === stored) data = stored;
      else if (!save(next)) return;
      select(next === stored ? "blocked" : "farewell");
      show({ kind: "stock" });
    },
    /** 連れて行く仲間を選ぶ（次にクラスを選ぶ。ロック中は選ばない）。選択中ならもう一度で外す。枠が埋まっていれば選べない @param {number} id */
    pickDeparture(id) {
      const entry = data.stock.find((candidate) => candidate.id === id);
      if (panel?.kind !== "departure" || !entry) return;
      if (order.active()) { order.stop(); redraw(); }
      if (party.some((p) => p.entry.id === id)) { party = party.filter((p) => p.entry.id !== id); select("cancel"); show(panel); }
      else if (party.length >= slots()) select("blocked");
      else if (classLocked()) { party = [...party, { entry, role: null }]; select("confirm"); show(panel); }
      else show({ kind: "class", id });
    },
    /** 出発前に選んだ仲間を、並べたい順の id どおりに並べ替える @param {readonly number[]} ids */
    reorderDeparture(ids) {
      if (panel?.kind !== "departure" || allyOrderStatus(achieved(), party.length) !== "ready") return;
      const next = orderBy(party, ids, (p) => p.entry.id);
      if (next === party) return;
      party = next;
      select("confirm");
      show(panel);
    },
    /** role があれば、選んでいる仲間のクラスを決めて仲間選びへ戻る。なければ、選んだ仲間と出発する @param {ClassId} [role] */
    depart(role) {
      if (!begin) return;
      order.stop();
      const id = panel?.kind === "class" ? panel.id : undefined;
      const entry = data.stock.find((candidate) => candidate.id === id);
      if (role !== undefined && !entry) return;
      if (role !== undefined && entry) { party = [...party, { entry, role }]; select("classPick"); show({ kind: "departure" }); return; }
      const started = begin((fresh) => {
        let next = intoDungeon(fresh, dungeon, hero);
        for (const mate of party) {
          const moved = startWithStock(next, mate.entry, mate.role, slots(), stockLevel());
          if (moved === next) return null;
          next = moved;
        }
        return next;
      });
      if (!started) { select("blocked"); notice = T.cannotPlace; redraw(); return; }
      begin = null; // 出発の音は、冒険が始まるところ（input/title.js）で鳴らす
      show(null);
    },
    /** @param {number} id */
    pickRegistration(id) {
      if (panel?.kind !== "register") return;
      const ally = withBossMate(state()).allies.find((entry) => entry.id === id);
      if (!ally) return;
      data = store.load();
      const registration = stockRegistration(data.stock, ally);
      if (!("ivs" in registration)) { select("blocked"); return; }
      if (registration.kind === "available" && data.stock.length >= stockLimit()) { select("confirm"); show({ kind: "replace", ally: id }); }
      else register(id);
    },
    /** @param {number} id */
    pickReplacement(id) {
      if (panel?.kind === "replace" && data.stock.some((entry) => entry.id === id)) show({ ...panel, target: id });
    },
    replace() {
      if (panel?.kind === "replace" && panel.target !== undefined) register(panel.ally, panel.target);
    },
  };
  return flow;
}
