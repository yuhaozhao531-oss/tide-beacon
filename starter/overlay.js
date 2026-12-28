"use strict";
// Cosmetic state lives outside the simulation. It cannot affect platform collisions or input.
const presentation = (() => {
  let starter = document.documentElement.hasAttribute("data-starter");
  const find = (id) => document.getElementById(id);
  const lights = document.querySelector(".lights"),
    shade = document.querySelector(".shade");
  const tip = document.querySelector(".tip");
  const text = (id, value) => {
    if (find(id).textContent !== value) find(id).textContent = value;
  };
  const pad = (n) => String(n).padStart(2, "0");
  const clock = (ticks) =>
    pad(Math.floor(ticks / 3600)) + ":" + pad(Math.floor(ticks / 60) % 60);
  const fx = [];
  let elapsed = 0,
    revived = -2,
    lastLit = -2,
    lastCount = -1,
    fromPad = 0,
    best = Infinity;
  function reset() {
    fromPad = 0;
    fx.length = 0;
    elapsed = 0;
    revived = lastLit = -2;
    lastCount = -1;
  }
  function burst(x, y, time, n, kind) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        speed = 42 + ((i * 37) % 114);
      const small = kind === "dust";
      fx.push({
        x,
        y,
        time,
        kind,
        dx: Math.sin(a) * speed * 0.64,
        dy: small ? -24 - i * 4 : -speed - Math.abs(36 * Math.cos(a)),
        life: small ? 0.24 : 0.49 + (i % 5) * 0.07,
        r: 1.2 + (i % 4) * 0.55,
      });
    }
  }
  function update(before, s, dir, jump) {
    if (starter && (s.x !== before.x || s.y !== before.y)) starter = false;
    if (starter) return;
    if (before.on >= 0) fromPad = before.on;
    if (dir || jump || elapsed) elapsed++;
    if (s.won) best = Math.min(best, elapsed);
    if (before.falls !== s.falls) {
      revived = s.t;
      burst(before.x, water(s.t), s.t, 18, "splash");
    } else if (before.n !== s.n) {
      lastLit = s.t;
      const lamp = pads(s.t)[lamps[s.n - 1]];
      burst(lamp.x + lamp.w / 2, lamp.y - 45, s.t, 16, "light");
    } else if (before.on < 0 && s.on >= 0) {
      burst(s.x, s.y - 1, s.t, 6, "dust");
    }
    while (fx.length && s.t - fx[0].time > 0.86) fx.shift();
  }
  function paint(s) {
    c.save();
    // A small footprint shows lateral alignment without predicting the jump.
    if (s.on < 0) {
      const deck = pads(s.t).find(
        (a) => s.x >= a.x && s.x <= a.x + a.w && s.y < a.y - 4,
      );
      if (deck) {
        c.beginPath();
        c.ellipse(s.x, deck.y + 1.6, 8, 2.1, 0, 0, Math.PI * 2);
        c.fillStyle = "#14203daa";
        c.fill();
      }
    }
    for (const f of fx) {
      const age = s.t - f.time;
      if (age >= f.life) continue;
      const x = f.x + f.dx * age,
        y = f.y + f.dy * age + (f.kind === "light" ? 132 : 240) * age * age;
      c.globalAlpha = 1 - age / f.life;
      if (f.kind === "light") {
        const r = f.r * 1.6;
        poly([x, y - r * 1.65, x + r, y, x, y + r * 1.65, x - r, y], "#fff3b4");
      } else dot(x, y, f.r, f.kind === "splash" ? "#9bf9ff" : "#ffebb9");
    }
    c.globalAlpha = 1;
    const age = s.t - revived;
    if (age < 0.65) {
      c.globalAlpha = 1 - age / 0.65;
      c.strokeStyle = "#c5faff";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(s.x, s.y - 16, 14 + age * 23, 20 + age * 26, 0, 0, Math.PI * 2);
      c.stroke();
    }
    if (
      (s.on === 2 || s.on === 4) &&
      s.on === s.n * 2 &&
      launchReady(s.t, s.on)
    ) {
      const a = pads(s.t)[s.on];
      if (s.x >= a.x + 12) {
        // Local cue stays in peripheral vision while timing the jump.
        c.globalAlpha = 1;
        c.fillStyle = "#87ffcf";
        c.shadowColor = "#43ffd8";
        c.shadowBlur = 9;
        c.fillRect(a.x, a.y, a.w, 2);
        c.translate(s.x + 22, s.y - 46 - 2 * Math.sin(s.t * 7));
        c.strokeStyle = "#102739";
        c.lineWidth = 5;
        c.lineJoin = "round";
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-4, 5);
        c.lineTo(5, -4);
        c.lineTo(-3, -4);
        c.moveTo(5, -4);
        c.lineTo(5, 4);
        c.stroke();
        c.lineWidth = 2.5;
        c.strokeStyle = "#89ffd9";
        c.stroke();
      }
    }
    c.restore();
  }
  function hint(s) {
    if (starter) return ["起始工程 · 请补全 rules.js", ""];
    if (s.won) return ["灯塔已点亮 · 通关", "go"];
    if (s.t - revived < 0.8)
      return [
        s.n ? "已回到第 " + s.n + " 座信标" : "已回到起点 · 松开方向键再出发",
        "fall",
      ];
    if (s.on === 6 && s.n !== 3)
      return ["还差 " + (3 - s.n) + " 盏灯，向左返回", "wait"];
    if (s.on === lamps[s.n]) return ["靠近灯杆，点亮信标", "wait"];
    if (s.on >= 0 && s.on > lamps[s.n]) return ["向左回到有标记的信标", "wait"];
    if ((s.on === 2 || s.on === 4) && s.on === s.n * 2) {
      const p = pads(s.t)[s.on];
      if (s.x < p.x + 12) return ["往右一点，站到浮台中央", "wait"];
      if (!launchReady(s.t, s.on))
        return [
          s.on === 2 ? "停在浮台上，等它靠右" : "停在浮台上，等潮水升高",
          "wait",
        ];
      return ["时机正好，向右跳！", "go"];
    }
    if (s.on < 0 && s.face > 0 && s.n < 3) {
      if (fromPad === 0 || fromPad === 2 || fromPad === 4)
        return ["快到灯杆时松开方向键", ""];
      if (fromPad === 1 || fromPad === 3)
        return ["对准浮台，落地前松开方向键", ""];
    }
    if (s.n < 3 && s.t - lastLit < 0.85)
      return ["信标 " + s.n + " / 3 已点亮 · 复活点更新", "go"];
    if (s.n === 3)
      return [s.on === 6 ? "走到灯塔门前" : "三灯齐亮，跳到灯塔门前", ""];
    if (s.n === 0)
      return [
        elapsed
          ? "崖边起跳，快到灯杆时松开方向键"
          : "依次点亮三座信标，登上灯塔",
        "",
      ];
    return [
      s.n === 1 ? "跳上横移浮台，松开方向键" : "跳上升降浮台，松开方向键",
      "",
    ];
  }
  function render(s, paused) {
    paint(s);
    if (lastCount !== s.n) {
      lastCount = s.n;
      [...lights.children].forEach((node, i) =>
        node.classList.toggle("lit", i < s.n),
      );
      lights.setAttribute("aria-label", "已点亮 " + s.n + " 座信标");
    }
    text("falls", String(s.falls));
    text("time", clock(elapsed));
    const [msg, mode] = hint(s);
    text("msg", msg);
    if (tip.dataset.mode !== mode) tip.dataset.mode = mode;
    const panel = s.won || paused;
    if (shade.hidden !== !panel) {
      shade.hidden = !panel;
      tip.hidden = panel;
    }
    if (!panel) return;
    const seconds = (n) => (n / 60).toFixed(2) + " 秒";
    const title =
      s.falls === 0
        ? elapsed <= 720
          ? "逐浪高手 · 零落水"
          : "平安抵达 · 零落水"
        : "落水 " + s.falls + " 次";
    text("headline", s.won ? "灯塔已点亮" : "已暂停");
    text(
      "summary",
      s.won
        ? title + "　" + seconds(elapsed) + "\n本次最快　" + seconds(best)
        : "依次点亮三盏灯，登上灯塔\n挑战目标　12 秒内零落水通关",
    );
    text("again", s.won ? "再来一次" : "继续游戏");
  }
  return {
    step: update,
    render,
    reset,
    get started() {
      return elapsed > 0;
    },
  };
})();
