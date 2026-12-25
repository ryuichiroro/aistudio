// 開発画面の文言と静的な配置。ユーザー入力は HTML に埋め込まない。
import { COLOR } from "@kit/styles";
import { BURN_STAGES } from "../burn-aura.js";
import { AURA_SAMPLES, BURN_SAMPLES, DIRS, RANGES, LIMITS, SPEEDS } from "./config.js";
import { HERO_ARTS } from "../hero-look.js";

export const TEXT = {
  all: "すべての種類", base: "元の色", custom: "指定色", none: "一致する技がありません",
  unimplemented: "専用演出は未実装",
  auto: "技の設定を使用", invalid: "形式・技名・設定範囲を確認してください", copied: "JSON をコピーしました",
  loaded: "設定を読み込みました", save: "保存しました", failure: "保存できませんでした",
  empty: "プリセット名を入力してください", choose: "保存済みの設定を選択", reset: "調整値を初期値に戻しました",
  overwrite: "同じ名前のプリセットを上書きしますか？", manual: "コピー欄から手動でコピーしてください",
  heroDown: "主人公の撃破専用演出は未実装", pause: "Ⅱ　一時停止", resume: "▷　再開", running: "再生中", paused: "一時停止", ready: "待機中", ended: "再生終了",
  sound: "効果音", cycle: "全技を順番に再生中", random: "ランダム再生中", loop: "ループ再生中",
  single: "単発再生", compare: "通常攻撃と会心", cd: "待機", turns: "ターン", amount: "ダメージ / 回復量", sec: "s", ms: "ms",
  counts: (/** @type {number} */ n, /** @type {number} */ total) => n + " / " + total,
  frames: (/** @type {number} */ n) => n + " F",
  scaled: (/** @type {number} */ x) => x.toFixed(2) + "×",
  range: (/** @type {number} */ n) => n + " マス",
  clamp: "配置が収まる範囲で距離を調整しています",
};
const sliders = Object.entries(RANGES).map(([k,[min,max,step,label]]) =>
  `<label class="slider"><span>${label}</span><output id="out-${k}"></output>
  <input id="${k}" type="range" min="${min}" max="${max}" step="${step}"></label>`).join("");
/** @param {keyof typeof LIMITS} id */
function numeric(id) {
  const [min,max] = LIMITS[id];
  return `<input type="number" min="${min}" max="${max}" id="${id}" step="1">`;
}
const heroSamples = HERO_ARTS.map(({ id, name }) =>
  `<figure><canvas aria-label="${name}の元絵"></canvas><figcaption>${id} ${name}<br>元絵 32×32</figcaption></figure>
<figure><canvas aria-label="${name}の輪郭付きの絵"></canvas><figcaption>${id} ${name}<br>輪郭付き 32×32</figcaption></figure>`).join("");
const heroDirections = Object.entries(DIRS).map(([dir, label]) =>
  `<option value="${dir}"${dir === "s" ? " selected" : ""}>${label}</option>`).join("");
const frameNames = ["元絵", "待機 1", "待機 2", "歩き 1", "歩き 2", "攻撃"];
const heroFrameRows = Object.entries(DIRS).map(([dir, label]) =>
  `<tr data-dir="${dir}"><th scope="row">${label}</th>${frameNames.map((name) => `<td><canvas aria-label="${label} ${name}"></canvas></td>`).join("")}</tr>`).join("");
const auraSamples = AURA_SAMPLES.map(({ name }) =>
  `<figure><canvas aria-label="${name}のオーラ"></canvas><div data-card></div><figcaption>${name}</figcaption></figure>`).join("");
const burnSamples = BURN_SAMPLES.flatMap(({ id, name }) => BURN_STAGES.map((_, i) =>
  `<figure data-who="${id}" data-stage="${i + 1}"><canvas aria-label="${name} 炎上+${i + 1}"></canvas><figcaption>${name}　炎上+${i + 1}</figcaption></figure>`)).join("");
export const VIEW = `
<header><div class="mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="currentColor"><path d="M15 1h2v6h3v4h4v3h7v3h-7v3h-4v4h-3v7h-2v-7h-3v-4H8v-3H1v-3h7v-3h4V7h3z"/><path fill="var(--background)" d="M13 13h6v6h-6z"/></svg></div>
<h1>戦闘エフェクト検証室</h1><span class="tag">G10</span><span class="local">LOCAL</span>
<div class="tools"><button id="copy">JSON コピー</button><button id="import">インポート</button><button id="presets">プリセット</button></div></header>
<div class="workspace">
<aside class="left panel">
<h2><i>01</i>キャラクター</h2>
<label class="actor"><span>主人公</span><select id="hero-look"></select></label>
<label class="actor"><span>主人公の武器</span><select id="hero-weapon"><option value="">装備なし</option></select></label>
<label><input id="actor-shiny" type="checkbox">モンスターを色違いにする</label>
<label class="actor"><span>攻撃者</span><select id="attacker"></select></label>
<label class="actor"><span>対象</span><select id="target"></select></label>
<h2 class="divider"><i>02</i>スキル <small id="total"></small></h2>
<input type="search" id="query" placeholder="スキル名を検索" aria-label="スキル名を検索">
<select id="element" aria-label="属性フィルター"><option value="">すべての属性</option></select>
<select id="kind" aria-label="種類別フィルター"></select>
<div id="catalog" aria-label="スキル一覧"></div>
</aside>
<section class="center">
<div class="panel preview">
<div class="preview-head"><strong id="name"></strong><span id="type" class="tag"></span><span id="status"></span></div>
<div class="arenas"><div class="arena"><canvas aria-label="戦闘プレビュー"></canvas>
<span class="arena-label" id="normal-label" hidden>通常攻撃</span>
<div class="legend"><span id="a-name"></span><b> / </b><span id="b-name"></span></div>
<span id="frame"></span><span id="warning"></span></div>
<div class="arena" id="critical-arena" hidden><canvas aria-label="会心のプレビュー"></canvas><span class="arena-label">会心</span></div></div>
<div class="metrics"><span>FPS <b id="fps">—</b></span><span>描画 <b id="cost">—</b> ms</span><span>演出 <b id="fx">0</b></span><span>粒子 <b id="particles">0</b></span><span>経過 <b id="time">0</b> ms</span></div>
</div>
<div class="panel simulation"><h2><i>03</i>戦闘シミュレーション</h2>
<div class="fields">
<label>戦闘演出<select id="quality"></select></label><label>戦闘結果<select id="result"></select></label><label>${TEXT.amount}${numeric("amount")}</label><label>対象数${numeric("targets")}</label>
<label>配置<select id="formation"></select></label><label>方向<select id="direction"></select></label><label>距離（マス）${numeric("distance")}</label>
</div>
<details class="hero-comparison" id="hero-comparison">
<summary>主人公の輪郭比較（1マス・64px）</summary>
<div class="hero-comparison-controls">
<label>方向<select id="hero-compare-direction">${heroDirections}</select></label>
<label>ポーズ<select id="hero-compare-pose"><option value="idle">待機</option><option value="step-one">歩き 1</option><option value="step-two">歩き 2</option></select></label>
<label><input id="hero-compare-gray" type="checkbox">灰色表示</label>
</div>
<div class="hero-comparison-grid">
${heroSamples}
</div></details>
<details class="hero-comparison hero-frames" id="hero-frames">
<summary>主人公の全方向・全コマ（左の「主人公」「主人公の武器」で切り替え）</summary>
<table><thead><tr><td></td>${frameNames.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${heroFrameRows}</tbody></table></details>
<details class="hero-comparison aura-comparison" id="aura-comparison">
<summary>オーラ比較（上は盤面、下はカード。「戦闘演出」で切り替え）</summary>
<div class="hero-comparison-grid">
${auraSamples}
</div></details>
<details class="hero-comparison burn-comparison" id="burn-comparison">
<summary>炎上比較（「戦闘演出」で切り替え）</summary>
<div class="hero-comparison-controls">
<label>段階<select id="burn-stage"><option value="">すべて</option>${BURN_STAGES.map((_, i) => `<option value="${i + 1}">+${i + 1}</option>`).join("")}</select></label>
<label>姿<select id="burn-who"><option value="">すべて</option>${BURN_SAMPLES.map(({ id, name }) => `<option value="${id}">${name}</option>`).join("")}</select></label>
<button id="burn-up">段階が上がる</button><button id="burn-again">+3 のままかけ直す</button>
</div>
<div class="hero-comparison-grid">
${burnSamples}
</div></details></div>
</section>
<aside class="right panel">
<h2><i>04</i>エフェクト調整<button id="restore" class="link">初期値に戻す</button></h2>
<div class="sliders">${sliders}</div>
<div class="row"><span>エフェクトカラー</span><button id="original" class="link">元の色</button><input type="color" id="color" value="${COLOR.cold}" aria-label="エフェクトカラー"></div>
<label class="row">効果音<input id="sound" type="checkbox" role="switch"></label>
<div class="detail"><div><strong>スキル詳細</strong><small id="cd"></small></div><p id="desc"></p></div>
</aside>
</div>
<footer class="panel"><div class="timeline"><output id="now"></output><input id="seek" type="range" min="0" step="any" aria-label="再生位置"><output id="end"></output></div>
<div class="transport">
<button id="play" class="primary">▶　単発再生</button><button id="pause">Ⅱ　一時停止</button>
<button id="compare-critical">通常攻撃と会心を再生</button>
<button id="step">1F 送り</button><button id="reset">リセット</button>
<div class="modes"><button id="loop">ループ</button><button id="cycle">全技連続</button><button id="random">ランダム</button></div>
<label>再生速度<select id="speed">${SPEEDS.map(x=>`<option value="${x}">${x}×</option>`).join("")}</select></label></div></footer>
<dialog id="manager"><div class="dialog-head"><h2 id="dialog-title"></h2><button id="close" aria-label="閉じる">×</button></div>
<div id="json-box"><textarea id="json" rows="11" spellcheck="false" aria-label="設定 JSON"></textarea><button class="primary" id="apply">読み込む</button></div>
<div id="preset-box"><label>プリセット名<input id="preset-name" maxlength="48" placeholder="例：氷の大槍・低速"></label><button id="save">現在の設定を保存</button>
<label>保存された設定<select id="saved"></select></label><button id="load" class="primary">読み込む</button></div><p id="message" role="status"></p></dialog>
<div id="toast" role="status"></div>`;
