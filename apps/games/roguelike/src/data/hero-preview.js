import { AMBER, SILVER } from "./sprites/designs.js";

export const HERO_CHOICES = [
  { id: "A", name: "銀髪の剣士", detail: "紺のマントと深紅の襟巻き", sprite: SILVER },
  { id: "B", name: "若葉の旅人", detail: "栗色の髪と翡翠の旅装", sprite: AMBER },
];

export const PREVIEW = {
  title: "主人公の姿を選ぶ", subtitle: "CHARACTER DESIGN   /   01", size: 32, zoom: 6,
  current: "現在の主人公", selected: "選択中", sample: "ダンジョンでの見え方",
  note: "正面の試作です。ここでの選択は冒険やセーブに影響しません。", sizes: [32,48,64],
  markup: `
  <style>
    *{box-sizing:border-box}
    body{margin:0;background:var(--background);color:var(--text);font:15px system-ui,sans-serif}
    main{max-width:790px;margin:auto;padding:clamp(18px,4vw,42px) 16px;text-align:center}
    small{color:var(--accent);font:600 11px monospace;letter-spacing:.18em;white-space:pre}
    h1{font-size:clamp(22px,4vw,30px);margin:8px 0 22px;letter-spacing:.07em}
    #choices,.pair{display:grid;grid-template-columns:1fr 1fr;gap:clamp(8px,2vw,18px)}
    button{color:inherit;font:inherit;border:1px solid var(--border);background:var(--surface);cursor:pointer;border-radius:12px;padding:12px}
    button[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
    button:focus-visible{outline:3px solid var(--cold);outline-offset:3px}
    button:hover{border-color:var(--text)}
    header{display:flex;align-items:center;justify-content:space-between;padding:0 4px;color:var(--accent);font:bold 14px monospace}
    header span{font:600 12px system-ui}
    [aria-pressed=false] span{visibility:hidden}
    canvas{display:block;image-rendering:pixelated;margin:auto;max-width:100%;height:auto}
    #choices canvas{background:radial-gradient(ellipse closest-side,var(--border),transparent)}
    strong{display:block;font-size:clamp(15px,2.3vw,19px);margin:8px 0 4px}
    p{font-size:13px;margin:4px 0 10px}
    section{display:flex;align-items:center;justify-content:space-between;margin:24px 0 12px}
    h2{font-size:15px;margin:0}select{padding:6px;background:var(--surface);color:inherit;border:1px solid var(--border);border-radius:6px}
    figure{margin:0;overflow:hidden}figcaption,footer{font-size:13px;margin-top:10px}
    footer{margin-top:24px;color:var(--muted)}
    .pair canvas{border-radius:6px}
    @media(max-width:500px){p,footer{font-size:11px}button{padding:8px}section{margin-top:18px}figcaption{font-size:11px}}
  </style>
  <small></small><h1></h1><div id="choices"></div>
  <section><h2></h2><select aria-label="マスの表示サイズ"></select></section>
  <div class="pair"><figure><canvas></canvas><figcaption></figcaption></figure>
  <figure><canvas></canvas><figcaption aria-live="polite"></figcaption></figure></div><footer></footer>`,
};
