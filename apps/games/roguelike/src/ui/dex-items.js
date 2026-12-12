// 図鑑の武器・防具・装飾・アイテムのページ（GD 69 章）: 一覧と、1 つずつの詳しいページ。描画のみ。
import { RARITY_COLORS, RARITY_NAMES, THEME } from "../data/view.js";
import { DEX_TEXT } from "../data/dex.js";
import { itemById } from "../data/items.js";
import { ITEM_SPRITES } from "../data/sprites/index.js";
import { hasItem, itemProgress, itemsIn } from "../core/dex-items.js";
import { button, DETAIL_SCALE, dexBody, dexCard, dexGrid, dexPicture, LIST_SCALE } from "./dex-parts.js";
import { itemSparkle, withSparkle } from "./sparkle.js";

/** @typedef {import("../core/dex.js").Dex} Dex */
/** @typedef {import("../core/dex-items.js").ItemGroup} ItemGroup */

/**
 * 分類の一覧（手に入れていないものは影と ？？？）。
 * @param {Dex} dex
 * @param {ItemGroup} group
 * @param {(id: string) => void} onOpen
 * @returns {HTMLElement[]}
 */
export function itemList(dex, group, onOpen) {
  const p = itemProgress(dex, group);
  const progress = document.createElement("div");
  progress.textContent = DEX_TEXT.itemProgress(p.seen, p.total);
  const grid = dexGrid();
  for (const item of itemsIn(group)) {
    const got = hasItem(dex, item.id);
    const sprite = ITEM_SPRITES[item.id];
    const card = dexCard(dexPicture(sprite.rows, sprite.palette, !got, LIST_SCALE), item.name, got, () => onOpen(item.id), item.rarity ? RARITY_COLORS[item.rarity] : THEME.text);
    card.dataset.item = item.id;
    grid.append(card);
  }
  return [progress, grid];
}

/**
 * 1 つの詳しいページ: 名前・絵・レア度・効果・手に入る場所。
 * @param {string} id
 * @param {() => void} onBack
 * @returns {HTMLElement[]}
 */
export function itemDetail(id, onBack) {
  const item = itemById(id);
  const sprite = ITEM_SPRITES[id];
  const top = document.createElement("div");
  top.append(button(DEX_TEXT.back, onBack));
  const name = document.createElement("div");
  Object.assign(name.style, { fontSize: "1.2em", color: item.rarity ? RARITY_COLORS[item.rarity] : THEME.text });
  name.textContent = item.name;
  const picture = withSparkle(dexPicture(sprite.rows, sprite.palette, false, DETAIL_SCALE), itemSparkle(item.rarity));
  picture.style.alignSelf = "flex-start";
  return [top, name, picture, dexBody([
    item.description,
    DEX_TEXT.rarity(item.rarity ? RARITY_NAMES[item.rarity] : null),
    item.weight > 0 ? DEX_TEXT.fromFloor(item.minFloor ?? 1) : DEX_TEXT.fromNushi,
  ])];
}
