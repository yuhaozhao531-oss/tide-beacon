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
function effect(start, end, time) {
  if (!enabled || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.frequency.setValueAtTime(start, now);
  o.frequency.exponentialRampToValueAtTime(end, now + time);
  g.gain.setValueAtTime(0.06, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + time);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(now + time);
}
function release(id) {
  let k = held.get(id);
  held.delete(id);
  if (k && ![...held.values()].includes(k)) el(k).classList.remove("active");
}
function clearInput() {
  for (const id of held.keys()) release(id);
  pending = false;
  acc = 0;
}
function down(k, id) {
  if (k === "sound") {
    audio ??= new AudioContext();
    audio.resume();
    enabled = !enabled;
    el(k).textContent = enabled ? "音效开" : "音效关";
    effect(450, 750, 0.12);
    return;
  }
  if (k === "reset" || k === "pause") {
    clearInput();
    if (k === "reset") {
      state = fresh();
      paused = false;
    } else if (!state.won) paused = !paused;
    el("pause").textContent = paused ? "继续" : "暂停";
    return;
  }
  if (paused || state.won) return;
  held.set(id, k);
  el(k).classList.add("active");
  if (k === "jump") pending = true;
}
window.addEventListener("keydown", (e) => {
  if (map[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    if (!e.repeat) down(map[e.code], e.code);
  }
});
window.addEventListener("keyup", (e) => release(e.code));
window.addEventListener("blur", clearInput);
for (const b of document.querySelectorAll("button")) {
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
      down(b.id, "access");
      setTimeout(() => release("access"), 150);
    }
  };
}
function frame(ms) {
  acc += Math.min(0.1, (ms - prev) / 1000);
  prev = ms;
  const keys = [...held.values()];
  while (acc >= step) {
    if (!paused && !state.won) {
      const { falls, n, on } = state;
      tick(
        state,
        Number(keys.includes("right")) - Number(keys.includes("left")),
        pending,
      );
      if (state.won) effect(380, 1650, 0.8);
      else if (state.falls !== falls) effect(210, 38, 0.35);
      else if (state.n !== n) effect(700, 1400, 0.42);
      else if (on >= 0 && state.v < 0) effect(200, 540, 0.17);
    }
    pending = false;
    acc -= step;
  }
  draw(state);
  if (paused) {
    box(0, 0, 960, 500, "#08172399");
    label("已暂停  ·  P 继续", 365, 250, 28, snow);
  }
  const note = state.won
    ? "抵达灯塔 · 通关"
    : state.n === 3
      ? "最后一跳，登上灯塔"
      : state.n
        ? "已点亮 " + state.n + " / 3　落水 " + state.falls + " 次"
        : "点亮三座信标，登上灯塔";
  if (el("msg").textContent !== note) el("msg").textContent = note;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
