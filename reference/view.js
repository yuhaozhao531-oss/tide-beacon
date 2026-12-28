const cv = document.querySelector("canvas"),
  c = cv.getContext("2d");
c.scale(2, 2);
const color = (f) => (c.fillStyle = f);
function box(x, y, w, h, f) {
  color(f);
  c.fillRect(x, y, w, h);
}
function dot(x, y, r, f) {
  color(f);
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function poly(v, f) {
  color(f);
  c.beginPath();
  for (let i = 0; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
  c.closePath();
  c.fill();
}
function grad(y, z, colors) {
  const g = c.createLinearGradient(0, y, 0, z);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function glow(x, y, r, f) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, f);
  g.addColorStop(1, "#ffb25b00");
  dot(x, y, r, g);
}
function label(str, x, y, size, f) {
  color(f);
  c.font = "bold " + size + 'px "Microsoft YaHei",sans-serif';
  c.fillText(str, x, y);
}
const ink = "#102739",
  gold = "#ffd77d",
  snow = "#fff3c9";
function draw(s) {
  const t = s.t,
    h = water(t),
    p = pads(t);
  box(
    0,
    0,
    960,
    500,
    grad(0, 410, ["#18385b", "#675f8e", "#f0907e", "#ffd291"]),
  );
  for (let i = 0; i < 64; i++)
    dot(
      (i * 151.9) % 960,
      (i * i * 31.4) % 190,
      1 + (i % 3) * 0.25,
      "#f8f2d077",
    );
  glow(606, 191, 165, "#ffb576aa");
  dot(606, 191, 58, "#ffdd9c");
  for (let i = 0; i < 19; i++) {
    let x = ((i * 173 + t * 4) % 1140) - 120,
      y = 86 + ((i * 83) % 160);
    box(x, y, 58 + (i % 4) * 18, 1 + (i % 3), "#ffdbc341");
  }
  // Wind-stretched cloud banks
  for (let i = 0; i < 9; i++) {
    let x = ((i * 271 + 4 * t) % 1240) - 180,
      y = 79 + ((i * 49) % 147);
    poly(
      [
        x,
        y,
        x + 35,
        y - 4,
        x + 58,
        y - 14,
        x + 82,
        y - 12,
        x + 101,
        y - 21,
        x + 125,
        y - 17,
        x + 141,
        y - 6,
        x + 214,
        y,
      ],
      "#ffe3bb35",
    );
  }
  for (let i = 0; i < 3; i++) {
    let x = 346 + i * 23,
      y = 130 + Math.sin(i * 3 + t) * 8;
    poly([x - 9, y - 4, x, y, x + 10, y - 5, x, y + 3], "#303752");
  }
  for (let k = 0; k < 2; k++) {
    const pts = [0, 425];
    for (let x = 0; x <= 990; x += 30)
      pts.push(
        x,
        306 +
          50 * k +
          18 * Math.sin(x * 0.04 + k) +
          25 * Math.sin(x * 0.017 + k * 10) -
          Math.abs(480 - x) * 0.12,
      );
    pts.push(990, 425);
    poly(pts, k ? "#344660" : "#625574");
  }
  box(0, 359, 960, 141, grad(359, 500, ["#677792", "#30536d", "#163951"]));
  for (let i = 0; i < 55; i++)
    box(
      604 + Math.sin(i * 152 + t) * i * 1.5,
      359 + i * 1.3,
      18,
      1,
      "#ffcb8d50",
    );
  // Distant fishing boats
  for (const [x, y] of [
    [79, 387],
    [554, 374],
    [829, 392],
  ]) {
    poly([x - 15, y, x + 15, y, x + 9, y + 5, x - 10, y + 5], "#253f56");
    poly([x, y - 3, x, y - 30, x - 13, y - 3], "#f7c39a");
    box(x + 1, y - 32, 1, 32, ink);
    poly([x + 3, y - 4, x + 3, y - 24, x + 12, y - 4], "#e59077");
  }
  const beam = s.n === 3;
  if (beam) poly([905, 81, 0, 12, 0, 194], "#ffea9b42");
  poly([881, 194, 894, 91, 919, 91, 933, 194], snow);
  poly([886, 158, 889, 131, 925, 131, 929, 158], "#c95948");
  poly([912, 95, 919, 95, 933, 193, 923, 193], "#54375446");
  for (let i = 0; i < 6; i++) box(886 + 8 * i, 82, 1, 10, ink);
  box(885, 82, 43, 1, ink);
  box(904, 111, 5, 10, ink);
  box(886, 91, 42, 6, ink);
  box(893, 68, 28, 23, ink);
  box(897, 72, 20, 16, beam ? gold : "#447484");
  poly([885, 68, 907, 50, 929, 68], "#ce5b46");
  box(906, 41, 2, 12, ink);
  box(900, 170, 13, 24, ink);
  if (beam) glow(907, 80, 74, "#ffde84");
  p.forEach(({ x, y, w }, i) => {
    let raft = i === 2 || i === 4;
    if (raft) {
      box(x, y, w, 13, "#6e4240");
      box(x + 7, y + 13, w - 14, 6, ink);
      for (let a = 5; a < w; a += 18) box(x + a, y, 3, 13, "#d58a55");
    } else {
      poly(
        [
          x,
          y,
          x + w,
          y,
          x + w - 8,
          y + 50,
          x + w + 5,
          490,
          x,
          490,
          x + 6,
          y + 36,
        ],
        ink,
      );
      for (let a = 0; a < 5; a++)
        box(
          x + 12 + a * 16,
          y + 11,
          7,
          17 + ((a * 37 + i * 22) % 70),
          "#203c51",
        );
      box(x, y + 5, w, 5, "#296462");
    }
    box(x, y, w, 5, raft ? "#ffc478" : "#75c2af");
    if (!raft) {
      for (let j = 0; j < 10; j++) {
        let u = x + 7 + ((j * 31 + i * 17) % (w - 14)),
          b = 2 + ((i + j * 7) % 9);
        poly(
          [u, y, u - 3, y - b, u + 2, y - 2, u + 6, y - b - 2, u + 4, y],
          "#73c8ad",
        );
      }
      for (let j = 0; j < 6; j++) {
        let u = x + 8 + j * 13,
          b = y + 12 + ((j * 47 + i * 9) % 66);
        poly([u, b, u + 10, b + 4, u + 3, b + 49], "#0a1a2c88");
      }
    } else {
      for (let j = -1; j <= 1; j += 2) {
        let u = x + w / 2;
        c.save();
        c.translate(u, y + 7);
        if (i === 4) c.rotate(Math.PI / 2);
        poly([j * 12, 0, j * 6, -4, j * 6, 4], snow);
        c.restore();
      }
    }
    if (lamps.includes(i)) {
      const lit = lamps.indexOf(i) < s.n,
        m = x + w / 2;
      box(m - 3, y - 46, 6, 46, ink);
      box(m - 10, y - 62, 20, 20, ink);
      box(m - 7, y - 59, 14, 14, lit ? gold : "#7395a1");
      poly([m - 13, y - 62, m, y - 73, m + 13, y - 62], ink);
      if (lit) {
        glow(m, y - 52, 47, "#ffd164");
        dot(m, y - 52, 5, snow);
      } else if (lamps[s.n] === i) {
        let b = y - 84 + Math.sin(t * 4) * 3;
        poly([m - 6, b - 6, m + 6, b - 6, m, b + 1], gold);
      }
    }
  });
  for (let j = 0; j < 8 * s.n; j++) {
    let z = (t * 0.75 + j * 0.371) % 1,
      a = p[lamps[j % s.n]];
    dot(
      a.x + a.w / 2 + Math.sin(j * 9 + z * 3) * 17,
      a.y - 55 - 40 * z,
      2 * (1 - z),
      gold,
    );
  }
  box(0, h, 960, 110, grad(h, 500, ["#31969d", "#185875", "#103452"]));
  for (let x = 0; x < 960; x += 4)
    box(x, h + Math.sin(x * 0.06 + t * 3) * 3 - 3, 4, 8, "#48a6aa");
  for (let i = 0; i < 64; i++) {
    let x = (i * 117 + Math.sin(t + i) * 13) % 960;
    box(x, h + 7 + ((i * 19) % 72), 9 + ((i * 7) % 28), 1.4, "#a5e1d477");
  }
  c.save();
  c.translate(s.x, s.y);
  c.scale(s.face, 1);
  let run = s.on < 0 ? 4 : (Math.sin(t * 18) * Math.abs(s.dx)) / 60;
  box(-8 - run, -9, 6, 9, ink);
  box(2 + run, -9, 6, 9, ink);
  poly([-6, -25, -26, -20 + Math.sin(t * 9) * 3, -17, -15, -5, -19], "#fb6a54");
  poly([-8, -25, 7, -25, 11, -6, -11, -6], gold);
  dot(0, -29, 11, gold);
  box(-2, -34, 13, 10, ink);
  box(6, -32, 2, 4, snow);
  box(-8, -23, 17, 4, "#f16a51");
  c.restore();
  box(22, 20, 147, 39, "#102739da");
  label("信标", 36, 46, 16, snow);
  for (let i = 0; i < 3; i++)
    dot(93 + i * 25, 40, 7, i < s.n ? gold : "#526a80");
  box(175, 21, 113, 36, "#102739da");
  label("落水  " + s.falls + " 次", 192, 45, 15, snow);
  if (s.on === 6 && !beam) {
    box(655, 106, 207, 38, ink);
    label("请先点亮全部信标", 680, 131, 17, gold);
  }
  if (s.won) {
    box(277, 162, 406, 129, "#0a1e2af5");
    label("灯塔已点亮", 390, 218, 36, gold);
    label("三座信标已连接 · 按 R 再玩一次", 356, 261, 16, snow);
  }
}
