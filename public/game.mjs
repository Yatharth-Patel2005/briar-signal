import { advance, formatTime, newRun, pulse, restoreProgress } from "./model.mjs";
import { LEVELS } from "./levels.mjs";
import { createRenderer } from "./render.mjs";

const $ = id => document.getElementById(id);
const paint = createRenderer($("field"));
const touchControls = Array.from(document.querySelectorAll("[data-key]"));
const keys = new Map();
const bindings = new Map([
  ["ArrowUp", "ArrowUp"], ["w", "ArrowUp"],
  ["ArrowDown", "ArrowDown"], ["s", "ArrowDown"],
  ["ArrowLeft", "ArrowLeft"], ["a", "ArrowLeft"],
  ["ArrowRight", "ArrowRight"], ["d", "ArrowRight"]
]);
const progressKey = "briar-signal.progress";
let saved;
try { saved = JSON.parse(localStorage.getItem(progressKey)); } catch {}
let { records, highest } = restoreProgress(saved);
let levelIndex = 0;
let run;
let screen = "intro";
let previous = null;
let animationFrame = 0;
let soundOn = false;
let audio;
try {
  const oldRecord = Number(localStorage.getItem("briar-signal.best"));
  if (!records.has(LEVELS[0].id) && oldRecord > 0 && Number.isFinite(oldRecord)) {
    records.set(LEVELS[0].id, oldRecord);
    highest = Math.max(highest, 1);
  }
} catch {}

try {
  const lastLevel = Number(localStorage.getItem("briar-signal.last-level"));
  if (Number.isInteger(lastLevel) && lastLevel >= 0 && lastLevel <= highest) levelIndex = lastLevel;
} catch {}

function updateLevelPicker() {
  $("level").replaceChildren(...LEVELS.map((level, index) => {
    let label = `${index + 1} · ${level.name}`;
    if (index > highest) label += " (locked)";
    else if (records.has(level.id)) label += ` · Best ${formatTime(records.get(level.id), true)}`;
    const option = new Option(label, index);
    option.disabled = index > highest;
    return option;
  }));
  $("level").value = String(levelIndex);
  const level = LEVELS[levelIndex];
  $("field").setAttribute("aria-label", `${level.name}. ${level.lights.length} amber lights and an exit gate.`);
  setText("unlocked", `${highest + 1} / ${LEVELS.length} unlocked`);
}

function selectLevel(index) {
  if (!Number.isInteger(index) || index < 0 || index > highest) return;
  levelIndex = index;
  try { localStorage.setItem("briar-signal.last-level", String(index)); } catch {}
  run = newRun(LEVELS[levelIndex]);
  updateLevelPicker();
  setText("status", `Collect all ${run.lights.length} amber lights to open the gate.`);
  showPanel("intro", run.level.name, run.level.intro, "Enter the forest");
  paint(run);
}
$("level").addEventListener("change", event => selectLevel(Number(event.target.value)));

const tones = { recharge: [523, 784, 1047], light: [440, 660], gate: [392, 523, 784], pulse: [220, 330], hit: [130, 95], thorn: [155, 105], won: [523, 659, 784], lost: [196, 146] };
function playTone(name) {
  if (!soundOn || !audio || audio.state !== "running") return;
  for (const [index, frequency] of (tones[name] || []).entries()) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const start = audio.currentTime + index * .085;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.085, start);
    envelope.gain.exponentialRampToValueAtTime(.001, start + .15);
    oscillator.connect(envelope).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + .16);
  }
}
$("sound").addEventListener("click", async () => {
  soundOn = !soundOn;
  if (soundOn) {
    try {
      audio ??= new AudioContext();
      await audio.resume();
    } catch { soundOn = false; }
  }
  $("sound").setAttribute("aria-pressed", String(soundOn));
  $("sound").textContent = soundOn ? "Sound on" : "Sound off";
});

function setText(id, value) {
  const field = $(id);
  if (field.textContent !== value) field.textContent = value;
}
function redrawStats() {
  const lives = run.player.hearts;
  setText("hearts", Array.from({ length: 3 }, (_, i) => i < lives ? "♥" : "♡").join(" "));
  const livesLabel = `${lives} of 3 lives`;
  if ($("hearts").getAttribute("aria-label") !== livesLabel) $("hearts").setAttribute("aria-label", livesLabel);
  setText("lights", `${run.collected} / ${run.lights.length}`);
  setText("time", formatTime(run.time));
  const best = records.get(run.level.id);
  setText("best", best ? formatTime(best, true) : "—");
  $("pulse").disabled = screen !== "playing" || run.cooldown > 0;
  const label = run.cooldown > 0 ? `Pulse · ${Math.ceil(run.cooldown)}s` : "Pulse";
  setText("pulse-label", label);
}
function showPanel(nextScreen, title, detail, action) {
  screen = nextScreen;
  cancelAnimationFrame(animationFrame);
  previous = null;
  keys.clear();
  for (const control of touchControls) {
    control.classList.remove("held");
    control.disabled = true;
  }
  setText("panel-title", title);
  setText("panel-text", detail);
  setText("action", action);
  $("panel").hidden = false;
  $("restart").hidden = nextScreen !== "paused";
  $("replay").hidden = nextScreen !== "won" || levelIndex === LEVELS.length - 1;
  $("pause").disabled = nextScreen !== "paused";
  $("level").disabled = false;
  setText("pause", nextScreen === "paused" ? "Resume" : "Pause");
  redrawStats();
  $("action").focus({ preventScroll: true });
}
function play(reset) {
  if (reset) {
    run = newRun(LEVELS[levelIndex]);
    setText("status", `Collect all ${run.lights.length} amber lights to open the gate.`);
  }
  previous = null;
  screen = "playing";
  $("panel").hidden = true;
  $("pause").disabled = false;
  $("level").disabled = true;
  for (const control of touchControls) control.disabled = false;
  setText("pause", "Pause");
  $("field").focus({ preventScroll: true });
  redrawStats();
  cancelAnimationFrame(animationFrame);
  animationFrame = requestAnimationFrame(frame);
}
function pause() {
  if (screen === "playing") showPanel("paused", "Run paused.", "The forest can wait.", "Resume run");
  else if (screen === "paused") play(false);
}
$("action").addEventListener("click", () => {
  if (screen === "won" && levelIndex < LEVELS.length - 1) {
    selectLevel(levelIndex + 1);
    return;
  }
  play(screen !== "paused");
});
$("pause").addEventListener("click", pause);
$("restart").addEventListener("click", () => play(true));
$("replay").addEventListener("click", () => play(true));
$("field").tabIndex = -1;
function usePulse() {
  if (screen === "playing" && pulse(run)) playTone("pulse");
}
$("pulse").addEventListener("click", usePulse);

window.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "Escape" && !event.repeat && (screen === "playing" || screen === "paused")) {
    event.preventDefault();
    pause();
    return;
  }
  if (screen !== "playing") return;
  const direction = bindings.get(event.key) || bindings.get(event.key.toLowerCase());
  if (direction) {
    event.preventDefault();
    keys.set(event.code || event.key, direction);
  } else if (event.code === "Space" && !event.target.closest?.("button")) {
    event.preventDefault();
    if (!event.repeat) usePulse();
  }
});
window.addEventListener("keyup", event => {
  keys.delete(event.code || event.key);
});
window.addEventListener("blur", () => { if (screen === "playing") pause(); });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "playing") pause();
});
for (const button of touchControls) {
  button.addEventListener("pointerdown", event => {
    if (screen !== "playing") return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    keys.set(`pointer-${event.pointerId}`, button.dataset.key);
    button.classList.add("held");
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(event, pointer => {
      keys.delete(`pointer-${pointer.pointerId}`);
      const stillHeld = Array.from(keys).some(([source, direction]) => source.startsWith("pointer-") && direction === button.dataset.key);
      if (!stillHeld) button.classList.remove("held");
    });
  }
}

function handleEvent(event) {
  playTone(event);
  if (event === "recharge") setText("status", "Firefly collected. Pulse ready!");
  if (event === "light") setText("status", `${run.collected} lights collected. The roots are moving faster.`);
  if (event === "locked") {
    const remaining = run.lights.length - run.collected;
    setText("status", `Gate locked. Find ${remaining} more ${remaining === 1 ? "light" : "lights"}.`);
  }
  if (event === "gate") setText("status", "The gate is open. Head to the glowing arch.");
  if (event === "hit") setText("status", `A root caught you. ${run.player.hearts} lives left.`);
  if (event === "thorn") setText("status", `Brambles scratched you. ${run.player.hearts} lives left.`);
  if (event === "lost") {
    const title = run.defeatSource === "thorn" ? "The brambles stopped you." : "The roots caught you.";
    showPanel("lost", title, `You gathered ${run.collected} of ${run.lights.length} lights.`, "Try again");
  }
  if (event === "won") {
    const best = records.get(run.level.id);
    const record = !best || run.time < best;
    if (record) records.set(run.level.id, run.time);
    const next = LEVELS[levelIndex + 1];
    if (next) highest = Math.max(highest, levelIndex + 1);
    try {
      localStorage.setItem(progressKey, JSON.stringify({ highest, records: Object.fromEntries(records) }));
    } catch {}
    updateLevelPicker();
    showPanel("won", next ? "You made it out." : "The forest is behind you.",
      `Escaped in ${formatTime(run.time, true)}.${record ? " New personal best." : ""}`,
      next ? `Continue to ${next.name}` : "Play again");

  }
}

function frame(now) {
  if (screen === "playing") {
    const held = Array.from(keys.values());
    const direction = {
      x: Number(held.includes("ArrowRight")) - Number(held.includes("ArrowLeft")),
      y: Number(held.includes("ArrowDown")) - Number(held.includes("ArrowUp"))
    };
    const dt = previous === null ? 0 : (now - previous) / 1000;
    previous = now;
    advance(run, direction, dt).forEach(handleEvent);
    redrawStats();
    paint(run);
    if (screen === "playing") animationFrame = requestAnimationFrame(frame);
  }
}
run = newRun(LEVELS[levelIndex]);
updateLevelPicker();
if (levelIndex > 0) {
  setText("panel-title", run.level.name);
  setText("panel-text", run.level.intro);
  setText("status", `Collect all ${run.lights.length} amber lights to open the gate.`);
}
redrawStats();
paint(run);
