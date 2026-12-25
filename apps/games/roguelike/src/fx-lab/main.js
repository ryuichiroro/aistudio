import { HERO_ARTS, HERO_LOOK } from "../data/hero-look.js";
import { ITEMS } from "../data/items.js";
import { WORN_GEAR } from "../data/sprites/index.js";
import { ELEMENT_NAMES } from "../data/element-fx.js";
import { QUALITY } from "../data/fx.js";
import { COLOR, FONT } from "@kit/styles";
import { CATALOG, DEFAULTS, DIRS, FORMS, FRAME_MS, GROUPS, KINDS, LIMITS, METRIC_MS, RANGES, RESULTS, SAMPLE_RATIO } from "../data/fx-lab/config.js";
import { TEXT, VIEW } from "../data/fx-lab/view.js";
import { SKILL_ELEMENTS, lookOf } from "../data/skill-fx.js";
import { buildScene, createSceneFx } from "./scene.js";
import { createAudio } from "./audio.js";
import { compareView, createStage } from "./stage.js";
import { createHeroComparison } from "./hero-comparison.js";
import { createHeroFramesSheet } from "./hero-frames-sheet.js";
import { createAuraComparison } from "./aura-comparison.js";
import { createBurnComparison } from "./burn-comparison.js";
import { el, input, select, settings, notify } from "./settings.js";

/** @typedef {import("../data/fx-lab/config.js").Config} Config */
/** @typedef {"single"|"loop"|"cycle"|"random"} Mode */
for (const [key, value] of Object.entries({ ...COLOR, ...FONT })) document.documentElement.style.setProperty("--" + key, value);
const main = /** @type {HTMLElement} */ (document.querySelector("main"));
main.innerHTML = VIEW;
const stage = createStage(/** @type {HTMLCanvasElement} */ (document.querySelector("canvas")));
const criticalStage = createStage(/** @type {HTMLCanvasElement} */ (document.querySelector("#critical-arena canvas")));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
/** @param {ReturnType<typeof buildScene>} current */
const previewFx = current => createSceneFx(current, select("quality").value, motion.matches);
const audio = createAudio();
const heroSelect = select("hero-look");
const heroComparePose = select("hero-compare-pose");
const heroCompareDirection = select("hero-compare-direction");
const drawHeroComparison = createHeroComparison(el("hero-comparison"));
const drawHeroFrames = createHeroFramesSheet(el("hero-frames"));
for (const [id, create] of /** @type {const} */ ([["aura-comparison", createAuraComparison], ["burn-comparison", createBurnComparison]])) create(el(id), () => /** @type {keyof typeof QUALITY} */ (select("quality").value || "normal"), () => motion.matches);
for (const { id, name } of HERO_ARTS) heroSelect.add(new Option(id + "　" + name, id));
const weaponSelect = select("hero-weapon");
for (const { id, name, slot } of ITEMS) if (slot === "weapon" && WORN_GEAR[id]) weaponSelect.add(new Option(name, id));
heroSelect.onchange = () => draw();
weaponSelect.onchange = () => draw();
input("actor-shiny").onchange = () => draw();
heroComparePose.onchange = heroCompareDirection.onchange = () => draw();
/** @type {Config} */
let config = { ...DEFAULTS };
let scene = buildScene(config);
let fx = previewFx(scene);
/** @type {ReturnType<typeof buildScene> | null} */
let comparison = null;
let comparisonFx = fx;
let elapsed = scene.duration * SAMPLE_RATIO;
let running = false, last = 0, lastMetric = 0, frames = 0;
/** @type {Mode} */
let mode = "single";
const seek = input("seek");
const catalog = el("catalog");
const query = input("query");
const kind = select("kind");
const element = select("element");
for (const [id,name] of Object.entries(ELEMENT_NAMES)) element.add(new Option(name,id));
const skill = () => CATALOG.find(s => s.id === config.skill) ?? CATALOG[0];

for (const id of ["attacker", "target"]) {
  for (const [label, actors] of Object.entries(GROUPS)) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const a of actors) group.append(new Option(label === a.name ? label : label + " · " + a.name, a.id));
    select(id).append(group);
  }
}
for (const [id, choices] of Object.entries({ quality: QUALITY, result: RESULTS, direction: DIRS, formation: FORMS })) {
  for (const [key, label] of Object.entries(choices)) select(id).add(new Option(label, key));
}
kind.add(new Option(TEXT.all, ""));
for (const k of new Set(CATALOG.map(s => s.kind))) kind.add(new Option(KINDS[k] ?? k, k));

function highlight() {
  for (const button of catalog.querySelectorAll("button")) {
    const active = button.value === (comparison ? "" : config.skill);
    button.setAttribute("aria-pressed", String(active));
    if (active) button.scrollIntoView({ block: "nearest" });
  }
}
function filter() {
  const term = query.value.trim().normalize("NFKC").toLowerCase();
  const list = CATALOG.filter(s => (!element.value || SKILL_ELEMENTS[s.id] === element.value) && (!kind.value || s.kind === kind.value) &&
    (s.name + " " + s.id).normalize("NFKC").toLowerCase().includes(term));
  catalog.replaceChildren();
  el("total").textContent = TEXT.counts(list.length, CATALOG.length);
  if (!list.length) catalog.textContent = TEXT.none;
  for (const s of list) {
    const button = document.createElement("button");
    button.value = s.id;
    button.title = s.desc;
    button.style.setProperty("--chip", s.id ? lookOf(s.id).colors[0] : COLOR.accent);
    const tag = document.createElement("small");
    tag.textContent = KINDS[s.kind] ?? s.kind;
    button.append(s.name, tag);
    button.onclick = () => { config.skill = s.id; play("single"); };
    catalog.append(button);
  }
  highlight();
}
query.oninput = filter;
kind.onchange = element.onchange = filter;

function describe() {
  const s = comparison ? CATALOG.find(s => !s.id) ?? CATALOG[0] : skill();
  el("name").textContent = comparison ? TEXT.compare : s.name;
  el("type").hidden = comparison !== null;
  el("type").textContent = KINDS[s.kind] ?? s.kind;
  el("desc").textContent = s.desc;
  el("cd").textContent = s.cooldown ? TEXT.cd + " " + s.cooldown + " " + TEXT.turns : "";
  el("a-name").textContent = select("attacker").selectedOptions[0].text;
  el("b-name").textContent = select("target").selectedOptions[0].text;
  el("warning").textContent = config.result === "defeat" && config.target === "player" ? TEXT.heroDown :
    s.id && !SKILL_ELEMENTS[s.id] ? TEXT.unimplemented : "";
  highlight();
}
/** @param {HTMLInputElement} field */
function fill(field) {
  field.style.setProperty("--fill", (Number(field.value) - Number(field.min)) / (Number(field.max) - Number(field.min)) * 100 + "%");
}
function sync() {
  for (const [key, value] of Object.entries(config)) {
    if (key === "skill") continue;
    if (key === "sound") input(key).checked = config.sound;
    else if (key === "color") input(key).value = config.color || lookOf(config.skill).colors[0];
    else input(key).value = String(value);
    if (key in RANGES) {
      fill(input(key));
      el("out-" + key).textContent = TEXT.scaled(Number(value));
    }
  }
  el("original").textContent = config.color ? TEXT.base + " ↶" : TEXT.base;
}
function state() {
  el("pause").textContent = running ? TEXT.pause : TEXT.resume;
  el("status").textContent = running ? (mode === "single" ? TEXT.running : TEXT[mode]) :
    elapsed === 0 ? TEXT.ready : elapsed >= scene.duration ? TEXT.ended : TEXT.paused;
  el("status").classList.toggle("live", running);
  for (const id of ["cycle","loop","random"]) el(id).setAttribute("aria-pressed", String(id === mode));
}
function draw() {
  const start = performance.now();
  const frame = fx.frame(elapsed);
  const actors = scene.actors.filter(a => a.defeatAt > elapsed);
  const lookId = HERO_ARTS.find(c => c.id === heroSelect.value)?.id ?? HERO_LOOK.default;
  const appearance = { look: lookId, weapon: weaponSelect.value || null, shiny: input("actor-shiny").checked };
  const direction = /** @type {Config["direction"]} */ (heroCompareDirection.value);
  drawHeroComparison(direction, heroComparePose.value, appearance.weapon);
  drawHeroFrames(lookId, appearance.weapon);
  let particles = stage.draw({ actors }, frame, config, fx.boardTime(elapsed), appearance);
  if (comparison) particles += criticalStage.draw(comparison, comparisonFx.frame(elapsed), config, comparisonFx.boardTime(elapsed), appearance);
  const time = elapsed * config.duration;
  const end = scene.duration * config.duration;
  seek.max = String(end);
  seek.value = String(time);
  fill(seek);
  el("fx").textContent = String(fx.count(elapsed));
  el("particles").textContent = String(particles);
  el("time").textContent = String(Math.round(time));
  el("frame").textContent = TEXT.frames(Math.round(time / FRAME_MS));
  el("now").textContent = (time / 1000).toFixed(3) + TEXT.sec;
  el("end").textContent = (end / 1000).toFixed(3) + TEXT.sec;
  el("cost").textContent = (performance.now() - start).toFixed(2);
}
function rebuild(compare = comparison !== null) {
  scene = buildScene(compare ? { ...config, skill: "", result: "hit" } : config);
  comparison = compare ? buildScene({ ...config, skill: "", result: "critical" }) : null;
  const area = comparison ? compareView(scene.actors) : undefined;
  stage.resize(area);
  criticalStage.resize(area);
  el("critical-arena").hidden = el("normal-label").hidden = !compare;
  resetFx();
  describe();
}
function resetFx() {
  fx = previewFx(scene);
  if (comparison) comparisonFx = previewFx(comparison);
}
function pause() {
  running = false;
  audio.stop();
  el("fps").textContent = "—";
  state();
}
/** @param {number} pos */
function jump(pos) {
  if (pos < elapsed) resetFx();
  elapsed = Math.min(scene.duration, Math.max(0,pos));
  pause();
  draw();
}
function resume() {
  if (config.sound) audio.unlock();
  if (elapsed >= scene.duration) { elapsed = 0; resetFx(); }
  if (config.sound && elapsed === 0) audio.play(scene, -1, 0);
  last = lastMetric = performance.now();
  frames = 0;
  running = true;
  state();
  draw();
}
/** @param {Mode} next */
function play(next, compare = false) {
  mode = next;
  if (mode === "cycle" || mode === "random") {
    query.value = kind.value = element.value = "";
    filter();
    config.skill = CATALOG[mode === "cycle" ? 0 : Math.floor(Math.random() * CATALOG.length)].id;
  }
  audio.stop();
  sync();
  rebuild(compare);
  elapsed = 0;
  resume();
}
function advance() {
  if (mode === "single") { pause(); return; }
  if (mode === "random" || mode === "cycle") {
    const index = CATALOG.indexOf(skill());
    if (mode === "cycle" && index === CATALOG.length - 1) { mode = "single"; pause(); return; }
    const step = mode === "cycle" ? 1 : 1 + Math.floor(Math.random() * (CATALOG.length - 1));
    config.skill = CATALOG[(index + step) % CATALOG.length].id;
    if (!config.color) input("color").value = lookOf(config.skill).colors[0];
    rebuild();
  } else resetFx();
  elapsed = 0;
  if (config.sound) audio.play(scene, -1, 0);
}
/** @param {number} now */
function tick(now) {
  requestAnimationFrame(tick);
  if (!running) return;
  const prev = elapsed;
  elapsed = Math.min(scene.duration, elapsed + Math.max(0,now - last) * config.speed / config.duration);
  last = now;
  if (config.sound) audio.play(scene, prev, elapsed);
  frames++;
  if (now - lastMetric >= METRIC_MS) {
    el("fps").textContent = String(Math.round(1000 * frames / (now - lastMetric)));
    frames = 0;
    lastMetric = now;
  }
  if (elapsed >= scene.duration) advance();
  draw();
}

el("play").onclick = () => play("single");
el("compare-critical").onclick = () => play("single", true);
el("pause").onclick = () => running ? pause() : resume();
el("step").onclick = () => jump(elapsed + FRAME_MS / config.duration);
el("reset").onclick = () => { mode = "single"; jump(0); };
seek.oninput = () => jump(Number(seek.value) / config.duration);
for (const id of /** @type {const} */ (["cycle","random","loop"])) {
  el(id).onclick = () => { if (mode === id) { mode = "single"; state(); } else play(id); };
}
for (const key of Object.keys(DEFAULTS)) {
  if (key === "skill") continue;
  const field = input(key);
  field.oninput = () => {
    if (key in LIMITS && (!field.value || !field.validity.valid)) return;
    const value = key === "sound" ? field.checked : typeof DEFAULTS[/** @type {keyof Config} */ (key)] === "number" ? Number(field.value) : field.value;
    Object.assign(config, { [key]: value });
    if (key === "sound") { if (config.sound) audio.unlock(); else audio.stop(); return; }
    if (key === "speed") return;
    if (key in RANGES || key === "color") {
      sync();
      if (elapsed >= scene.duration) jump(scene.duration * SAMPLE_RATIO);
      else draw();
    } else {
      const fraction = elapsed / scene.duration;
      rebuild(key !== "result" && comparison !== null);
      if (running) { elapsed = 0; if (config.sound) audio.play(scene, -1, 0); }
      else jump(scene.duration * (fraction >= 1 ? SAMPLE_RATIO : fraction));
    }
  };
  if (key in LIMITS) field.onblur = () => sync();
}
el("original").onclick = () => { config.color = ""; sync(); draw(); };
el("restore").onclick = () => {
  const rangeKeys = /** @type {(keyof typeof RANGES)[]} */ (Object.keys(RANGES));
  for (const key of rangeKeys) config[key] = DEFAULTS[key];
  config.color = DEFAULTS.color;
  config.sound = DEFAULTS.sound;
  audio.stop();
  sync(); draw(); notify(TEXT.reset);
};
settings(() => config, c => {
  config = { ...c };
  mode = "single";
  query.value = kind.value = element.value = "";
  filter(); sync(); rebuild(false); jump(scene.duration * SAMPLE_RATIO);
}, pause);
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
filter(); sync(); describe(); state(); draw();
requestAnimationFrame(tick);

select("quality").onchange = () => play("single", comparison !== null);
motion.addEventListener("change", () => { resetFx(); draw(); });
