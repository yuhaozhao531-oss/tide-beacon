"use strict";
let state = fresh(),
  pending = false,
  prev = 0,
  acc = 0,
  paused = false,
  audio,
  enabled = false;
const held = new Map(),
  el = (id) => document.getElementById(id);
const map = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  KeyW: "jump",
  ArrowUp: "jump",
  Space: "jump",
  KeyR: "reset",
  KeyP: "pause",
  KeyM: "sound",
};

// One short synthesized sound for each interaction. No files or network requests.
function effect(start, end, time) {
  if (!enabled || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.frequency.setValueAtTime(start, now);
  o.frequency.exponentialRampToValueAtTime(end, now + time);
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.06, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + time);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(now + time);
}
function release(id) {
  const k = held.get(id);
  held.delete(id);
  if (k && ![...held.values()].includes(k)) el(k).classList.remove("active");
}
function clearInput() {
  for (const id of held.keys()) release(id);
  pending = false;
  acc = 0;
}
function setPause(value) {
  clearInput();
  paused = value;
  const button = el("pause");
  button.setAttribute("aria-pressed", String(paused));
  button.setAttribute("aria-label", paused ? "继续" : "暂停");
  button.title = paused ? "继续 (P)" : "暂停 (P)";
}
function down(k, id) {
  if (k === "sound") {
    audio ??= new AudioContext();
    audio.resume();
    enabled = !enabled;
    el(k).setAttribute("aria-pressed", String(enabled));
    effect(450, 750, 0.12);
    return;
  }
  if (k === "reset") {
    setPause(false);
    state = fresh();
    presentation.reset();
    return;
  }
  if (k === "pause") {
    if (!state.won) setPause(!paused);
    return;
  }
  if (paused || state.won) return;
  held.set(id, k);
  el(k).classList.add("active");
  if (k === "jump") pending = true;
}
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (map[e.code]) {
    e.preventDefault();
    if (!e.repeat) down(map[e.code], e.code);
  }
});
window.addEventListener("keyup", (e) => release(e.code));
window.addEventListener("blur", clearInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && presentation.started && !state.won) setPause(true);
});
for (const b of document.querySelectorAll("button:not(#again)")) {
  b.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    down(b.id, e.pointerId);
  };
  b.onlostpointercapture =
    b.onpointercancel =
    b.onpointerup =
      (e) => release(e.pointerId);
  b.onclick = (e) => {
    if (e.detail === 0) {
      const token = Symbol();
      down(b.id, token);
      setTimeout(() => release(token), 150);
    }
  };
}
el("again").onclick = () => down(state.won ? "reset" : "pause");
function frame(ms) {
  acc += Math.min(0.1, (ms - prev) / 1000);
  prev = ms;
  const keys = [...held.values()];
  let dir = Number(keys.includes("right")) - Number(keys.includes("left"));
  while (acc >= step) {
    if (!paused && !state.won) {
      const before = { ...state };
      tick(state, dir, pending);
      presentation.step(before, state, dir, pending);
      if (state.won || state.falls !== before.falls) {
        // A held direction must not carry a freshly respawned player off the cliff.
        for (const id of held.keys()) release(id);
        dir = 0;
      }
      if (state.won) effect(380, 1650, 0.8);
      else if (state.falls !== before.falls) effect(210, 38, 0.35);
      else if (state.n !== before.n) effect(700, 1400, 0.42);
      else if (state.v < 0 && before.v >= 0) effect(200, 540, 0.17);
      else if (before.on < 0 && state.on >= 0) effect(156, 62, 0.09);
    }
    pending = false;
    acc -= step;
  }
  draw(state);
  presentation.render(state, paused);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
