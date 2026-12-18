import { createStore } from "@kit/storage";
import { STORE_KEY, NOTIFY_MS, validConfig } from "../data/fx-lab/config.js";
import { TEXT } from "../data/fx-lab/view.js";

/** @typedef {import("../data/fx-lab/config.js").Config} Config */
/** @param {string} id */
export const el = id => /** @type {HTMLElement} */ (document.getElementById(id));
/** @param {string} id */
export const input = id => /** @type {HTMLInputElement} */ (el(id));
/** @param {string} id */
export const select = id => /** @type {HTMLSelectElement} */ (el(id));

let timer = 0;
/** @param {string} text */
export function notify(text) {
  el("toast").textContent = text;
  clearTimeout(timer);
  timer = window.setTimeout(() => el("toast").textContent = "", NOTIFY_MS);
}

/** @param {() => Config} get @param {(c:Config)=>void} apply @param {()=>void} pause */
export function settings(get, apply, pause) {
  const store = createStore({
    key: STORE_KEY, version: 1, defaults: /** @type {{name:string, config:Config}[]} */ ([]),
    validate: /** @returns {v is {name:string, config:Config}[]} */ v => Array.isArray(v) && v.every(p => typeof p?.name === "string" && validConfig(p.config)),
  });
  const dialog = /** @type {HTMLDialogElement} */ (el("manager"));
  const saved = select("saved");
  const message = el("message");
  const json = /** @type {HTMLTextAreaElement} */ (el("json"));
  function refresh() {
    saved.replaceChildren(new Option(TEXT.choose, ""), ...store.load().map(p => new Option(p.name, p.name)));
  }
  /** @param {string} id */
  function open(id) {
    pause();
    message.textContent = "";
    el("dialog-title").textContent = el(id).textContent;
    el("preset-box").hidden = id !== "presets";
    el("json-box").hidden = id === "presets";
    el("apply").hidden = id === "copy";
    refresh();
    dialog.showModal();
  }
  el("presets").onclick = () => open("presets");
  el("import").onclick = () => { json.value = ""; open("import"); json.focus(); };
  el("close").onclick = () => dialog.close();
  el("copy").onclick = async () => {
    json.value = JSON.stringify(get(), null, 2);
    try { await navigator.clipboard.writeText(json.value); notify(TEXT.copied); }
    catch { open("copy"); json.select(); message.textContent = TEXT.manual; }
  };
  el("apply").onclick = () => {
    try {
      const data = JSON.parse(json.value);
      if (!validConfig(data)) throw Error();
      apply(data);
      dialog.close();
      notify(TEXT.loaded);
    } catch { message.textContent = TEXT.invalid; }
  };
  saved.onchange = () => input("preset-name").value = saved.value;
  el("save").onclick = () => {
    const name = input("preset-name").value.trim();
    if (!name) { message.textContent = TEXT.empty; return; }
    const list = store.load();
    if (list.some(p => p.name === name) && !confirm(TEXT.overwrite)) return;
    const ok = store.save([...list.filter(p => p.name !== name), { name, config: get() }]);
    message.textContent = ok ? TEXT.save : TEXT.failure;
    if (ok) { refresh(); saved.value = name; }
  };
  el("load").onclick = () => {
    const preset = store.load().find(p => p.name === saved.value);
    if (!preset) { message.textContent = TEXT.choose; return; }
    apply(preset.config);
    dialog.close();
    notify(TEXT.loaded);
  };
}
