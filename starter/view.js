// The game and the overlay use a 960 × 500 logical stage.
const cv = document.querySelector("canvas");
let c = cv.getContext("2d");
c.scale(2, 2);
const ink = "#102739",
  gold = "#ffd77d",
  snow = "#fff3c9";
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

const draw = (() => {
  const { PI, sin, cos, abs, min, max } = Math;
  const sun = 345,
    horizon = 320;
  let background, rocks;
  function ribbon(x, y, w, h, f) {
    poly([x, y, x + w * 0.72, y - h, x + w, y, x + w * 0.26, y + h], f);
  }
  function sparkle(x, y, r, f) {
    poly(
      [
        x,
        y - r,
        x + 0.2 * r,
        y - 0.2 * r,
        x + r * 0.7,
        y,
        x + 0.2 * r,
        y + 0.2 * r,
        x,
        y + r,
        x - 0.2 * r,
        y + 0.2 * r,
        x - 0.7 * r,
        y,
        x - 0.2 * r,
        y - 0.2 * r,
      ],
      f,
    );
  }
  function line(x, y, u, v, w, f) {
    c.beginPath();
    c.strokeStyle = f;
    c.lineWidth = w;
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function egg(x, y, w, h, f) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * PI);
    color(f);
    c.fill();
  }
  // Bake complex still layers once; all detail is seeded and local.
  function bake(paint) {
    let seed = 46;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const image = document.createElement("canvas");
    image.width = cv.width;
    image.height = cv.height;
    const screen = c;
    c = image.getContext("2d");
    c.scale(2, 2);
    paint(rand);
    c = screen;
    return image;
  }
  function coast(rnd, start, end, baseline, peaks, f, town) {
    const pts = [start, baseline];
    const roof = [];
    const dx = (end - start) / (peaks.length - 1);
    for (let i = 0; i < peaks.length - 1; i++) {
      for (let j = 0; j < 10; j++) {
        const x = start + dx * (i + j / 10);
        const y =
          baseline -
          peaks[i] * (1 - j / 10) -
          (peaks[i + 1] * j) / 10 -
          rnd() * 5;
        pts.push(x, y);
        if (town && y < baseline - 6) {
          if (rnd() < 0.42) {
            const h = 5 + rnd() * 21;
            poly([x - h * 0.2, y + 4, x, y - h, x + h * 0.16, y + 4], f);
          }
          if (rnd() < 0.35) roof.push([x, y]);
        }
      }
    }
    pts.push(end, baseline - peaks.at(-1), end, baseline);
    poly(pts, f);
    for (const [x, y] of roof) {
      box(x, y - 4, 9, 8, f);
      poly([x - 2, y - 3, x + 3, y - 8, x + 11, y - 3], f);
      for (let i = 0; i < 2; i++)
        if (rnd() < 0.8) box(x + 1 + i * 4, y - 1, 1.8, 2.5, "#ffbc8a");
    }
  }
  function sky(rnd) {
    box(
      0,
      0,
      960,
      horizon + 5,
      grad(0, horizon, ["#183d69", "#6666a1", "#df8397", "#ffb071", "#ffdd98"]),
    );
    glow(sun, 236, 300, "#ffbc52b3");
    for (let i = 0; i < 155; i++) {
      const x = rnd() * 960,
        y = rnd() * rnd() * 172;
      dot(x, y, 0.35 + rnd() * 0.65, "#fff1c080");
    }
    // Irregular high banks with peach underlighting.
    for (const [u, y, w, h] of [
      [-60, 135, 255, 49],
      [126, 105, 145, 14],
      [494, 94, 276, 33],
      [675, 113, 330, 59],
      [386, 187, 160, 19],
      [-50, 193, 310, 27],
      [706, 208, 258, 26],
      [132, 250, 330, 14],
    ]) {
      for (let j = 0; j < 80; j++) {
        let l = rnd(),
          x = u + l * w;
        let v =
          y -
          h *
            (0.5 - 0.5 * cos(l * 2 * PI)) *
            (0.55 + 0.32 * sin(l * 18) + 0.19 * rnd());
        let r = (0.015 + rnd() * 0.077) * w;
        egg(x, v, r, abs(v - y) * 0.31 + 1.5, "#80659721");
        ribbon(
          x - r * 1.6,
          v + abs(v - y) * 0.33 + 1,
          r * 2.7,
          1.3,
          "#ffd1a041",
        );
      }
      for (let j = 0; j < 14; j++)
        ribbon(
          u + rnd() * w * 0.92,
          y + rnd() * 4,
          w * (0.04 + 0.18 * rnd()),
          1.1,
          "#ffbc903b",
        );
    }
    glow(sun, 216, 124, "#ffe8a678");
    dot(sun, 216, 58, grad(152, 274, ["#fffbd3", "#ffdb83"]));
    for (let i = 0; i < 9; i++)
      ribbon(
        sun - 115 + rnd() * 124,
        219 + rnd() * 53,
        100 + rnd() * 56,
        1 + rnd() * 1.4,
        "#ffa9718a",
      );
    coast(
      rnd,
      0,
      960,
      320,
      [137, 110, 78, 91, 67, 44, 38, 60, 96, 101, 87, 65, 75, 116, 158, 131],
      "#a06981",
      false,
    );
    coast(
      rnd,
      0,
      960,
      320,
      [90, 80, 104, 58, 44, 22, 7, 33, 55, 60, 90, 88, 72, 115, 127],
      "#785d80",
      false,
    );
    coast(
      rnd,
      0,
      307,
      320,
      [47, 76, 45, 34, 39, 27, 23, 8, 0],
      "#464f73",
      true,
    );
    coast(
      rnd,
      394,
      960,
      320,
      [0, 19, 33, 37, 62, 43, 32, 46, 72, 82, 90],
      "#434e72",
      true,
    );
    box(
      0,
      horizon,
      960,
      178,
      grad(horizon, 461, ["#ee9b82", "#796c94", "#355e82", "#215776"]),
    );
    for (let i = 0; i < 380; i++) {
      const x = rnd() * 966,
        y = horizon + rnd() * 126;
      ribbon(
        x,
        y,
        6 + rnd() * 58,
        0.4 + rnd() * 0.77,
        i % 3 ? "#ffcda03e" : "#364b7a5e",
      );
    }
  }
  function air(t) {
    for (let i = 0; i < 17; i++) {
      const x = (71 + i * 171) % 960,
        y = 12 + ((11 + i * 79) % 122);
      sparkle(x, y, 1.4 + 1.7 * (1 + sin(i + t * 1.5)), "#ffeeccbc");
    }
    for (let i = 0; i < 17; i++) {
      const x = ((i * 173 + t * (2 + (i % 3))) % 1180) - 186;
      ribbon(
        x,
        84 + ((i * 83) % 187),
        82 + (i % 5) * 19,
        0.8 + (i % 3) * 0.27,
        "#ffdab657",
      );
    }
    for (let i = 0; i < 5; i++) {
      const x = ((t * 12 + i * 29 + 331) % 1050) - 45;
      const y = 138 + (i % 3) * 11 + sin(i * 5 + t * 0.88) * 8;
      const h = 4 + sin(t * 4 + i) * 3;
      c.save();
      c.translate(x, y);
      c.scale(1 - i * 0.087, 1 - i * 0.087);
      c.beginPath();
      c.moveTo(-11, -h);
      c.quadraticCurveTo(-4, -h, 0, -1);
      c.quadraticCurveTo(6, -h, 12, -h);
      c.quadraticCurveTo(3, -h + 3, 0, 2);
      c.quadraticCurveTo(-4, -h + 2, -11, -h);
      color("#363251");
      c.fill();
      c.restore();
    }
    for (let i = 0; i < 84; i++) {
      const y = horizon + 1 + i * 1.42;
      const x = sun + sin(i * 342.19 + t * 0.55) * (19 + i * 0.64);
      ribbon(x - 15, y, 22 + sin(i * 21.2 + t * 1.94) * 18, 0.94, "#ffe7a7c9");
    }
    for (const [u, v, k] of [
      [135, 353, 0.82],
      [409, 366, 0.9],
      [823, 324, 0.71],
    ]) {
      c.save();
      c.translate(u + sin(t * 0.07 + u) * 9, v + sin(t * 1.7 + v));
      c.scale(k, k);
      ribbon(-26, 6, 53, 1, "#ffdcad");
      poly([-18, 0, 17, 0, 9, 5, -11, 5], "#3b405f");
      line(0, -39, 0, 1, 1.2, "#3b405f");
      poly([-2, -3, -2, -34, -14, -5], "#ffd098");
      poly([2, -3, 2, -30, 13, -4], "#ff9967");
      poly([1, -35, 10, -38, 1, -39], "#bc4b3a");
      c.restore();
    }
  }

  function crag(a, rnd) {
    const { x, y, w } = a;
    c.save();
    c.translate(x, y);
    const depth = 490 - y;
    poly(
      [
        0,
        0,
        w,
        0,
        w - 1,
        18,
        w - 8,
        37,
        w - 4,
        62,
        w - 12,
        119,
        w + 6,
        depth,
        -9,
        depth,
        8,
        90,
        2,
        43,
        5,
        25,
      ],
      ink,
    );
    c.save();
    c.clip();
    // Narrow basalt columns face the sunset.
    for (let i = 0; i < 8; i++) {
      const k = w / 8,
        iX = k * i;
      const lean = rnd() * 14 - 6,
        H = 20 + rnd() * (depth - 34);
      const pale = (x < sun ? i : 7 - i) > 4;
      poly(
        [
          iX,
          9,
          iX + k,
          10,
          iX + k - 1 + lean,
          H * 0.76,
          iX + k * 0.52 + lean,
          H,
          iX + lean,
          H * 0.92,
        ],
        pale ? "#284d5e" : "#17374d",
      );
      poly(
        [
          iX,
          13,
          iX + k * 0.68,
          21,
          iX + k * 0.4 + lean,
          H,
          iX + lean,
          H * 0.94,
        ],
        pale ? "#1e4055" : "#132c43",
      );
      poly(
        [
          iX,
          10,
          iX + k * 0.7,
          9,
          iX + k,
          16 + rnd() * 12,
          iX + k * 0.4,
          24 + rnd() * 12,
        ],
        pale ? "#38656a" : "#275165",
      );
      poly(
        [iX + k * 0.8, 18, iX + k * 0.96, 15, iX + k * 0.8 + lean, H * 0.79],
        "#f4ab673b",
      );
    }
    c.restore();
    for (let j = 0; j < 28; j++) {
      const u = rnd() * (w - 6) + 3,
        v = 6 + rnd() * 8;
      egg(u, v, 3 + rnd() * 4, rnd() * 5 + 3, "#144c55");
    }
    for (let i = 0; i < 5; i++) {
      const u = 4 + rnd() * (w - 10);
      for (let j = 0, n = 3 + rnd() * 6; j < n; j++) {
        const v = 7 + j * 4;
        const d = j % 2 ? -1 : 1;
        poly(
          [u, v, u + 5 * d, v - 1, u + d, v + 6, u, v + 7],
          j % 3 ? "#277560" : "#266265",
        );
      }
    }
    box(0, 0, w, 10, "#428c75");
    for (let j = 0; j < 30; j++) {
      let u = rnd() * (w - 7) + 4;
      egg(u, 7, 4.5, 1 + rnd() * 4, j % 2 ? "#51a983" : "#377f70");
    }
    box(0, 0, w, 5, "#9fdb9e");
    box(0, 0, w, 1.7, "#ffe7a4");
    for (let i = 0; i < 19; i++) {
      let u = 3 + rnd() * (w - 8);
      const h = 2 + rnd() * 8;
      poly(
        [u, 0, u - 3, -h * 0.8, u, -h * 0.46, u + 2, -h, u + 2, 0],
        i % 2 ? "#7bc58e" : "#488a70",
      );
      if (i % 4 === 0) {
        dot(u + 1, -h, 1.9, i % 8 ? "#ff8168" : "#ffe786");
        dot(u + 1, -h, 1, "#fff2be");
      }
    }
    c.restore();
  }

  function tower(a, t, unlocked, on) {
    c.save();
    c.translate(a.x + a.w * 0.5, a.y);
    if (on) {
      const l = sin(t * 1.3) * 72;
      const g = c.createLinearGradient(-900, 0, 0, 0);
      g.addColorStop(0, "#ffe18900");
      g.addColorStop(1, "#fff0a6ad");
      poly([-6, -119, -918, l - 203, -918, l - 17, -6, -108], g);
    }
    poly(
      [-26, 0, -12, -100, 12, -100, 26, 0],
      grad(-100, 0, ["#ffdfb4", "#fff1cf", "#e7bda0"]),
    );
    poly([-20, -42, -16, -73, 16, -73, 20, -42], "#db5142");
    poly([-8, -100, -12, -100, -26, -1, -19, -1], "#fff4b980");
    poly([5, -100, 12, -100, 26, 0, 10, 0], "#512b4a59");
    poly([-12, -100, 12, -100, 14, -90, -13, -93], "#602d4357");
    box(-27, -4, 54, 4, "#34435a");
    box(-7, -20, 14, 20, ink);
    dot(0, -20, 7, ink);
    box(-4, -20, 8, 20, unlocked ? "#ffe29f" : "#4a536a");
    dot(0, -20, 4, unlocked ? "#ffe29f" : "#4a536a");
    if (unlocked && !on) {
      glow(0, -15, 34, "#ffdf7d99");
      const u = -37 + sin(t * 5) * 3;
      poly([u - 7, -21, u + 6, -14, u - 7, -7], ink);
      poly([u - 5, -18, u + 2, -14, u - 5, -10], gold);
    }
    for (const v of [-85, -62, -37]) {
      dot(-3, v, 3.9, "#ecae69");
      dot(-3, v, 3, ink);
      dot(-3, v, 1.7, on ? snow : "#688da1");
    }
    box(-22, -103, 44, 5, ink);
    box(-14, -126, 28, 23, ink);
    box(-11, -123, 22, 17, on ? snow : "#427c90");
    poly([-11, -122, 1, -122, -5, -107, -11, -107], "#abd6df88");
    if (!on) for (const u of [-6, 5]) box(u, -123, 1.5, 17, ink);
    for (let i = 0; i < 8; i++) box(-21 + 6 * i, -112, 1, 10, ink);
    box(-22, -113, 44, 1, ink);
    box(-1, -154, 2, 25, ink);
    poly([-1, -154, -16, -148 + sin(t * 4) * 2, -1, -145], "#fc624b");
    poly([-19, -126, 0, -143, 19, -126], "#df5746");
    poly([0, -143, 19, -126, 9, -126], "#923b46");
    box(-20, -128, 40, 3, ink);
    if (on) {
      glow(0, -114, 66, "#ffd46ae0");
      dot(0, -114, 7, snow);
      sparkle(0, -114, 20, "#fffcdb");
    }
    c.restore();
  }

  function lantern(a, t, on, next) {
    c.save();
    c.translate(a.x + a.w * 0.5, a.y);
    box(-4, -44, 8, 44, ink);
    box(-3, -42, 1.7, 40, "#63858b");
    box(-6, -10, 12, 8, ink);
    box(-8, -4, 16, 4, ink);
    box(-5, -37, 10, 2, "#d8a15b");
    poly([-13, -62, -10, -41, 10, -41, 13, -62], ink);
    dot(0, -74, 2.5, ink);
    poly([-15, -61, -13, -65, -4, -70, 0, -74, 4, -70, 13, -65, 15, -61], ink);
    poly([-11, -65, -4, -69, 0, -72, -2, -65], "#42748a");
    box(-11, -62, 22, 1.5, "#cb9b63");
    box(-10, -44, 20, 2, "#cb9b63");
    poly([-9, -59, -7, -46, 7, -46, 9, -59], on ? "#ffa133" : "#36566c");
    if (on) {
      glow(0, -53, 49 + sin(4 * t) * 4, "#ffbf40");
      dot(0, -53, 6, "#fffec1");
      sparkle(0, -53, 11, "#fffbef");
      ribbon(-24, -53, 48, 1.1, "#fff4a9db");
    } else {
      poly([0, -58, 4, -53, 0, -48, -4, -53], next ? gold : "#88b7bc");
      if (next) {
        const v = -92 + sin(t * 4) * 3;
        poly(
          [-9, v - 7, 0, v - 3, 9, v - 7, 9, v - 2, 0, v + 6, -9, v - 2],
          ink,
        );
        poly(
          [-7, v - 5, 0, v - 2, 7, v - 5, 7, v - 3, 0, v + 3, -7, v - 3],
          "#ffda71",
        );
      }
    }
    c.restore();
  }

  function raft(a, i, t) {
    const { x, y, w } = a;
    c.save();
    c.translate(x, y);
    poly([3, 6, w - 3, 6, w - 8, 20, w - 13, 23, 13, 23, 8, 20], ink);
    box(0, 0, w, 14, "#763d35");
    box(0, 0, w, 9, "#c37144");
    box(0, 0, w, 4, "#ffc364");
    box(0, 0, w, 1.8, "#ffedab");
    for (const u of [6, w - 13]) {
      box(u, 0, 7, 16, "#65343a");
      for (let j = 0; j < 3; j++)
        line(u + 1 + j * 2, 1, u + j * 2, 13, 1.3, "#f6bb68");
      dot(u + 3, 18, 2, "#70b4ab");
    }
    const b = pads(t + 0.05)[i];
    const dir = i === 2 ? Math.sign(b.x - x) : Math.sign(b.y - y);
    c.translate(w * 0.5, 12);
    dot(0, 0, 10.5, "#ffcb7a");
    dot(0, 0, 9, ink);
    if (i === 4) c.rotate(PI / 2);
    c.scale(dir || 1, 1);
    poly([-5, -2, 0, -2, 0, -5, 6, 0, 0, 5, 0, 2, -5, 2], snow);
    c.restore();
  }

  function sea(h, t) {
    c.save();
    c.translate(0, h);
    box(
      0,
      0,
      960,
      110,
      grad(0, 104, ["#358f97", "#196584", "#0d3d64", "#0b2849"]),
    );
    function surf(x) {
      return 1.35 * sin(x * 0.086 + t * 3) + 1.5 * sin(x * 0.035 - t * 1.76);
    }
    const edge = [0, 8];
    for (let x = 0; x <= 960; x += 4) edge.push(x, surf(x) - 2);
    edge.push(960, 8);
    poly(edge, "#9fe3d8");
    c.translate(0, 2);
    poly(edge, "#4ab3af");
    for (let i = 0; i < 86; i++) {
      const x = (i * 117 + sin(t + i) * 13) % 960;
      ribbon(
        x,
        6 + ((i * 19) % 94),
        6 + ((i * 7) % 33),
        0.9,
        i % 3 ? "#a5e1d47d" : "#69bfc99a",
      );
    }
    for (let i = 0; i < 18; i++) {
      ribbon(
        (i * 83) % 975,
        surf((i * 83) % 975) - 2,
        13 + (i % 6) * 3,
        1.2,
        "#e2f5d9cc",
      );
      ribbon(
        sun - 10 + sin(i * 31.17 + t) * 51,
        5 + i * 2.55,
        13 + sin(i * 12 + t) * 11,
        1,
        "#ffdc8b95",
      );
    }
    c.restore();
  }

  function keeper(s) {
    const t = s.t,
      air = s.on < 0,
      speed = abs(s.dx) / 232;
    const stride = air ? 0.65 : sin(t * 19) * speed;
    const lean = air ? 1 : 1.6 * speed;
    const sway = air ? 0 : sin(t * 3.5) * 0.6 - abs(stride) * 1.9;
    c.save();
    c.translate(s.x, s.y);
    c.scale(s.face, 1);
    if (!air) egg(0, 0.5, 13, 2.4, "#10273969");
    c.lineCap = "round";
    for (const k of [-1, 1]) {
      const u = k * (4 + stride * 4),
        v = air ? (k === -1 ? -6 : -2) : min(0, k * 3 * stride);
      line(k * 3, -9 + sway, u, -3 + v, 5.7, ink);
      line(u - 1, v - 2, u + 3, v - 2, 4, ink);
    }
    c.translate(lean, sway);
    const wind = sin(t * 11) * 2.2 + (air ? s.v * 0.014 : 0);
    poly(
      [
        -7,
        -25,
        -17,
        -24,
        -28,
        -25 + wind,
        -24,
        -21 + wind,
        -27,
        -18 + wind,
        -16,
        -19,
        -6,
        -20,
      ],
      "#e73c36",
    );
    poly([-6, -24, -17, -22, -26, -24 + wind, -17, -24], "#ffaa63");
    // Far arm, raincoat, near sleeve and mitten.
    line(5, -19, 10, -13 - stride * 6, 5, ink);
    poly([-8, -23, 7, -23, 12, -6, -12, -6], ink);
    poly([-7, -23, 6, -23, 10, -8, -10, -8], "#ffc535");
    poly([4, -22, 6, -21, 10, -8, 7, -8], "#fff298");
    line(-6, -18, -6 - stride * 6, -12 + stride * 2, 6, "#be7427");
    dot(-6 - stride * 6, -10 + stride * 2, 3, ink);
    box(-9, -24, 18, 5, "#eb4639");
    dot(0, -31, 12.2, ink);
    dot(0, -31, 11.1, "#ffba22");
    dot(-2, -33, 8.3, "#ffdc4b");
    egg(3, -30, 9.8, 7.9, ink);
    if (t % 4.7 > 0.15 || air) {
      egg(3, -31, 1.3, 2.3, snow);
      egg(9, -31, 1.2, 2.3, snow);
    } else {
      box(2, -31, 3, 1, snow);
      box(8, -31, 2, 1, snow);
    }
    poly([-9, -36, -4, -39, 9, -39, 15, -36, 14, -35, -8, -35], "#ffe269");
    line(-4, -39, 3, -40, 1.4, "#fff5bf");
    c.restore();
  }
  return function draw(s) {
    const t = s.t,
      p = pads(t);
    background ??= bake(sky);
    rocks ??= bake((rnd) =>
      p.forEach((a, i) => {
        if (i !== 2 && i !== 4) crag(a, rnd);
      }),
    );
    c.drawImage(background, 0, 0, 960, 500);
    air(t);
    tower(p[6], t, s.n === 3, s.won);
    c.drawImage(rocks, 0, 0, 960, 500);
    lamps.forEach((i, j) => lantern(p[i], t, j < s.n, j === s.n));
    raft(p[2], 2, t);
    raft(p[4], 4, t);
    sea(water(t), t);
    keeper(s);
  };
})();
