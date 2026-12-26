/* ===========================================================
   Craepets — THE SCENERY.
   -----------------------------------------------------------
   The room your Craepet lives in used to be a two-colour
   gradient with four emoji floating on it, which is why "Mars
   Castle" looked exactly like "Straw Nest" with different
   crayons. This file paints it properly instead.

   Three layers, and each one is drawn the way that layer wants
   to be drawn:

     1. THE WALL AND FLOOR are CSS. They have to meet at exactly
        55% of the scene's height — that is where the Craepet's
        feet are — and only a CSS gradient can promise that at
        every screen shape. Each wall and floor also gets a
        TEXTURE here (bricks, boards, ice facets, star dust), so
        "Grey Stone" reads as stone rather than as grey.

     2. THE VIEW is a real painting, in SVG, seen through a real
        window. The window is a fixed-shape box, so circles stay
        circular however wide the phone is, and the shape of it
        depends on the house: a porthole in space, a gothic arch
        in the palace, a plain sash in the cottage.

     3. THE OUTDOOR PLACES (the Farm, the Well, the Pool, the
        Market, the Arena) get the same treatment as a panorama
        across the top of the scene.

   Everything is inline SVG built from a handful of shared
   pieces, so a new view is a dozen lines, not a new asset — and
   nothing has to be downloaded, which matters on a school wifi.
   =========================================================== */
window.CPArt = (function () {
  "use strict";

  /* =========================================================
     THE PAINT BOX — tiny helpers every scene is built from.
     ========================================================= */
  function el(name, attrs, kids) {
    var out = "<" + name;
    for (var k in attrs) {
      if (attrs[k] === null || attrs[k] === undefined) continue;
      out += " " + k + '="' + attrs[k] + '"';
    }
    return kids === undefined ? out + "/>" : out + ">" + kids + "</" + name + ">";
  }
  function rect(x, y, w, h, fill, extra) {
    var a = { x: x, y: y, width: w, height: h, fill: fill };
    for (var k in extra || {}) a[k] = extra[k];
    return el("rect", a);
  }
  function disc(cx, cy, r, fill, op) {
    return el("circle", { cx: cx, cy: cy, r: r, fill: fill, opacity: op });
  }
  function path(d, fill, op) { return el("path", { d: d, fill: fill, opacity: op }); }
  function line(x1, y1, x2, y2, stroke, w, op) {
    return el("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: stroke, "stroke-width": w || 1,
                        "stroke-linecap": "round", opacity: op });
  }
  function poly(points, fill, op) { return el("polygon", { points: points, fill: fill, opacity: op }); }

  /* A vertical gradient, named so two of them never collide. */
  var gradN = 0;
  function vgrad(stops) {
    var id = "cpg" + (++gradN);
    var body = stops.map(function (s) {
      return el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] });
    }).join("");
    return { id: id,
      def: el("linearGradient", { id: id, x1: "0", y1: "0", x2: "0", y2: "1" }, body) };
  }
  function defs(inner) { return el("defs", {}, inner); }

  /* A rolling horizon. `pts` is a list of [x, y] tops; the shape is
     closed down to the bottom of the box, so it reads as land. */
  function ridge(pts, y0, fill, op) {
    var d = "M-5," + y0;
    pts.forEach(function (p, i) {
      var prev = i ? pts[i - 1] : [-5, y0];
      var cx = (prev[0] + p[0]) / 2;
      d += " Q" + cx + "," + p[1] + " " + p[0] + "," + p[1];
    });
    // close past the right edge of whichever box this is (120 for a view,
    // 240 for a panorama), or the land stops short and leaves a gap
    var end = Math.max(125, pts[pts.length - 1][0] + 5);
    d += " L" + end + "," + y0 + " L" + end + ",120 L-5,120 Z";
    return path(d, fill, op);
  }
  /* A soft circle of light, for lanterns, torches and spotlights. */
  function glow(cx, cy, r, colour, op) {
    var id = "cpr" + (++gradN);
    return defs(el("radialGradient", { id: id },
        el("stop", { offset: 0, "stop-color": colour, "stop-opacity": op === undefined ? 0.55 : op }) +
        el("stop", { offset: 1, "stop-color": colour, "stop-opacity": 0 }))) +
      disc(cx, cy, r, "url(#" + id + ")");
  }
  /* A scatter of stars that is the same every time you look at it —
     twinkling randomness on every redraw is a headache, not a sky. */
  function starfield(n, w, h, fill, seed) {
    var out = "", s = seed || 7;
    for (var i = 0; i < n; i++) {
      s = (s * 1103515245 + 12345) % 2147483648;
      var x = (s / 2147483648) * w;
      s = (s * 1103515245 + 12345) % 2147483648;
      var y = (s / 2147483648) * h;
      s = (s * 1103515245 + 12345) % 2147483648;
      var r = 0.25 + (s / 2147483648) * 0.55;
      out += disc(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(r * 100) / 100,
                  fill || "#fff", 0.5 + r * 0.6);
    }
    return out;
  }
  /* One four-pointed sparkle, for the big obvious stars. */
  function twinkle(x, y, r, fill) {
    return path("M" + x + "," + (y - r) + " Q" + x + "," + y + " " + (x + r) + "," + y +
                " Q" + x + "," + y + " " + x + "," + (y + r) +
                " Q" + x + "," + y + " " + (x - r) + "," + y +
                " Q" + x + "," + y + " " + x + "," + (y - r) + " Z", fill || "#fff", 0.95);
  }
  function cloud(x, y, s, fill, op) {
    return el("g", { opacity: op === undefined ? 0.9 : op, fill: fill || "#fff" },
      disc(x, y, 4 * s) + disc(x + 4.5 * s, y - 1.6 * s, 5.2 * s) +
      disc(x + 9.5 * s, y, 3.6 * s) + rect(x - 0.5, y, 10.5 * s, 4.2 * s, fill || "#fff", { rx: 2 * s }));
  }
  function bird(x, y, s, stroke) {
    return el("path", { d: "M" + x + "," + y + " q" + s + ",-" + s + " " + 2 * s + ",0 q" + s + ",-" + s + " " + 2 * s + ",0",
      fill: "none", stroke: stroke || "#3c4a63", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.75 });
  }
  function season() {
    return window.CPCal ? window.CPCal.season().id : "summer";
  }
  function tree(x, y, s, leaf, trunk) {
    // A deliberately autumnal view in the shop keeps its own reds and golds.
    var time = trunk ? "autumn" : season();
    if (time === "winter") {
      return at(x, y, s,
        path("M-.7 0L-.3-3L-3-5L-3.6-7L-2.6-5.6L-.4-4.1L-.7-7.5L0-6L.9-8L.4-4.1L2-5L2.4-7L2.6-5.5L4-6.4L3-5L.5-3L.65 0Z", "#684353") +
        path("M-3.5-6L-.5-4L-1-5L-3.6-6.5M.5-4.2L3-6L2.4-5", "#fffefa") + oval(0, 0, 1.5, .39, "#fff"));
    }
    if(time === "spring") leaf = "#fc97bb";
    if(time === "autumn" && !trunk) leaf = x%3 ? "#ea6a36" : "#ffae36";
    return el("g", {},
      rect(x - 0.7 * s, y - 3 * s, 1.4 * s, 3.2 * s, trunk || "#7a5230", { rx: 0.4 }) +
      disc(x, y - 4.6 * s, 2.4 * s, leaf || "#4f9b52") +
      disc(x - 1.9 * s, y - 3.6 * s, 1.8 * s, leaf || "#4f9b52") +
      disc(x + 1.9 * s, y - 3.6 * s, 1.8 * s, leaf || "#4f9b52"));
  }
  function pine(x, y, s, leaf, night) {
    if(season() === "winter") {
      return at(x, y, s, path("M-.38 0V-1.6H.38V0Z", "#63566b") +
        path("M0-10L1.8-6H1L2.35-3.7H1.5L3-1.1Q0-.4-3-1.1L-1.5-3.7H-2.35L-1-6H-1.8Z", leaf || "#20605c") +
        path("M0-10.4L1.7-6.3L0-7L-1.7-6.3ZM0-6.6L2.2-4L0-4.9L-2.2-4ZM0-4.2L2.7-1.7L.35-2.6L0-2L-.8-2.6L-2.7-1.7Z",
          night ? "#7982cb" : "#f6fbfe"));
    }
    return el("g", {},
      rect(x - 0.5, y - 1.6 * s, 1, 1.8 * s, "#6b4a2c") +
      poly(x + "," + (y - 8 * s) + " " + (x + 2.6 * s) + "," + (y - 1.4 * s) + " " + (x - 2.6 * s) + "," + (y - 1.4 * s), leaf || "#2f7048") +
      poly(x + "," + (y - 10 * s) + " " + (x + 2 * s) + "," + (y - 4.6 * s) + " " + (x - 2 * s) + "," + (y - 4.6 * s), leaf || "#2f7048"));
  }
  /* A little building: body, roof, one lit window. */
  function hut(x, y, w, h, wall, roof, lit) {
    return el("g", {},
      rect(x - w / 2, y - h, w, h, wall) +
      poly((x - w / 2 - 1) + "," + (y - h) + " " + x + "," + (y - h - w * 0.55) + " " + (x + w / 2 + 1) + "," + (y - h), roof) +
      rect(x - w * 0.16, y - h * 0.62, w * 0.32, h * 0.34, lit || "#ffe6a3", { rx: 0.4 }));
  }
  /* A tower with battlements — the piece every castle in here is made of. */
  function tower(x, y, w, h, wall, dark, flag) {
    var merlons = "";
    for (var i = 0; i < 4; i++) merlons += rect(x - w / 2 + i * (w / 4), y - h - w * 0.22, w / 7, w * 0.24, wall);
    return el("g", {},
      rect(x - w / 2, y - h, w, h, wall) +
      rect(x - w / 2, y - h, w * 0.32, h, dark, { opacity: 0.18 }) +
      merlons +
      rect(x - w * 0.14, y - h * 0.55, w * 0.28, h * 0.3, dark, { rx: w * 0.14 }) +
      (flag ? line(x, y - h - w * 0.2, x, y - h - w * 0.95, dark, 0.5) +
              poly(x + "," + (y - h - w * 0.95) + " " + (x + w * 0.45) + "," + (y - h - w * 0.78) + " " +
                   x + "," + (y - h - w * 0.6), flag) : ""));
  }

  /* =========================================================
     THE VIEWS — what you can see out of the window.
     Every painter draws into a 120 x 90 box. The important
     thing goes in the MIDDLE, because a tall thin window on a
     small phone crops the sides.
     ========================================================= */
  var V = {};

  V.none = function () {
    return rect(0, 0, 120, 90, "#e9e4f2") +
      rect(0, 0, 120, 90, "#fff", { opacity: 0.25 }) +
      el("text", { x: 60, y: 50, "text-anchor": "middle", "font-size": 9, fill: "#b9b1cd" }, "shutters closed");
  };

  V.windowsun = function () {
    // From the nest, the window looks across the meadow to the same
    // hazy hills and windmill as the farm.
    var foliage = repeatArt(bough(0, 0, 1));
    return at(-60, 0, 1, sunshine() + meadow()) + windmill(32, 61, 0.75) +
      tree(84, 67, 4.4) + pine(98, 71, 4.1) + foliage(10, 79, 0.95) + foliage(104, 86, 1.2) + foliage(1, 89, 1.3) +
      foliage(120, 79, 1.05) + bird(84, 32, 1.5);
  };

  V.garden = function () {
    var g = vgrad([[0, "#a8e0ff"], [1, "#e8f8e6"]]);
    var flowers = "";
    [[12, 78, "#ff6ec7"], [26, 82, "#ffd400"], [42, 79, "#ff8c1a"], [58, 84, "#e8384f"],
     [74, 80, "#8a3ffc"], [90, 83, "#ff6ec7"], [106, 79, "#ffd400"]].forEach(function (f) {
      flowers += line(f[0], f[1], f[0], f[1] - 7, "#4f9b52", 0.9) +
        disc(f[0], f[1] - 8, 2.6, f[2]) + disc(f[0], f[1] - 8, 1, "#fff8d0");
    });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(100, 16, 9, "#ffe27a", 0.9) +
      cloud(22, 20, 0.8) +
      ridge([[30, 58], [80, 55], [120, 60]], 58, "#bfe6a8") +
      ridge([[20, 68], [70, 66], [120, 70]], 68, "#8ed07a") +
      tree(16, 70, 1.6, "#4f9b52") + tree(104, 72, 1.3, "#5fae62") +
      flowers +
      el("g", {}, path("M52,44 q3,-4 6,0 q-3,4 -6,0 Z", "#ff9ad5") + path("M58,44 q3,-4 6,0 q-3,4 -6,0 Z", "#ff9ad5") +
        line(58, 42, 58, 47, "#8a5a2b", 0.5));
  };

  V.stars = function () {
    var g = vgrad([[0, "#101a3c"], [0.65, "#2b3566"], [1, "#4a4f87"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(70, 120, 70, "#fff", 11) +
      disc(90, 22, 10, "#fff5cf") + disc(85, 19, 9, "#2b3566") +
      twinkle(26, 20, 4, "#fff6c9") + twinkle(56, 34, 2.6, "#dfe8ff") + twinkle(104, 48, 2, "#fff") +
      ridge([[24, 70], [64, 66], [120, 72]], 70, "#1b2247") +
      pine(16, 74, 1, "#141b3a") + pine(30, 76, 0.8, "#141b3a") + pine(102, 75, 0.9, "#141b3a");
  };

  V.rainstorm = function () {
    var g = vgrad([[0, "#5d6a86"], [1, "#98a6bd"]]);
    var rain = "";
    for (var i = 0; i < 46; i++) {
      var x = (i * 37) % 124, y = (i * 53) % 88;
      rain += line(x, y, x - 2, y + 6, "#dff1ff", 0.7, 0.55);
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      cloud(20, 18, 1.2, "#7c879e", 1) + cloud(62, 12, 1.5, "#6d788f", 1) + cloud(100, 22, 1, "#828da3", 1) +
      rain +
      ridge([[30, 68], [80, 66], [120, 70]], 68, "#5e7160") +
      el("g", { opacity: 0.6 }, path("M0,80 q30,-4 60,0 q30,4 60,0 L120,90 L0,90 Z", "#8fb6c9")) +
      disc(40, 84, 2.2, "#cfe9f5", 0.7) + disc(78, 86, 1.6, "#cfe9f5", 0.7);
  };

  V.rainbowview = function () {
    var g = vgrad([[0, "#bfe8ff"], [1, "#fdf3ff"]]);
    var bow = "", cols = ["#e8384f", "#ff8c1a", "#ffd400", "#2fbf4f", "#2b7fff", "#8a3ffc"];
    cols.forEach(function (c, i) {
      bow += el("path", { d: "M6," + (86) + " A" + (54 - i * 3) + "," + (54 - i * 3) + " 0 0 1 " + (114) + "," + 86,
        fill: "none", stroke: c, "stroke-width": 3.4, opacity: 0.9,
        transform: "translate(0," + i * 3.4 + ")" });
    });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      bow +
      cloud(12, 60, 1.1) + cloud(96, 58, 1.1) +
      ridge([[40, 78], [90, 76], [120, 80]], 78, "#8ed07a") +
      disc(96, 16, 7, "#ffe27a", 0.85);
  };

  V.mountains = function () {
    var g = vgrad([[0, "#9fd0f0"], [0.7, "#dff0fb"], [1, "#f6fbff"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(24, 18, 8, "#fff0c2", 0.9) +
      poly("14,74 42,26 70,74", "#8a9ec2") + poly("32,74 42,26 52,74", "#a8bad9", 0.6) +
      poly("34,40 42,26 50,40", "#ffffff") +
      poly("58,74 88,34 118,74", "#7d92b8") + poly("78,74 88,34 98,74", "#9db0d0", 0.55) +
      poly("81,45 88,34 95,45", "#ffffff") +
      poly("-6,74 16,44 40,74", "#6d82a8") +
      ridge([[30, 76], [80, 74], [120, 78]], 76, "#6ea86a") +
      bird(50, 22, 2.4) + bird(64, 16, 1.8) + cloud(96, 20, 0.8, "#fff", 0.85);
  };

  V.sea = function () {
    var g = vgrad([[0, "#8fd3ff"], [0.55, "#d6f1ff"], [1, "#eafaff"]]);
    var sea = vgrad([[0, "#3fa9dd"], [1, "#1c6fa8"]]);
    var waves = "";
    for (var i = 0; i < 5; i++) {
      waves += el("path", { d: "M0," + (62 + i * 6) + " q15,-2.6 30,0 t30,0 t30,0 t30,0",
        fill: "none", stroke: "#ffffff", "stroke-width": 0.7, opacity: 0.45 });
    }
    return defs(g.def + sea.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(94, 18, 9, "#ffe9a8") +
      rect(0, 58, 120, 32, "url(#" + sea.id + ")") + waves +
      el("g", {}, line(40, 58, 40, 42, "#5b4326", 0.9) +
        poly("40,42 40,57 27,57", "#fffdf6") + poly("42,45 42,57 54,57", "#ffe3b0") +
        path("M30,58 q10,4 22,0 q-3,4 -11,4 q-8,0 -11,-4 Z", "#c0552f")) +
      path("M88,66 q4,-6 8,0 q-4,3 -8,0 Z", "#7fd4ff") +
      disc(92, 62, 1.2, "#eafaff", 0.8) + cloud(16, 16, 0.9);
  };

  V.forest = function () {
    var g = vgrad([[0, "#cfe9c8"], [1, "#f2f8e8"]]);
    var beams = el("g", { opacity: 0.35 },
      poly("30,0 46,0 26,90 6,90", "#fff8c8") + poly("70,0 80,0 66,90 52,90", "#fff8c8"));
    var trunks = "";
    [[10, 1.5], [30, 1.1], [52, 1.35], [76, 1], [98, 1.4], [114, 0.9]].forEach(function (t) {
      trunks += pine(t[0], 80, t[1], t[1] > 1.2 ? "#2f7048" : "#3d8a58");
    });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      ridge([[30, 40], [80, 36], [120, 42]], 40, "#5f9c66", 0.55) +
      beams + trunks +
      ridge([[30, 82], [80, 80], [120, 84]], 82, "#6aa864") +
      el("g", {}, disc(64, 74, 2.4, "#a9743f") + disc(66, 71, 1.6, "#a9743f") +
        poly("62,70 66,64 70,70", "#8a5a2b")) +
      disc(20, 60, 1.4, "#ffd6ec", 0.9) + disc(90, 66, 1.2, "#ffd6ec", 0.9);
  };

  V.city = function () {
    var g = vgrad([[0, "#2f3763"], [0.6, "#7a5f8f"], [1, "#ffb27a"]]);
    var blocks = "", wins = "";
    [[6, 34, 14], [22, 46, 12], [36, 26, 16], [54, 40, 13], [69, 18, 15], [86, 38, 14], [102, 30, 16]]
      .forEach(function (b, i) {
        blocks += rect(b[0], 90 - b[1] - 14, b[2], b[1] + 14, i % 2 ? "#2c2a4a" : "#39355c");
        for (var r = 0; r < Math.floor(b[1] / 7); r++) {
          for (var c = 0; c < 3; c++) {
            if ((r * 3 + c + i) % 3 === 0) continue;
            wins += rect(b[0] + 2 + c * (b[2] - 4) / 3, 90 - b[1] - 10 + r * 7, 2.2, 3, "#ffd98a", { opacity: 0.9 });
          }
        }
      });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(96, 60, 7, "#ffdc94", 0.85) +
      starfield(26, 120, 34, "#fff", 3) +
      blocks + wins +
      rect(0, 84, 120, 6, "#1e1c36");
  };

  V.balloons = function () {
    var g = vgrad([[0, "#8ecdff"], [0.7, "#d9f0ff"], [1, "#fff2d8"]]);
    function balloon(x, y, s, a, b) {
      return el("g", {},
        path("M" + x + "," + (y - 9 * s) + " a" + 6 * s + "," + 7 * s + " 0 1 0 0.01,0 Z", a) +
        path("M" + (x - 6 * s) + "," + (y - 8 * s) + " q" + 6 * s + "," + 12 * s + " " + 12 * s + ",0 Z", b, 0.55) +
        line(x - 2 * s, y - 2.4 * s, x - 1.2 * s, y, "#7a5230", 0.5) +
        line(x + 2 * s, y - 2.4 * s, x + 1.2 * s, y, "#7a5230", 0.5) +
        rect(x - 2 * s, y, 4 * s, 3 * s, "#a9743f", { rx: 0.6 }));
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      cloud(10, 62, 1.1, "#fff", 0.8) + cloud(74, 70, 1.4, "#fff", 0.75) + cloud(104, 52, 0.8, "#fff", 0.7) +
      balloon(34, 40, 1.5, "#e8384f", "#ffd400") +
      balloon(78, 26, 1.1, "#2b7fff", "#8a3ffc") +
      balloon(100, 56, 0.8, "#2fbf4f", "#ffd400") +
      bird(18, 24, 2) + bird(56, 16, 1.6);
  };

  V.fireflies = function () {
    var g = vgrad([[0, "#1d2a4a"], [0.7, "#31456b"], [1, "#4c5f7f"]]);
    var flies = "";
    [[16, 40], [30, 62], [46, 34], [58, 54], [70, 44], [84, 66], [96, 38], [108, 58], [24, 74], [90, 78]]
      .forEach(function (f, i) {
        flies += disc(f[0], f[1], 3.2, "#ffe98a", 0.16) + disc(f[0], f[1], 1.6, "#fff6b8", 0.45) +
                 disc(f[0], f[1], 0.8, "#fffde0", 0.95 - (i % 3) * 0.15);
      });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(30, 120, 40, "#cfe0ff", 5) +
      ridge([[30, 72], [78, 68], [120, 74]], 72, "#16223d") +
      pine(12, 78, 1.1, "#101a33") + pine(104, 80, 1, "#101a33") +
      path("M0,84 q30,-3 60,0 q30,3 60,0 L120,90 L0,90 Z", "#22406b", 0.9) +
      flies;
  };

  V.aurora = function () {
    var g = vgrad([[0, "#0d1636"], [0.7, "#1b2a51"], [1, "#3a4a75"]]);
    function ribbon(y, h, col, op) {
      return el("path", { d: "M-10," + y + " q30,-" + h + " 60,0 t70,-" + h * 0.6,
        fill: "none", stroke: col, "stroke-width": h * 0.9, opacity: op, "stroke-linecap": "round" });
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(60, 120, 60, "#fff", 17) +
      ribbon(30, 14, "#3ddc84", 0.35) + ribbon(38, 10, "#7bf0c0", 0.3) +
      ribbon(24, 8, "#8a5cff", 0.28) + ribbon(46, 7, "#3ddc84", 0.22) +
      ridge([[26, 70], [70, 64], [120, 72]], 70, "#e8f2ff", 0.9) +
      ridge([[40, 80], [90, 78], [120, 82]], 80, "#cfe0f5") +
      poly("18,72 30,54 42,72", "#f4f9ff") + poly("74,70 88,50 102,70", "#eaf3ff");
  };

  V.volcano = function () {
    var g = vgrad([[0, "#2b1b2e"], [0.55, "#7c3b3b"], [1, "#e2703a"]]);
    var sparks = "";
    for (var i = 0; i < 14; i++) {
      var x = 52 + ((i * 29) % 30) - 15, y = 18 + ((i * 17) % 22);
      sparks += disc(x, y, 0.7 + (i % 3) * 0.3, i % 2 ? "#ffd166" : "#ff8a4c", 0.9);
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(22, 120, 26, "#ffd9b0", 9) +
      cloud(30, 16, 1.3, "#5b4046", 0.75) + cloud(84, 12, 1, "#5b4046", 0.6) +
      poly("18,78 56,22 94,78", "#3a2430") +
      poly("46,30 56,22 66,30 62,78 50,78", "#4d2f36") +
      path("M48,30 q8,-6 16,0 q-2,14 -6,22 q-6,-8 -10,-22 Z", "#ff6b35") +
      path("M52,30 q4,-3 8,0 q-1,10 -3,16 q-3,-6 -5,-16 Z", "#ffd166") +
      sparks +
      ridge([[30, 80], [80, 78], [120, 82]], 80, "#2a1a22") +
      rect(0, 84, 120, 6, "#ff7a3c", { opacity: 0.35 });
  };

  V.jungle = function () {
    var g = vgrad([[0, "#2f6b4f"], [0.6, "#63a86f"], [1, "#c9e6b0"]]);
    function leaf(x, y, s, rot, col) {
      return el("path", { d: "M0,0 q" + 9 * s + ",-" + 5 * s + " " + 18 * s + ",0 q-" + 9 * s + "," + 6 * s + " -" + 18 * s + ",0 Z",
        fill: col, transform: "translate(" + x + "," + y + ") rotate(" + rot + ")", opacity: 0.95 });
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      el("g", { opacity: 0.3 }, poly("34,0 50,0 30,90 12,90", "#eaffd0")) +
      leaf(-4, 8, 1.1, 18, "#2c6b47") + leaf(96, 4, 1.2, -14, "#2c6b47") +
      leaf(10, 26, 0.8, -22, "#3a8055") + leaf(84, 30, 0.9, 26, "#3a8055") +
      ridge([[30, 58], [80, 54], [120, 60]], 58, "#4d8f5f") +
      el("g", {}, line(56, 60, 56, 26, "#7a5230", 1.2) +
        leaf(48, 26, 0.7, -30, "#5cb46a") + leaf(56, 24, 0.7, 12, "#5cb46a")) +
      el("g", {}, disc(92, 46, 3.2, "#ffd400") + disc(92, 46, 1.4, "#e8384f") +
        line(92, 49, 92, 56, "#4d8f5f", 0.8)) +
      ridge([[40, 74], [90, 72], [120, 76]], 74, "#6fb072") +
      el("g", {}, path("M22,72 q4,-8 8,0 q-4,3 -8,0 Z", "#ff8c1a") + disc(26, 66, 2, "#2b7fff") +
        line(26, 68, 26, 72, "#8a5a2b", 0.6));
  };

  V.underwater = function () {
    var g = vgrad([[0, "#2f8fc4"], [0.6, "#1d6ea3"], [1, "#0e4a76"]]);
    var beams = el("g", { opacity: 0.18 }, poly("18,0 34,0 20,90 0,90", "#ffffff") + poly("70,0 82,0 74,90 56,90", "#ffffff"));
    var bubbles = "";
    [[16, 60, 1.4], [22, 48, 0.9], [18, 38, 1.1], [96, 66, 1.2], [102, 54, 0.8], [98, 44, 1]]
      .forEach(function (b) { bubbles += el("circle", { cx: b[0], cy: b[1], r: b[2], fill: "none", stroke: "#cdf1ff", "stroke-width": 0.5, opacity: 0.8 }); });
    function fish(x, y, s, col) {
      return el("g", {}, el("ellipse", { cx: x, cy: y, rx: 4 * s, ry: 2.4 * s, fill: col }) +
        poly((x + 3.6 * s) + "," + y + " " + (x + 6.5 * s) + "," + (y - 2.4 * s) + " " + (x + 6.5 * s) + "," + (y + 2.4 * s), col) +
        disc(x - 2 * s, y - 0.5 * s, 0.5 * s, "#08324f"));
    }
    var weed = "";
    [12, 20, 100, 108].forEach(function (x, i) {
      weed += el("path", { d: "M" + x + ",90 q-4,-10 0,-18 q4,-8 0,-16", fill: "none",
        stroke: i % 2 ? "#2f8f5e" : "#3fa86c", "stroke-width": 2, "stroke-linecap": "round" });
    });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") + beams +
      ridge([[30, 76], [80, 74], [120, 78]], 76, "#c9a86a") +
      weed + bubbles +
      fish(44, 40, 1.2, "#ffb347") + fish(78, 56, 0.9, "#ff6ec7") + fish(60, 68, 0.7, "#ffd400") +
      el("g", {}, disc(96, 78, 4, "#ff8c6b") +
        line(93, 80, 90, 86, "#ff8c6b", 1.4) + line(99, 80, 102, 86, "#ff8c6b", 1.4) +
        disc(94.5, 77, 0.6, "#3a2030") + disc(97.5, 77, 0.6, "#3a2030"));
  };

  V.castle = function () {
    var g = vgrad([[0, "#a9d8ff"], [0.65, "#dff0ff"], [1, "#f4fbe8"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(20, 18, 8, "#fff0b8", 0.9) + cloud(38, 14, 0.9) + cloud(96, 22, 0.7) +
      ridge([[30, 62], [78, 56], [120, 64]], 62, "#9ecb8e") +
      el("g", {},
        rect(48, 40, 26, 24, "#d8d2e6") +
        rect(48, 40, 26, 4, "#c2bbd6") +
        tower(44, 64, 11, 30, "#e6e1f2", "#8f86ad", "#e8384f") +
        tower(78, 64, 11, 26, "#e6e1f2", "#8f86ad", "#2b7fff") +
        tower(61, 64, 13, 34, "#efeaf8", "#8f86ad", "#ffd400") +
        rect(57, 52, 8, 12, "#6b5f88", { rx: 4 }) +
        rect(50, 44, 3, 5, "#6b5f88", { rx: 1.5 }) + rect(70, 44, 3, 5, "#6b5f88", { rx: 1.5 })) +
      ridge([[40, 76], [90, 74], [120, 78]], 76, "#7fb96f") +
      path("M52,90 q8,-14 9,-26 q1,12 9,26 Z", "#c7a06a", 0.9) +
      bird(26, 32, 2.2) + bird(94, 38, 1.7) + tree(14, 80, 1.3) + tree(108, 82, 1.1);
  };

  V.dragonview = function () {
    var g = vgrad([[0, "#3c2a52"], [0.55, "#a4557a"], [1, "#ffb87a"]]);
    function dragon(x, y, s) {
      return el("g", { transform: "translate(" + x + "," + y + ") scale(" + s + ")", fill: "#2b1c3a" },
        path("M0,0 q10,-4 20,-1 q6,1 10,5 q-8,1 -12,4 q-9,4 -18,-1 Z", "#2b1c3a") +
        path("M6,-1 q6,-13 18,-14 q-4,10 -3,15 Z", "#3b2750") +
        path("M8,2 q7,10 19,9 q-8,-7 -9,-12 Z", "#3b2750") +
        path("M28,3 q7,-2 12,-8 q-1,8 -8,11 Z", "#2b1c3a") +
        disc(1.5, -1.5, 1, "#ffd166"));
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(24, 24, 10, "#ffd9a0", 0.85) +
      cloud(78, 18, 1.1, "#e0aecb", 0.55) + cloud(16, 46, 0.9, "#e0aecb", 0.4) +
      poly("-6,80 26,32 58,80", "#5c3f66") + poly("46,80 82,24 118,80", "#4a3357") +
      poly("74,42 82,24 90,42", "#f0e2ef") +
      dragon(44, 40, 1.15) +
      ridge([[40, 82], [90, 80], [120, 84]], 82, "#3a2745") +
      starfield(16, 120, 20, "#ffe9c9", 23);
  };

  V.planets = function () {
    var g = vgrad([[0, "#0a0f2c"], [0.7, "#1d1b48"], [1, "#332a5e"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(90, 120, 90, "#fff", 31) +
      el("g", {}, disc(38, 34, 15, "#e8a35c") +
        el("ellipse", { cx: 38, cy: 34, rx: 15, ry: 5, fill: "none", stroke: "#f0d6a8", "stroke-width": 1.6, opacity: 0.55, transform: "rotate(-18 38 34)" }) +
        el("ellipse", { cx: 38, cy: 34, rx: 22, ry: 7, fill: "none", stroke: "#ffe6b8", "stroke-width": 2.4, opacity: 0.85, transform: "rotate(-18 38 34)" }) +
        path("M26,30 q12,4 24,0 q-12,3 -24,0 Z", "#c98a48", 0.8)) +
      disc(90, 62, 9, "#7fb2ff") + path("M83,60 q6,-4 12,0 q-4,4 -12,2 Z", "#3f6fd0", 0.8) +
      disc(104, 26, 4.5, "#c96f5c") + disc(103, 25, 1.4, "#a4513f", 0.8) +
      twinkle(70, 18, 3.4, "#fff6c9") + twinkle(20, 68, 2.4, "#dfe8ff") +
      el("g", { transform: "translate(64,74) rotate(-16)" },
        rect(0, 0, 9, 3, "#cfd6e6", { rx: 1 }) + rect(-4, 0.6, 4, 1.8, "#8f97ad") +
        rect(2, -3, 5, 3, "#5b7fd6") + rect(2, 3, 5, 3, "#5b7fd6"));
  };

  /* The one the whole game builds towards: a castle, on Mars, with
     both little moons out. It should look like somewhere. */
  V.marsview = function () {
    var g = vgrad([[0, "#c98a63"], [0.45, "#e8b183"], [0.75, "#f6d3ae"], [1, "#e2a071"]]);
    var dust = "";
    for (var i = 0; i < 30; i++) {
      var x = (i * 41) % 122, y = 52 + ((i * 23) % 34);
      dust += disc(x, y, 0.5 + (i % 3) * 0.25, "#fff0dd", 0.25);
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      /* a small, pale sun — the Sun is half the size from Mars */
      disc(96, 16, 5, "#fff3d6", 0.95) + disc(96, 16, 9, "#ffe9c0", 0.25) +
      /* Phobos, close and lumpy; Deimos, far and small */
      el("g", {}, disc(28, 18, 6.5, "#b9a48f") + disc(25, 16, 1.7, "#9c8672", 0.85) +
        disc(31, 21, 1.1, "#9c8672", 0.8) + disc(29, 14, 0.8, "#9c8672", 0.7)) +
      el("g", {}, disc(58, 12, 2.6, "#c8b6a2") + disc(57, 11, 0.8, "#a8968a", 0.8)) +
      /* Olympus Mons on the far horizon */
      poly("-10,54 26,34 70,54", "#b06a49", 0.75) +
      poly("60,54 92,38 124,54", "#a85f42", 0.7) +
      /* the dune fields */
      ridge([[30, 56], [76, 53], [120, 58]], 56, "#c4714c") +
      ridge([[26, 66], [74, 63], [120, 68]], 66, "#d8895d") +
      ridge([[40, 78], [92, 76], [120, 80]], 78, "#e6a172") +
      dust +
      /* the castle itself, red stone, banners flying */
      el("g", {},
        rect(44, 46, 30, 20, "#8f4a34") + rect(44, 46, 30, 3.4, "#7d3f2c") +
        tower(40, 66, 11, 26, "#a3583d", "#5e2f20", "#ffd166") +
        tower(78, 66, 11, 22, "#a3583d", "#5e2f20", "#3ddc84") +
        tower(59, 66, 13, 31, "#b0603f", "#5e2f20", "#ff6ec7") +
        rect(55, 56, 8, 10, "#5e2f20", { rx: 4 }) +
        rect(47, 50, 3, 4, "#5e2f20", { rx: 1.5 }) + rect(68, 50, 3, 4, "#5e2f20", { rx: 1.5 }) +
        /* a glass dome on the keep, because you have to breathe */
        el("path", { d: "M46,46 a13,13 0 0 1 26,0 Z", fill: "#bfe6ff", opacity: 0.32 }) +
        el("path", { d: "M46,46 a13,13 0 0 1 26,0", fill: "none", stroke: "#dff3ff", "stroke-width": 0.7, opacity: 0.8 })) +
      /* rover tracks running off to the left */
      el("g", { opacity: 0.4 },
        el("path", { d: "M4,86 q22,-6 40,-10", fill: "none", stroke: "#a85f42", "stroke-width": 1, "stroke-dasharray": "2 2" }) +
        el("path", { d: "M4,89 q22,-6 40,-10", fill: "none", stroke: "#a85f42", "stroke-width": 1, "stroke-dasharray": "2 2" })) +
      disc(14, 80, 2.4, "#8f4a34", 0.6) + disc(104, 84, 3, "#8f4a34", 0.5);
  };

  V.earthrise = function () {
    var g = vgrad([[0, "#03040f"], [0.75, "#0a0c1e"], [1, "#151a33"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(80, 120, 66, "#fff", 41) +
      el("g", {},
        disc(70, 34, 15, "#2f6fd0") +
        path("M58,30 q8,-5 16,-2 q6,2 4,6 q-8,1 -12,4 q-8,2 -8,-8 Z", "#4f9b52") +
        path("M66,44 q8,-3 14,1 q-6,5 -14,3 Z", "#4f9b52") +
        disc(70, 34, 15, "#bfe6ff", 0.16) +
        el("path", { d: "M70,19 a15,15 0 0 1 0,30", fill: "#000", opacity: 0.28 })) +
      ridge([[24, 74], [70, 70], [120, 76]], 74, "#8f8f9c") +
      ridge([[40, 84], [92, 82], [120, 86]], 84, "#a3a3ad") +
      el("g", { opacity: 0.5 }, disc(20, 80, 3.4, "#7a7a86") + disc(52, 86, 2.4, "#7a7a86") + disc(98, 82, 4, "#7a7a86")) +
      el("g", { transform: "translate(16,26) rotate(-12)" },
        rect(0, 0, 8, 2.6, "#dfe4ee", { rx: 0.8 }) +
        rect(-5, 0.2, 5, 2.2, "#9aa0b4") + rect(1.5, -3.4, 5, 3.2, "#5b7fd6") + rect(1.5, 2.8, 5, 3.2, "#5b7fd6")) +
      el("g", {}, poly("40,90 44,72 48,90", "#d8d8e2", 0.35));
  };

  V.galaxyview = function () {
    var g = vgrad([[0, "#05030f"], [0.6, "#160f34"], [1, "#2a1550"]]);
    var arms = "";
    for (var i = 0; i < 3; i++) {
      arms += el("path", { d: "M60,40 q" + (18 + i * 8) + ",-" + (10 + i * 4) + " " + (30 + i * 9) + "," + (4 + i * 3),
        fill: "none", stroke: i % 2 ? "#9b7bff" : "#6fd0ff", "stroke-width": 5 - i, opacity: 0.35,
        transform: "rotate(" + i * 120 + " 60 40)", "stroke-linecap": "round" });
      arms += el("path", { d: "M60,40 q-" + (18 + i * 8) + "," + (10 + i * 4) + " -" + (30 + i * 9) + ",-" + (4 + i * 3),
        fill: "none", stroke: i % 2 ? "#ff9ad5" : "#8fb4ff", "stroke-width": 5 - i, opacity: 0.32,
        transform: "rotate(" + i * 120 + " 60 40)", "stroke-linecap": "round" });
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(110, 120, 90, "#fff", 53) +
      el("ellipse", { cx: 60, cy: 40, rx: 46, ry: 22, fill: "#7a5fd0", opacity: 0.14, transform: "rotate(-14 60 40)" }) +
      el("g", { transform: "rotate(-14 60 40)" }, arms) +
      disc(60, 40, 8, "#fff6d0", 0.9) + disc(60, 40, 14, "#ffe9a8", 0.25) +
      twinkle(22, 20, 4, "#fff") + twinkle(100, 68, 3.2, "#dfe8ff") + twinkle(96, 18, 2.4, "#ffd6ec");
  };

  /* ---------- new views, added with the new art ---------- */

  V.desert = function () {
    var g = vgrad([[0, "#ffd08a"], [0.55, "#ffe6b8"], [1, "#fff2d0"]]);
    function cactus(x, y, s) {
      return el("g", { fill: "#3f8f5c" },
        rect(x - 1.4 * s, y - 12 * s, 2.8 * s, 12 * s, "#3f8f5c", { rx: 1.4 * s }) +
        rect(x - 5 * s, y - 9 * s, 2 * s, 5 * s, "#3f8f5c", { rx: 1 * s }) +
        rect(x - 5 * s, y - 9 * s, 4 * s, 1.8 * s, "#3f8f5c", { rx: 0.9 * s }) +
        rect(x + 3 * s, y - 11 * s, 2 * s, 6 * s, "#3f8f5c", { rx: 1 * s }) +
        rect(x + 1.4 * s, y - 6.8 * s, 4 * s, 1.8 * s, "#3f8f5c", { rx: 0.9 * s }));
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(60, 26, 11, "#ffb15c", 0.9) + disc(60, 26, 17, "#ffc97a", 0.25) +
      ridge([[28, 58], [74, 55], [120, 60]], 58, "#e8b071") +
      ridge([[34, 70], [86, 67], [120, 72]], 70, "#dda05f") +
      ridge([[40, 82], [92, 80], [120, 84]], 82, "#cf9152") +
      cactus(24, 74, 1.2) + cactus(98, 80, 0.9) + cactus(48, 68, 0.6) +
      el("g", { opacity: 0.5 }, disc(76, 78, 2.6, "#c98a52") + disc(14, 84, 2, "#c98a52")) +
      bird(84, 22, 2) + bird(96, 30, 1.5);
  };

  V.savanna = function () {
    var g = vgrad([[0, "#ff9e5c"], [0.4, "#ffc98a"], [1, "#ffe6b0"]]);
    function acacia(x, y, s) {
      return el("g", {},
        rect(x - 0.7 * s, y - 9 * s, 1.4 * s, 9 * s, "#5b3f28") +
        path("M" + (x - 9 * s) + "," + (y - 9 * s) + " q" + 9 * s + ",-" + 6 * s + " " + 18 * s + ",0 q-" + 9 * s + "," + 2.4 * s + " -" + 18 * s + ",0 Z", "#3f6b3c"));
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(62, 44, 14, "#ff7a3c", 0.9) +
      ridge([[30, 62], [80, 60], [120, 64]], 62, "#b0813f") +
      ridge([[40, 74], [92, 72], [120, 76]], 74, "#966c33") +
      acacia(22, 68, 1.5) + acacia(100, 74, 1.1) +
      el("g", { fill: "#4a3218" },
        path("M52,74 q3,-6 8,-6 q6,0 8,5 l-1,6 h-3 l-1,-4 h-6 l-1,4 h-3 Z") +
        path("M66,68 q4,-4 6,0 q-2,3 -6,2 Z")) +
      bird(34, 26, 2.2) + bird(48, 20, 1.7) + bird(88, 30, 1.9);
  };

  V.snowfield = function () {
    var g = vgrad([[0, "#c6ddf0"], [0.6, "#e6f1fb"], [1, "#f8fcff"]]);
    var flakes = "";
    for (var i = 0; i < 40; i++) {
      var x = (i * 47) % 122, y = (i * 31) % 88;
      flakes += disc(x, y, 0.6 + (i % 3) * 0.3, "#ffffff", 0.85);
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      poly("-6,66 26,34 58,66", "#b9cddd") + poly("48,66 82,30 116,66", "#a9c0d4") +
      poly("70,42 82,30 94,42", "#ffffff") + poly("16,44 26,34 36,44", "#ffffff") +
      ridge([[30, 68], [80, 66], [120, 70]], 68, "#eef6ff") +
      pine(14, 74, 1.2, "#2f6b52") + pine(30, 78, 0.9, "#2f6b52") + pine(104, 76, 1, "#2f6b52") +
      el("g", {}, disc(62, 76, 4.4, "#ffffff") + disc(62, 68, 3.2, "#ffffff") +
        disc(60.8, 67, 0.5, "#3a3a4a") + disc(63.2, 67, 0.5, "#3a3a4a") +
        poly("63,69 66,69.6 63,70.4", "#ff8c1a") +
        line(58, 74, 53, 70, "#7a5230", 0.7) + line(66, 74, 71, 70, "#7a5230", 0.7)) +
      flakes;
  };

  V.blossom = function () {
    var g = vgrad([[0, "#ffd9ea"], [0.55, "#ffeef6"], [1, "#f6fff0"]]);
    var petals = "";
    for (var i = 0; i < 26; i++) {
      var x = (i * 43) % 120, y = (i * 29) % 86;
      petals += el("ellipse", { cx: x, cy: y, rx: 1.4, ry: 0.8, fill: "#ff9ad5", opacity: 0.75,
        transform: "rotate(" + (i * 37 % 180) + " " + x + " " + y + ")" });
    }
    function blossomTree(x, y, s) {
      return el("g", {},
        el("path", { d: "M" + x + "," + y + " q-1," + (-7 * s) + " -5," + (-11 * s) + " M" + x + "," + y + " q1," + (-8 * s) + " 6," + (-12 * s),
          fill: "none", stroke: "#6b4a34", "stroke-width": 1.4 * s, "stroke-linecap": "round" }) +
        rect(x - 1.1 * s, y - 8 * s, 2.2 * s, 8 * s, "#6b4a34") +
        disc(x - 5 * s, y - 12 * s, 4.4 * s, "#ffb3d9") + disc(x + 5 * s, y - 13 * s, 4 * s, "#ffc2e2") +
        disc(x, y - 16 * s, 5.2 * s, "#ffa8d2") + disc(x - 1, y - 12 * s, 4 * s, "#ffd0e8"));
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(100, 18, 8, "#fff0b8", 0.8) +
      ridge([[34, 66], [84, 64], [120, 68]], 66, "#a8d894") +
      blossomTree(24, 70, 1.5) + blossomTree(96, 74, 1.1) +
      el("path", { d: "M0,80 q30,-4 60,0 q30,4 60,0 L120,90 L0,90 Z", fill: "#9fd8ef", opacity: 0.8 }) +
      el("path", { d: "M10,84 q14,-2 28,0", fill: "none", stroke: "#fff", "stroke-width": 0.6, opacity: 0.7 }) +
      petals;
  };

  V.autumn = function () {
    var g = vgrad([[0, "#ffcf9a"], [0.55, "#ffe8c4"], [1, "#fff6e2"]]);
    var leaves = "";
    for (var i = 0; i < 24; i++) {
      var x = (i * 53) % 118, y = (i * 37) % 84;
      var col = ["#e8663f", "#ffa53c", "#d94a2f", "#f2c14e"][i % 4];
      leaves += el("path", { d: "M0,0 q3,-3 6,0 q-3,4 -6,0 Z", fill: col, opacity: 0.9,
        transform: "translate(" + x + "," + y + ") rotate(" + (i * 47 % 360) + ")" });
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(96, 20, 9, "#ffd98a", 0.8) +
      ridge([[30, 60], [82, 57], [120, 62]], 60, "#c9a05c") +
      tree(20, 70, 1.7, "#e8663f", "#6b4a34") + tree(46, 74, 1.2, "#ffa53c", "#6b4a34") +
      tree(98, 72, 1.4, "#d94a2f", "#6b4a34") +
      ridge([[40, 80], [90, 78], [120, 82]], 80, "#b98d4f") +
      el("g", {}, path("M56,86 q6,-10 12,0 Z", "#8a5a2b") + disc(62, 82, 2, "#e8663f")) +
      leaves + bird(38, 24, 2) + bird(52, 18, 1.6);
  };

  V.harbour = function () {
    var g = vgrad([[0, "#ffb27a"], [0.45, "#ffd9a8"], [1, "#ffeccd"]]);
    var water = vgrad([[0, "#e8a06a"], [1, "#7a6f9c"]]);
    function boat(x, y, s, hull, sail) {
      return el("g", {}, line(x, y - 2 * s, x, y - 14 * s, "#5b4326", 0.7 * s) +
        poly(x + "," + (y - 13 * s) + " " + x + "," + (y - 3 * s) + " " + (x - 7 * s) + "," + (y - 3 * s), sail) +
        path("M" + (x - 8 * s) + "," + (y - 2 * s) + " q" + 8 * s + "," + 5 * s + " " + 16 * s + ",0 Z", hull));
    }
    return defs(g.def + water.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(74, 40, 10, "#ff8f4c", 0.95) +
      ridge([[24, 50], [70, 47], [120, 52]], 50, "#7d6a8f", 0.7) +
      rect(0, 54, 120, 36, "url(#" + water.id + ")") +
      el("g", { opacity: 0.35 }, rect(70, 54, 8, 36, "#ffd6a0")) +
      boat(30, 62, 1.2, "#c0552f", "#fff6e2") + boat(92, 68, 0.9, "#3a5f8f", "#ffe9c9") +
      el("g", {}, rect(10, 30, 7, 28, "#f2f0f6") + rect(10, 30, 7, 4, "#e8384f") +
        rect(11.4, 34, 4.2, 5, "#ffe27a") + poly("8,30 13.5,22 19,30", "#e8384f") +
        el("g", { opacity: 0.35 }, poly("17,32 40,24 40,38", "#fff6c8"))) +
      el("path", { d: "M0,66 q14,-2 28,0 t28,0 t28,0 t28,0", fill: "none", stroke: "#fff", "stroke-width": 0.6, opacity: 0.4 }) +
      el("path", { d: "M0,76 q14,-2 28,0 t28,0 t28,0 t28,0", fill: "none", stroke: "#fff", "stroke-width": 0.6, opacity: 0.3 }) +
      bird(44, 22, 2) + bird(58, 16, 1.6);
  };

  V.waterfall = function () {
    var g = vgrad([[0, "#a8dcf0"], [0.6, "#d6f1ea"], [1, "#eefaf2"]]);
    var fall = vgrad([[0, "#e8fbff"], [1, "#6fc4e8"]]);
    var mist = "";
    for (var i = 0; i < 16; i++) mist += disc(52 + ((i * 19) % 22), 68 + ((i * 13) % 14), 2 + (i % 3), "#ffffff", 0.22);
    return defs(g.def + fall.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      poly("-6,74 34,20 74,74", "#6f9c6a") + poly("48,74 86,26 124,74", "#5e8c5c") +
      rect(52, 24, 16, 48, "url(#" + fall.id + ")") +
      el("g", { opacity: 0.5 },
        line(55, 28, 55, 68, "#fff", 0.8) + line(60, 26, 60, 70, "#fff", 0.8) + line(65, 30, 65, 66, "#fff", 0.8)) +
      path("M40,74 q20,10 40,0 q-6,10 -20,10 q-14,0 -20,-10 Z", "#7fd0ec") +
      mist +
      pine(16, 70, 1.1, "#356b4a") + pine(104, 72, 1, "#356b4a") + tree(30, 76, 1.1, "#4f9b52") +
      el("path", { d: "M0,84 q30,-4 60,0 q30,4 60,0 L120,90 L0,90 Z", fill: "#8fd8ea" }) +
      disc(88, 22, 7, "#fff2c0", 0.8);
  };

  V.canyon = function () {
    var g = vgrad([[0, "#7fb8e0"], [0.5, "#ffd9a8"], [1, "#ffe9c9"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(60, 22, 8, "#fff0c2", 0.85) +
      ridge([[36, 50], [84, 48], [120, 52]], 50, "#c98a5c", 0.6) +
      el("g", {},
        path("M0,90 L0,34 L14,34 L18,44 L26,44 L30,58 L22,58 L22,90 Z", "#b0603f") +
        path("M120,90 L120,30 L104,30 L100,42 L92,42 L88,56 L96,56 L96,90 Z", "#a3583d") +
        path("M0,90 L0,34 L8,34 L8,90 Z", "#8f4a34", 0.5) +
        path("M120,90 L120,30 L112,30 L112,90 Z", "#7d3f2c", 0.5)) +
      el("g", { opacity: 0.35 },
        line(4, 46, 20, 46, "#7d3f2c", 1) + line(4, 58, 22, 58, "#7d3f2c", 1) +
        line(100, 44, 118, 44, "#5e2f20", 1) + line(94, 58, 118, 58, "#5e2f20", 1)) +
      path("M30,90 q14,-16 30,-18 q16,2 30,18 Z", "#d8895d") +
      path("M42,90 q10,-9 18,-10 q8,1 18,10 Z", "#4b9bd0", 0.85) +
      bird(48, 30, 2.2) + bird(66, 24, 1.7) + bird(78, 34, 1.4);
  };

  V.farmland = function () {
    var g = vgrad([[0, "#a8ddff"], [0.6, "#e2f4ff"], [1, "#f6fff0"]]);
    var rows = "";
    for (var i = 0; i < 8; i++) {
      rows += el("path", { d: "M-4," + (70 + i * 2.6) + " q60,-" + (3 + i) + " 128,0",
        fill: "none", stroke: i % 2 ? "#c9a05c" : "#e8c37a", "stroke-width": 2 });
    }
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(20, 18, 8, "#ffe27a", 0.9) + cloud(52, 14, 0.9) + cloud(98, 22, 0.7) +
      ridge([[30, 56], [80, 53], [120, 58]], 56, "#9ecb8e") +
      ridge([[26, 64], [78, 62], [120, 66]], 64, "#c9dd8a") + rows +
      el("g", {},
        rect(72, 44, 22, 18, "#c0552f") + poly("70,44 83,34 96,44", "#8f3f24") +
        rect(80, 52, 6, 10, "#f6e2c0") + poly("77,44 83,38 89,44", "#f6e2c0")) +
      el("g", {}, line(30, 62, 30, 44, "#e6dccb", 1.6) +
        el("g", { transform: "translate(30,44)" },
          poly("0,0 -2,-11 2,-11", "#fff6e2") + poly("0,0 11,-2 11,2", "#fff6e2") +
          poly("0,0 2,11 -2,11", "#fff6e2") + poly("0,0 -11,2 -11,-2", "#fff6e2") +
          disc(0, 0, 1.4, "#c0552f"))) +
      el("g", { opacity: 0.9 }, disc(50, 78, 2.6, "#fff") + disc(53, 77, 1.8, "#fff") +
        disc(48.6, 77.4, 0.4, "#3a3a4a") + rect(49, 80, 1, 2, "#e8c37a") + rect(52, 80, 1, 2, "#e8c37a"));
  };

  V.moonrise = function () {
    var g = vgrad([[0, "#231b46"], [0.5, "#4b3a6e"], [1, "#a06d8a"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(50, 120, 46, "#fff", 61) +
      disc(60, 48, 18, "#fff3cf") +
      el("g", { opacity: 0.16 }, disc(54, 42, 4, "#8a7f6a") + disc(66, 50, 5.4, "#8a7f6a") + disc(58, 56, 3, "#8a7f6a")) +
      disc(60, 48, 25, "#fff3cf", 0.16) +
      ridge([[30, 64], [80, 60], [120, 66]], 64, "#2f2450") +
      pine(16, 72, 1.3, "#1c1636") + pine(34, 76, 1, "#1c1636") + pine(100, 74, 1.2, "#1c1636") +
      path("M0,82 q30,-3 60,0 q30,3 60,0 L120,90 L0,90 Z", "#3a2c5e") +
      el("g", { opacity: 0.5 }, rect(48, 82, 24, 8, "#fff3cf", { rx: 3 }));
  };

  V.nightcity = function () {
    var g = vgrad([[0, "#080a22"], [0.6, "#1b1d43"], [1, "#3a2f5c"]]);
    var blocks = "", wins = "";
    [[2, 40, 15], [20, 56, 12], [34, 34, 18], [54, 62, 14], [70, 44, 12], [84, 58, 16], [102, 36, 16]]
      .forEach(function (b, i) {
        blocks += rect(b[0], 90 - b[1], b[2], b[1], i % 2 ? "#161a3a" : "#1f2347");
        for (var r = 0; r < Math.floor(b[1] / 6); r++)
          for (var c = 0; c < 3; c++)
            if ((r * 5 + c * 3 + i) % 4) wins += rect(b[0] + 2 + c * (b[2] - 4) / 3, 90 - b[1] + 3 + r * 6, 2, 2.6, (r + c + i) % 5 ? "#ffdc94" : "#8fd8ff", { opacity: 0.9 });
      });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(40, 120, 40, "#fff", 71) +
      disc(96, 16, 6, "#fff3cf") + disc(93, 14, 5, "#101433") +
      blocks + wins +
      el("g", { opacity: 0.35 }, rect(0, 74, 120, 16, "#6fd0ff")) +
      el("g", {}, line(46, 28, 46, 90, "#2a2f57", 1) + disc(46, 27, 1.6, "#ff6ec7") +
        line(74, 34, 74, 90, "#2a2f57", 1) + disc(74, 33, 1.4, "#6fd0ff"));
  };

  V.reefview = function () {
    var g = vgrad([[0, "#4fc4e0"], [0.6, "#2f9ac4"], [1, "#1a6d99"]]);
    function coral(x, y, s, col) {
      return el("g", { fill: col },
        rect(x - 1.2 * s, y - 7 * s, 2.4 * s, 7 * s, col, { rx: 1.2 * s }) +
        rect(x - 5 * s, y - 9 * s, 2.2 * s, 6 * s, col, { rx: 1.1 * s }) +
        rect(x + 3 * s, y - 10 * s, 2.2 * s, 7 * s, col, { rx: 1.1 * s }) +
        rect(x - 5 * s, y - 4 * s, 10 * s, 2 * s, col, { rx: 1 * s }));
    }
    var bubbles = "";
    for (var i = 0; i < 12; i++) bubbles += el("circle", { cx: 8 + (i * 37) % 108, cy: 10 + (i * 23) % 60, r: 0.7 + (i % 3) * 0.4, fill: "none", stroke: "#dff6ff", "stroke-width": 0.4, opacity: 0.75 });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      el("g", { opacity: 0.16 }, poly("22,0 40,0 26,90 4,90", "#fff") + poly("78,0 92,0 84,90 64,90", "#fff")) +
      ridge([[34, 74], [84, 72], [120, 76]], 74, "#e8d3a0") +
      coral(20, 80, 1.4, "#ff8fb3") + coral(52, 84, 1, "#ffb35c") + coral(96, 80, 1.2, "#a88fff") +
      el("g", {}, el("ellipse", { cx: 44, cy: 44, rx: 5, ry: 3, fill: "#ffd166" }) +
        poly("48,44 53,40 53,48", "#ffb15c") + disc(41.6, 43.4, 0.6, "#2a2030")) +
      el("g", {}, el("ellipse", { cx: 78, cy: 34, rx: 3.6, ry: 2.2, fill: "#6fd0ff" }) +
        poly("81,34 85,31 85,37", "#4fb3e0") + disc(76.2, 33.6, 0.5, "#123")) +
      el("g", {}, el("ellipse", { cx: 62, cy: 60, rx: 3, ry: 1.8, fill: "#ff8fb3" }) +
        poly("64.6,60 68,58 68,62", "#ff6ec7")) +
      bubbles;
  };

  V.stormview = function () {
    var g = vgrad([[0, "#2b3550"], [0.6, "#4a5670"], [1, "#6f7d94"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      cloud(24, 20, 1.5, "#3f4a63", 1) + cloud(66, 14, 1.8, "#333d55", 1) + cloud(102, 24, 1.2, "#414c66", 1) +
      path("M56,28 L48,50 L58,50 L50,72 L70,44 L59,44 L68,28 Z", "#ffe27a") +
      path("M56,28 L48,50 L58,50 L50,72 L70,44 L59,44 L68,28 Z", "#fff8d0", 0.4) +
      el("g", { opacity: 0.4 }, disc(59, 46, 22, "#ffe27a")) +
      ridge([[30, 70], [82, 68], [120, 72]], 70, "#3f5346") +
      pine(14, 76, 1.1, "#233a2c") + pine(104, 78, 1, "#233a2c") +
      el("g", { opacity: 0.5 },
        line(16, 40, 13, 50, "#dff1ff", 0.6) + line(36, 34, 33, 46, "#dff1ff", 0.6) +
        line(88, 38, 85, 50, "#dff1ff", 0.6) + line(108, 44, 105, 56, "#dff1ff", 0.6));
  };

  V.marsfield = function () {
    var g = vgrad([[0, "#d29168"], [0.5, "#f0c39a"], [1, "#e8ab7c"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(22, 18, 4.4, "#fff3d6", 0.95) +
      disc(92, 20, 5.5, "#c8b6a2") + disc(90, 18, 1.6, "#a8968a", 0.8) +
      ridge([[30, 54], [80, 51], [120, 56]], 54, "#b06a49") +
      ridge([[26, 66], [78, 63], [120, 68]], 66, "#c9784f") +
      ridge([[44, 80], [96, 78], [120, 82]], 80, "#dd9264") +
      el("g", {},
        el("path", { d: "M40,60 a16,16 0 0 1 32,0 Z", fill: "#cdefff", opacity: 0.3 }) +
        el("path", { d: "M40,60 a16,16 0 0 1 32,0", fill: "none", stroke: "#eaf8ff", "stroke-width": 0.8, opacity: 0.85 }) +
        rect(38, 60, 36, 4, "#8f8f9c") +
        disc(56, 54, 3, "#5fae62") + disc(50, 57, 2.2, "#5fae62") + disc(62, 57, 2, "#5fae62")) +
      el("g", { transform: "translate(90,72)" },
        rect(-7, -5, 14, 6, "#dfe4ee", { rx: 1 }) + rect(-2, -9, 5, 4, "#5b7fd6") +
        disc(-5, 2, 2, "#3a3a4a") + disc(0, 2, 2, "#3a3a4a") + disc(5, 2, 2, "#3a3a4a")) +
      el("g", { opacity: 0.3 }, disc(16, 82, 3, "#a85f42") + disc(64, 86, 2.4, "#a85f42"));
  };

  V.deepspace = function () {
    var g = vgrad([[0, "#02030c"], [0.6, "#0b0a22"], [1, "#161036"]]);
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      starfield(120, 120, 90, "#fff", 83) +
      el("ellipse", { cx: 34, cy: 30, rx: 26, ry: 14, fill: "#8a5cff", opacity: 0.18, transform: "rotate(20 34 30)" }) +
      el("ellipse", { cx: 40, cy: 34, rx: 16, ry: 9, fill: "#ff6ec7", opacity: 0.16, transform: "rotate(20 40 34)" }) +
      el("g", {}, path("M96,20 q-16,10 -30,30", "#fff", 0) +
        line(104, 14, 82, 36, "#fff6c9", 1.2, 0.85) + disc(106, 12, 2.2, "#fff6c9")) +
      twinkle(66, 62, 3.4, "#dfe8ff") + twinkle(24, 70, 2.4, "#fff") + twinkle(102, 66, 2, "#ffd6ec") +
      el("g", { transform: "translate(52,68) rotate(-8)" },
        path("M0,0 q10,-5 22,0 q-10,5 -22,0 Z", "#cfd6e6") +
        rect(6, -6, 10, 5, "#7fb2ff", { rx: 2 }) + poly("22,0 30,-4 30,4", "#9aa0b4"));
  };

  V.rooftops = function () {
    var g = vgrad([[0, "#8fc4ff"], [0.55, "#ffd9c2"], [1, "#ffeede"]]);
    var roofs = "";
    [[4, 58, 22, "#c0552f"], [28, 64, 18, "#8f3f24"], [48, 54, 24, "#a34a2c"],
     [74, 62, 20, "#c0552f"], [96, 56, 24, "#8f3f24"]].forEach(function (r) {
      roofs += rect(r[0], r[1], r[2], 90 - r[1], "#e8d3b0") +
        poly((r[0] - 2) + "," + r[1] + " " + (r[0] + r[2] / 2) + "," + (r[1] - 9) + " " + (r[0] + r[2] + 2) + "," + r[1], r[3]) +
        rect(r[0] + r[2] / 2 - 2, r[1] + 6, 4, 5, "#7fb2ff", { rx: 0.6 }) +
        rect(r[0] + r[2] - 6, r[1] - 8, 3, 6, "#9c8672");
    });
    return defs(g.def) + rect(0, 0, 120, 90, "url(#" + g.id + ")") +
      disc(90, 24, 9, "#ffb15c", 0.9) + cloud(26, 18, 0.9, "#fff", 0.85) +
      ridge([[36, 46], [86, 44], [120, 48]], 46, "#b9a6c4", 0.6) +
      roofs +
      el("g", { opacity: 0.85 },
        line(4, 52, 116, 46, "#8a7f96", 0.4) +
        rect(20, 47, 4, 5, "#ff9ad5") + rect(40, 46, 4, 5, "#ffe27a") + rect(64, 45, 4, 5, "#8fd8ff")) +
      bird(30, 30, 2.2) + bird(46, 24, 1.7) + bird(70, 32, 1.5);
  };

  /* =========================================================
     WALL AND FLOOR TEXTURE — CSS, because the join between them
     has to land on 55% exactly whatever shape the screen is.
     ========================================================= */
  var WALL_TEX = {
    brick: function (a, b) {
      return "repeating-linear-gradient(0deg, " + shade(a, -12, 0.35) + " 0 1px, transparent 1px 13px)," +
             "repeating-linear-gradient(90deg, " + shade(a, -12, 0.28) + " 0 1px, transparent 1px 26px)";
    },
    plank: function (a) {
      return "repeating-linear-gradient(90deg, " + shade(a, -14, 0.35) + " 0 1px, transparent 1px 20px)," +
             "repeating-linear-gradient(0deg, " + shade(a, -10, 0.18) + " 0 1px, transparent 1px 9px)";
    },
    stripe: function (a) {
      return "repeating-linear-gradient(90deg, " + shade(a, -10, 0.4) + " 0 9px, transparent 9px 22px)";
    },
    diag: function (a) {
      return "repeating-linear-gradient(45deg, " + shade(a, -12, 0.3) + " 0 6px, transparent 6px 16px)";
    },
    facet: function (a) {
      return "repeating-linear-gradient(60deg, " + shade(a, 30, 0.4) + " 0 2px, transparent 2px 18px)," +
             "repeating-linear-gradient(-60deg, " + shade(a, -14, 0.22) + " 0 2px, transparent 2px 22px)";
    },
    weave: function (a) {
      return "repeating-linear-gradient(0deg, " + shade(a, -10, 0.22) + " 0 2px, transparent 2px 5px)," +
             "repeating-linear-gradient(90deg, " + shade(a, -10, 0.18) + " 0 2px, transparent 2px 5px)";
    },
    starry: function (a) {
      return "radial-gradient(circle at 14% 22%, rgba(255,255,255,0.85) 0 1px, transparent 1.4px)," +
             "radial-gradient(circle at 62% 12%, rgba(255,255,255,0.7) 0 1px, transparent 1.4px)," +
             "radial-gradient(circle at 34% 46%, rgba(255,255,255,0.6) 0 1px, transparent 1.4px)," +
             "radial-gradient(circle at 84% 36%, rgba(255,255,255,0.75) 0 1px, transparent 1.4px)," +
             "radial-gradient(circle at 46% 74%, rgba(255,255,255,0.5) 0 1px, transparent 1.4px)";
    },
    dust: function (a) {
      return "radial-gradient(circle at 20% 30%, " + shade(a, -18, 0.3) + " 0 3px, transparent 4px)," +
             "radial-gradient(circle at 70% 60%, " + shade(a, -18, 0.24) + " 0 4px, transparent 5px)," +
             "radial-gradient(circle at 45% 15%, " + shade(a, -18, 0.2) + " 0 2px, transparent 3px)";
    },
    plain: function (a) {
      return "linear-gradient(90deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.05) 100%)";
    }
  };

  var FLOOR_TEX = {
    board: function (a) {
      return "repeating-linear-gradient(90deg, " + shade(a, -22, 0.45) + " 0 1.5px, transparent 1.5px 26px)," +
             "repeating-linear-gradient(0deg, " + shade(a, -14, 0.22) + " 0 1px, transparent 1px 14px)";
    },
    check: function (a) {
      return "repeating-linear-gradient(45deg, " + shade(a, -20, 0.4) + " 0 14px, transparent 14px 28px)," +
             "repeating-linear-gradient(-45deg, " + shade(a, -20, 0.4) + " 0 14px, transparent 14px 28px)";
    },
    slab: function (a) {
      return "repeating-linear-gradient(0deg, " + shade(a, -22, 0.4) + " 0 1.5px, transparent 1.5px 16px)," +
             "repeating-linear-gradient(90deg, " + shade(a, -22, 0.35) + " 0 1.5px, transparent 1.5px 30px)";
    },
    ripple: function (a) {
      return "repeating-linear-gradient(0deg, rgba(255,255,255,0.35) 0 1.5px, transparent 1.5px 12px)";
    },
    speck: function (a) {
      return "radial-gradient(circle at 18% 30%, " + shade(a, -22, 0.4) + " 0 1.4px, transparent 2px)," +
             "radial-gradient(circle at 62% 62%, " + shade(a, -22, 0.35) + " 0 1.6px, transparent 2.2px)," +
             "radial-gradient(circle at 82% 24%, " + shade(a, -22, 0.3) + " 0 1.2px, transparent 1.8px)," +
             "radial-gradient(circle at 38% 82%, " + shade(a, -22, 0.3) + " 0 1.4px, transparent 2px)";
    },
    fluff: function (a) {
      return "radial-gradient(circle at 25% 35%, rgba(255,255,255,0.6) 0 8px, transparent 12px)," +
             "radial-gradient(circle at 70% 65%, rgba(255,255,255,0.5) 0 10px, transparent 15px)";
    },
    starrys: function (a) {
      return "radial-gradient(circle at 22% 34%, rgba(255,255,255,0.9) 0 1px, transparent 1.6px)," +
             "radial-gradient(circle at 66% 22%, rgba(255,255,255,0.8) 0 1px, transparent 1.6px)," +
             "radial-gradient(circle at 44% 70%, rgba(255,255,255,0.7) 0 1px, transparent 1.6px)," +
             "radial-gradient(circle at 86% 58%, rgba(255,255,255,0.65) 0 1px, transparent 1.6px)";
    },
    plain: function () { return "linear-gradient(0deg, rgba(0,0,0,0.10), rgba(0,0,0,0) 60%)"; }
  };

  /* Darken or lighten a hex colour and hand it back as rgba, so a
     texture always suits the paint it is drawn on. */
  function shade(hex, amount, alpha) {
    var h = String(hex || "#888888").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    return "rgba(" + r + "," + g + "," + b + "," + (alpha === undefined ? 1 : alpha) + ")";
  }

  /* =========================================================
     PUTTING A ROOM TOGETHER
     ========================================================= */

  /* The window's shape follows the house, which is most of why two
     homes with the same wallpaper still feel different. */
  function frameFor(house) {
    if (!house) return "sash";
    if (house.world === "Space") return "port";
    if (house.id === "palace" || house.id === "tower" || house.id === "dragon" ||
        house.id === "marscastle" || house.id === "temple" || house.id === "icepalace") return "arch";
    if (house.id === "reef" || house.id === "shipwreck" || house.id === "lighthouse") return "round";
    if (house.world === "The Sky" || house.id === "observatory") return "wide";
    if (house.id === "nest" || house.id === "burrow" || house.id === "mushroom" ||
        house.id === "treehouse" || house.id === "lilypad") return "hole";
    return "sash";
  }

  /* The painting itself, at whatever size the frame gives it. */
  function viewSvg(viewId) {
    var paint = V[viewId] || V.windowsun;
    return '<svg class="view-art" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" ' +
      'aria-hidden="true" focusable="false">' + paint() + "</svg>";
  }

  /* =========================================================
     THE PANORAMAS — the places you go to that are not home.
     Drawn in a 240 x 90 box. Keep the centre clear and put key
     landmarks to either side, where the pet won't hide them.
     ========================================================= */
  var P = {};

  // A little variation for each blade of grass and each roof tile. Keep
  // each patch deterministic so the landscape doesn't move between turns.
  function scatter(n, seed, paint) {
    function roll() {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    var out = "";
    for (var i = 0; i < n; i++) out += paint(i, roll);
    return out;
  }
  function at(x, y, s, art, angle) {
    return el("g", { transform: "translate(" + x + " " + y + ") scale(" + s + ") rotate(" + (angle || 0) + ")" }, art);
  }
  function oval(x, y, rx, ry, c, opacity) {
    return el("ellipse", { cx: x, cy: y, rx: rx, ry: ry, fill: c, opacity: opacity });
  }
  function wash(a, b, draw) {
    var grad = vgrad([[0, a], [1, b]]);
    return defs(grad.def) + draw("url(#" + grad.id + ")");
  }
  function hill(d, a, b) {
    return wash(a, b, function (fill) { return path(d + " L240 90 H0Z", fill); });
  }
  function sunshine() {
    var ice = season() === "winter", fall = season() === "autumn";
    var fir = [repeatArt(pine(0, 0, 1, "#54b296")), repeatArt(pine(0, 0, 1, "#44a68a"))];
    return wash("#57bef3", "#fff8c9", function (fill) { return rect(0, 0, 240, 58, fill); }) +
      glow(157, 17, 48, "#ffffef", 0.95) + disc(157, 17, 8, "#fffde5") +
      [[34, 24, 1.6], [87, 16, 1.2], [149, 28, 1], [207, 18, 1.8]].map(function (p) {
        return at(p[0], p[1], p[2], path("M-20 0Q-20-3-14-3Q-11-9-7-7C-4-16 7-14 7-7Q13-8 14-4Q19-4 21 0Z", "#fffffa", 0.88) +
          oval(7, 2, 12, 0.7, "#fff", 0.7));
      }).join("") +
      hill("M0 40Q23 30 38 39Q64 20 93 41Q113 30 144 42Q177 21 194 34Q215 21 240 30", "#7cbeca", "#b3e5c2") +
      hill("M0 50Q32 32 75 45T150 46Q207 28 240 46", ice ? "#79aac7" : fall ? "#ec8f52" : "#57b994", ice ? "#bce2fe" : "#baea8b") +
      scatter(60, 1123, function (i, rand) {
        return fir[i % 2](i * 4.3, 53 + 3 * Math.sin(i / 5), 0.4 + rand() * 0.84);
      }) + hill("M0 49Q25 42 72 51T164 48Q197 41 240 49", ice ? "#fcffff" : fall ? "#ffc54c" : "#bfec70", ice ? "#98c9ed" : fall ? "#da6a32" : "#4dae69") +
      bird(112, 22, 1.5, "#427a98") + bird(119, 18, 1, "#427a98") + bird(125, 22, 0.8, "#427a98");
  }
  // Scalloped foliage in three values, lit along the upper edge.
  function bough(x, y, scale, dark) {
    var inks = dark ? ["#141942", "#1a2953", "#293b6a", "#3e5590"] : ["#166260", "#238561", "#76be4c", "#c6e863"];
    var time = season();
    if (time === "autumn") inks = dark ? ["#381942","#693454","#b7484d","#f49158"] : ["#8e3133","#d95424","#fd911b","#ffe061"];
    if (time === "spring") inks = dark ? ["#322659","#624380","#ad78c6","#f1bdec"] : ["#8d345f","#de6080","#ffb0c6","#fff5e9"];
    if (time === "winter") inks = dark ? ["#172344","#293260","#6674ab","#a4beff"] : ["#215679","#347f91","#b8ddfa","#fffef8"];
    var leaves = path("M-17 0Q-20-9-11-9Q-8-18 1-14Q12-17 15-7Q23-5 18 3Q12 13 2 10Q-8 16-17 0", inks[0]);
    leaves += scatter(14, 51, function (i, rand) {
      var x = rand() * 32 - 16, y = rand() * 10 - 8 + x * x * 0.017;
      return disc(x, y, 4 + rand() * 4, inks[1]) + disc(x, y - 3, 3.8 + rand(), inks[2]);
    });
    return at(x, y, scale, leaves + scatter(19, 20, function (i, rand) {
      var x = rand() * 34 - 17, y = rand() * 13 - 12 + x * x * 0.016;
      return at(Math.round(x), Math.round(y), 1, oval(0, 0, 1.45, 0.55, i % 3 ? inks[3] : inks[0], 0.64), rand() * 100 - 50);
    }));
  }
  // Store detailed, repeated objects once per illustration. References
  // stay local to their SVG, even when the house shop shows many views.
  function repeatArt(art) {
    var id = "cpm" + (++gradN);
    var definition = defs(el("g", { id: id }, art));
    return function (x, y, scale) {
      var result = definition + at(x, y, scale, el("use", { href: "#" + id }));
      definition = "";
      return result;
    };
  }
  // Winter reveals the smaller forks of the trees framing the scene.
  function winterBranches(dark) {
    var bark = dark ? "#292041" : "#714a53", snow = dark ? "#a2b7ec" : "#f7ffff";
    var fork = path("M12 42Q25 31 42 30L50 26L45 28L48 21L43 28L31 31L37 17L48 14L59 6L46 12L39 12L43-3H39L34 11L23 24L26 36Z", bark) +
      path("M9 31L-2 23L2 27L9 37M22 24L29 2L29 11L36 7L28 14M48 14L57 13L61 9L55 12", bark) +
      path("M23 33Q29 28 41 27L44 29L35 30L28 32ZM35 15L41 10L47 11L59 6L49 13Z", snow) +
      el("path", { d: "M43 12L47 4L52 2M47 4L46 0M55 9L64 4L65 0M58 7L66 7M42 30L53 27L56 23M53 27L58 26M40 29L41 23L39 21M41 23L44 20M29 8L25 3", fill:"none", stroke:bark, "stroke-width":.56 });
    return fork + pine(8, 72, 4.3, dark ? "#253867" : "#207076", dark) +
      pine(23, 74, 3.4, dark ? "#192951" : "#125767", dark);
  }
  function woods(dark) {
    var foliage = repeatArt(bough(0, 0, 1, dark));
    function edge(t) {
      var bark = dark ? "#181535" : "#734652";
      var crown = season() === "winter" ? winterBranches(dark) :
        foliage(4, 21, 1.25) + foliage(29, 3, 1.3) + foliage(10, 0, 1.6);
      return path("M-4 80Q6 46 4 30L-6 9L0 0H24Q14 11 15 37Q21 30 28 18L37 14Q31 33 16 43Q16 72 24 82Z", bark) +
        path("M11 15Q8 58 15 74Q14 42 12 40L27 26Q20 33 13 36L16 5", dark ? "#293156" : "#ae6041") +
        crown + foliage(25, 69, t) + foliage(-1, 77, 1.1);
    }
    return edge(0.7) + el("g", { transform: "translate(240 0) scale(-1 1)" }, edge(0.94));
  }
  function meadow() {
    var ice = season() === "winter", fall = season() === "autumn";
    return hill("M0 56Q76 65 132 59T240 60", ice ? "#fffff5" : fall ? "#ffdc69" : "#d5f267",
      ice ? "#98c4ec" : fall ? "#d98037" : "#52ae51") +
      path("M97 58Q135 59 120 67T144 90H90Q78 78 106 67T97 58", "#ffdd88") +
      scatter(100, 55, function (i, rand) {
        var x = rand() * 240, y = 61 + rand() * 27;
        return at(Math.round(x), Math.round(y), 0.3 + (y - 61) / 40,
          ice ? oval(0, 0, 2, .38, "#fff") : x < 90 || x > 140 ? path("M0 0Q0-2-2-3Q0-3 1-1L3-4V0Z", i % 2 ? "#276e45" : "#ffff9b", 0.5) :
          oval(0, 0, 1.5, 0.48, "#fff9c5", 0.6));
      });
  }
  function flowers(dark) {
    var time = season();
    return [0, 1].map(function (right) {
      var greens = dark ? ["#181635", "#26215d", "#393678", "#475593"] : ["#0c6056", "#278746", "#75c83f", "#c4df37"];
      if (time === "winter") greens = dark ? ["#191c48","#29376b","#5558a0","#7f96d1"] : ["#356295","#478fb1","#8ccadb","#d6f5fb"];
      if (time === "autumn") greens = dark ? ["#471f41","#733546","#a63d33","#eb8349"] : ["#783330","#cd5925","#fb9626","#fedb59"];
      var blooms = dark ? ["#8a8bff", "#c9a8ff", "#83edff"] : ["#fffdec", "#ff6484", "#ffc434"];
      return el("g", { transform: right ? "translate(240 0) scale(-1 1)" : null },
        path("M0 72Q46 78 85 90H0Z", greens[0]) +
        scatter(60, right + 8, function (i, rand) {
          var x = rand() * 87, y = 76 + rand() * 14 + x * 0.13;
          return at(Math.round(x), Math.round(y), 0.6 + rand() * 0.65,
            path("M0 0Q-5-1-6-7Q-1-6 0 0", greens[i % 4]), rand() * 133 - 26);
        }) + scatter(12, right + 12, function (i, rand) {
          var x = rand() * 75, y = 71 + rand() * 17 + x * 0.17;
          if (time === "winter") return disc(x, y, 1.2, dark ? "#9cc5f9" : "#f83f56") + disc(x-.35, y-.4, .47, "#fff");
          return at(Math.round(x), Math.round(y), 0.5 + rand() * 0.7,
            el("g", { fill: blooms[i % 3] }, disc(-1, -0.6, 1.1) + disc(0, -1.4, 1.1) +
              disc(1.1, -0.2, 1.1) + disc(-0.7, 1, 1.1) + disc(0.8, 1, 1.1)) + disc(0, 0, 0.8, i % 3===2 ? "#d55631" : "#ffd841"));
        }));
    }).join("");
  }
  function fence() {
    return [0, 156].map(function (x) {
      return at(x, 63, 1, rect(0, -5, 83, 2, "#b96935") + rect(0, -10, 83, 2, "#f3ac50") +
        scatter(8, 2, function (i) {
          return at(i * 11, 0, 1, path("M0 0V-12L1.5-14L3-12V0Z", "#ffce84") + rect(2, -12, 1, 12, "#b06a45") + disc(1, -9, 0.5, "#916554"));
        }));
    }).join("");
  }
  function farmstead() {
    var barn = oval(5, 0, 29, 2, "#439452", 0.65) +
      rect(12, -31, 12, 30, "#d5cdd5", { rx: 2 }) + rect(14, -31, 5, 30, "#fff2de") +
      path("M11-29Q18-44 25-29Z", "#626790") + rect(11, -30, 14, 2, "#484876") +
      path("M-15 0V-17L-10-26L0-30L10-26L15-17V0Z", "#ed5142") +
      scatter(9, 3, function (i) { return rect(-13 + i * 3, -18, 0.8, 18, "#d53f40"); }) +
      path("M0-30L10-26L15-17V0H23V-17L18-26L8-30Z", "#ab3544") +
      path("M-16-17L-11-26L0-31L11-26L16-17H25L19-28L8-32H0L-12-27L-18-17Z", "#45456b") +
      el("path", { d: "M-17-17L-11-27L0-31L11-27L17-17", stroke: "#fff8df", "stroke-width":1.5, fill: "none" }) +
      rect(-8, -14, 16, 14, "#fff9dd") + rect(-6.5, -13, 13, 13, "#bd3043") + rect(-0.6, -13, 1.2, 13, "#fff9dd") +
      line(-6, -12, 6, 0, "#fff9dd") + line(6, -12, -6, 0, "#fff9dd") + disc(0, -22, 4, "#fff9dd") + disc(0, -22, 2.6, "#433854") +
      line(-3, -22, 3, -22, "#fff9dd", 0.7) + line(0, -25, 0, -19, "#fff9dd", 0.7);
    return at(172, 56, 1, barn) + windmill(63, 54, 0.9);
  }
  function windmill(x, y, scale) {
    var mill = path("M-10 0L-6-25H6L10 0Z", "#fff7dc") + path("M0 0L2-24H6L10 0Z", "#e7ab79") +
      path("M-9-24Q0-44 9-24Z", "#ce4a41") + rect(-2, -10, 4, 10, "#694254", {rx: 2}) +
      at(0, -24, 1, scatter(4, 5, function (i) {
        return at(0, 0, 1, line(0, 0, 0, -20, "#845050", 1.1) + rect(0.5, -20, 4, 14, "#fffbe9")+
          line(4.5, -19, 4.5, -6, "#a05a44", 0.6) + line(0, -14, 4, -14, "#ce996c", 0.7), 90 * i + 34);
      }) + disc(0, 0, 2.2, "#c1583b") + disc(0, 0, 1, "#ffdf88"));
    return at(x, y, scale, mill);
  }
  P.farm = function () {
    var berries = scatter(8, 33, function (i, rand) {
      return at(i < 4 ? 33 + i * 14 : 149 + (i - 4) * 14, 65 + Math.round(8 * rand()), 0.85 + rand() * 0.5,
        oval(0, 6, 6, 1.5, "#438547", 0.5) + path("M0 6Q-9 5-9-2Q-4-2 0 3Q4-2 9-2Q9 5 0 6", "#328746") + path("M0-2C8-6 6 4 0 6C-6 4-8-6 0-2", "#e62a48") +
        oval(-2, 0, 1, 1.4, "#ff8591") + path("M0-1Q-8-2-5-4L-1-3L0-6L1-3L5-4Q4-2 0-1", "#278044") +
        disc(-2, 2, 0.4, "#ffe996") + disc(1, 3, 0.4, "#ffe996") + disc(3, 0, 0.4, "#ffe996"), i % 2 ? -15 : 15);
    });
    return sunshine() + farmstead() + meadow() + fence() + berries + woods() + flowers();
  };

  function lamp(x, y, scale) {
    return at(x, y, scale, oval(0, 0, 8, 1.4, "#281837", 0.28) + rect(-1, -34, 2, 33, "#49324b") +
      path("M-3 0L-1-9H1L3 0ZM-3-24L-5-35H5L3-24ZM-6-35L0-40L6-35Z", "#312444") +
      path("M-2-25L-4-34H4L2-25Z", "#ffdf71") + disc(0, -40, 1, "#e59451") +
      glow(0, -31, 24, "#ff8b3a", 0.45) + glow(0, -31, 10, "#ffe062", 0.84) + twinkle(0, -30, 4, "#fffcd4"));
  }
  function twilight() {
    var fir = [repeatArt(pine(0, 0, 1, "#282660", true)), repeatArt(pine(0, 0, 1, "#202359", true))];
    return wash("#19194b", "#aa87f9", function (fill) { return rect(0, 0, 240, 65, fill); }) +
      starfield(100, 240, 45, "#e5f3ff", 61) + twinkle(75, 23, 2.4) + twinkle(111, 8, 2) +
      glow(153, 16, 35, "#9fe3ff", 0.76) + glow(153, 16, 18, "#ffffde", 0.78) +
      path("M150 5A11 11 0 1 0 164 17Q151 21 150 5", "#fffce1") +
      hill("M0 47L44 28L69 46L102 33L140 42L155 32L193 45L211 31L240 37", "#504897", "#91a2fc") +
      hill("M0 44Q46 57 120 45T240 48", "#30397e", "#7b77ca") +
      scatter(61, 70, function (i, rand) {
        return fir[i % 2](i * 4, 58 + 3 * Math.sin(i / 4), 1 + rand() * 1.8);
      }) + hill("M0 50Q100 63 170 50Q210 46 240 58", "#3a4882", "#14163a");
  }
  function fireflies() {
    return scatter(24, 19, function (i, rand) {
      var x = Math.round(rand() * 240), y = Math.round(47 + 38 * rand());
      return glow(x, y, 4, "#ffd269", 0.57) + disc(x, y, rand() * 0.55 + 0.35, "#fffdbd");
    });
  }
  P.well = function () {
    // The well sits to the side so that the pet never hides the bucket.
    var stones = scatter(3, 1, function (r) {
      return at(0, -5 * r, 1, scatter(6, 1, function (i) {
        return rect(i * 7 - 21 + (r % 2 ? -1 : 0), -4.6, 6.7, 4.3,
          ["#776eb1", "#7860a2", "#65598f", "#514580"][(i + r) % 4], {rx: 1});
      }));
    });
    var well = oval(0, 0, 28, 3, "#181837", 0.65) +
      rect(-18, -42, 3, 32, "#482f53") + rect(15, -42, 3, 32, "#482f53") +
      rect(-19, -30, 38, 2, "#af726b") + rect(-5, -31, 10, 4, "#ebb778", {rx: 2}) +
      line(0, -30, 0, -19, "#e6ceaf", 0.75) + path("M-5-21H5L4-15H-4Z", "#9b5b62") + line(-5, -21, 5, -21, "#ffb175") +
      path("M-25-36L0-52L25-36Z", "#594f9a") + path("M-14-38L0-47L14-38Z", "#403675") +
      line(0, -52, -25, -36, "#9eacff", 2) + line(0, -52, 25, -36, "#d9d9ff", 2) +
      rect(-25, -37, 50, 2.4, "#342b5a", {rx: 1}) + twinkle(0, -41, 3, "#ffe995") +
      rect(-21, -14, 42, 14, "#392f67") + stones + rect(-22, -16, 44, 3, "#b9b7f8", {rx: 1}) +
      rect(-21, -16, 42, 1, "#eff7ff", {rx: 0.5}) + glow(0, -17, 18, "#5beefa", 0.73) +
      twinkle(-8, -24, 1.8) + twinkle(8, -28, 1.3);
    var books = scatter(4, 21, function (i) {
      return at(i % 2, -3 * i, 1, rect(-8, -3, 16, 3, ["#ff8166", "#6dacdb", "#ee9acc", "#ffc052"][i], {rx: 0.8}) +
        rect(-7, -2.25, 13, 1.5, "#ffdbb2", {rx: 0.5}));
    });
    return twilight() + oval(156, 74, 35, 5, "#8479cb", 0.26) +
      scatter(45, 55, function (i, rand) {
        return oval(Math.round(rand() * 240), 64 + Math.round(rand() * 25), 3 + rand() * 5, 1.5, "#6e70b0", 0.45);
      }) + woods(true) + at(62, 75, 1, well) + at(168, 73, 1, books) + lamp(182, 72, 1.35) +
      glow(179, 66, 28, "#ffc570", 0.38) + flowers(true) + fireflies();
  };

  // A stepped cliff with a foaming waterfall and lily pads in the spray.
  P.pool = function () {
    var rainbow = ["#ff637a", "#ffac45", "#fff651", "#51ef98", "#479dff", "#9774ff"].map(function (c, i) {
      return el("path", {d: "M62 68A58 58 0 0 1 178 68", stroke: c, fill: "none", opacity: 0.87,
        "stroke-width":3.1, transform: "translate(0 "+i * 3+")"});
    }).join("");
    var cliff = path("M0 19L34 23L37 31L63 34L69 64H0Z", "#566b9d") +
      path("M0 19L34 23L29 49L0 55ZM37 31L63 34L49 54L35 50Z", "#859ac2") +
      bough(21, 20, 1.05) + bough(41, 32, 0.6) +
      path("M25 29Q43 28 56 32T60 66H28Q42 34 25 29Z", "#7ceaff") +
      path("M33 30Q50 29 49 66H36Q43 34 33 30M47 32Q58 33 57 56Q55 35 47 32", "#ffffff", 0.84) +
      glow(47, 63, 20, "#fff", 0.83);
    var foam = scatter(35, 98, function (i, rand) {
      return disc(25 + Math.round(rand() * 43), 64 - Math.round(rand() * (i % 2?12: 4)), rand() * 3.4 + 0.5, "#fff", 0.7);
    });
    var water = hill("M0 61Q75 55 120 60T240 54", "#50ecd8", "#2396d8") +
      scatter(83, 15, function (i, rand) {
        return oval(Math.round(rand() * 240), 61 + Math.round(rand() * 29), rand() * 7 + 1, rand() * 0.55 + 0.1, i % 3 ? "#efffff" : "#1374bd", 0.6);
      });
    var lilies = [[68, 74, 1], [46, 82, 0.72], [165, 83, 0.73], [184, 69, 1.15], [202, 74, 0.65]].map(function (p) {
      return at(p[0], p[1], p[2], oval(0, 1, 11, 3.5, "#008f96", 0.75)+
        path("M10 0A10 3.3 0 1 1 8-2L0 0Z", "#8acc42") +
        path("M0 0Q-7 0-7-5L-3-4Q-2-7 0-9Q2-7 3-4L7-5Q7 0 0 0", "#ff8dbf") +
        path("M0 0Q-4-2-1-7Q3-2 0 0", "#ffeae2"));
    }).join("");
    return sunshine() + rainbow + water + cliff + foam + woods() + lilies +
      twinkle(87, 63, 2.3) + twinkle(155, 76, 2.8) + twinkle(175, 61, 1.7) + flowers();
  };

  function pennants() {
    var d = "M0 2Q60 28 120 5Q180 28 240 2";
    return el("path", {d: d, stroke: "#8b545a", fill: "none", "stroke-width":0.7}) +
      scatter(22, 2, function (i) {
        var x = i * 11 + 4.5, t = Math.min(x, 240 - x) / 120;
        return at(x, 2 + 52 * t - 49 * t * t, 1, path("M-4 0H4L0 8Z", ["#ff4060", "#ffb723", "#31bfa2", "#657dea", "#fa6297"][i % 5]) +
          path("M-4 0H4L0 3Z", "#fff", 0.19), 22 - 45 * t + (x>120 ? 90 * t - 44 : 0));
      });
  }
  function booth(x, y, color, goods) {
    var awning = scatter(9, 1, function (i) {
      var c = i % 2 ? "#fff9e4" : color;
      return at(i * 6 - 27, -32, 1, rect(0, 0, 6.05, 8, c) + path("M0 8H6V10A3 3 0 0 1 0 10Z", c) +
        path("M0 8H6V10A3 3 0 0 1 0 10Z", "#652448", 0.2));
    });
    return at(x, y, 1, oval(0, 0, 31, 3, "#93474b", 0.55) + rect(-23, -28, 46, 20, "#71364d") +
      rect(-24, -27, 2.5, 27, "#79393b") + rect(21.5, -27, 2.5, 27, "#79393b") +
      rect(-22, -11, 44, 11, "#d57538") + scatter(8, 1, function (i) {
        return rect(-21.5 + i * 5.4, -10, 4.9, 9, "#f3a858", {rx: 0.6});
      }) + goods + rect(-25, -12, 50, 2.6, "#ffe2a2", {rx: 0.6}) + rect(-26, -33, 52, 2, "#704353", {rx: 1}) + awning);
  }
  P.market = function () {
    function cafe(x, y, roof) {
      return at(x, y, 1, rect(-30, 0, 60, 40, "#ffd393") + rect(-30, 0, 60, 4, "#ee9962") +
        rect(15, -13, 6, 10, "#bd5c3e") + path("M-35 1L0-14L35 1Z", roof) +
        path("M-34 0L0-15L34 0L0-10Z", "#ffaf65") + disc(0, -5, 2.7, "#fff0c9") + disc(0, -5, 1.8, "#83404e") +
        scatter(4, 1, function (i) {
          return at(14 * i - 21, 7, 1, rect(-5, -1, 10, 14, "#fff1bc", {rx: 4}) + rect(-4, 0, 8, 12, "#7699be", {rx: 4}) +
            line(-4, 5, 4, 5, "#ffe9b2", 0.7) + line(0, 0, 0, 11, "#ffe9b2", 0.7) + rect(-6, 11, 12, 2, roof));
        }));
    }
    var fruit = scatter(15, 8, function (i) {
      var j = i % 5;
      return at(-16 + j * 8 + (i % 2) * 2, -14 - Math.floor(i / 5) * 2.9, 1,
        disc(0, 0, 2.9, ["#f0433c", "#ff9842", "#b9df38", "#ffd927", "#e659a4"][j]) +
        disc(-1, -1, 0.9, "#fff", 0.55) + oval(1, -3, 1.4, 0.65, "#62b63e"));
    });
    var jars = scatter(5, 1, function (i) {
      return at(-16 + i * 8, -12, 1, rect(-3, -10, 6, 10, "#ffe4d7", {rx: 1.5}) +
        rect(-2.6, -8, 5.2, 8, ["#ffba14", "#c791ff", "#ed5684", "#74d6ed", "#59d897"][i], {rx: 1}) +
        rect(-3, -10, 6, 1.6, "#bf8053", {rx: 0.5}) + twinkle(0, -4, 2.4, "#fff"));
    });
    var plaza = wash("#ed985b", "#ffd295", function (c) { return rect(0, 64, 240, 26, c);}) +
      scatter(48, 1, function (i) {
        return rect((i % 16) * 16 - (Math.floor(i / 16) % 2 ? 8: 0), 69 + Math.floor(i / 16) * 7, 14, 5, "#ffebaf", {opacity: 0.45, rx: 2});
      });
    return sunshine() + cafe(70, 35, "#f36846") + cafe(168, 36, "#bd4560") +
      cafe(19, 27, "#d5423a") + cafe(223, 27, "#bd4560") + plaza + pennants() +
      booth(48, 77, "#e8384f", fruit) + booth(192, 77, "#05ac98", jars) +
      lamp(83, 73, 1.15) + lamp(157, 73, 1.15) + bough(6, 70, 0.9) + bough(234, 70, 0.9) + flowers();
  };

  function pennon(x, y, color) {
    return at(x, y, 1, line(0, 0, 0, -28, "#443456", 1.2) +
      path("M0-27Q7-31 16-26L12-22L16-16Q7-20 0-15Z", color) +
      path("M0-20Q8-23 14-18L16-16Q7-20 0-15Z", "#52235b", 0.22) +
      twinkle(6, -22, 3, "#fff1c2") + disc(0, -28, 1.5, "#ffc33b"));
  }
  P.arena = function () {
    var sky = wash("#724d9e", "#ff9562", function (fill) { return rect(0, 0, 240, 50, fill); }) +
      starfield(42, 240, 28, "#fff", 13) + glow(146, 33, 60, "#ffb943", 0.85) + disc(146, 32, 10, "#fff2bf") +
      hill("M0 41Q36 34 71 39T160 38Q216 31 240 41", "#bd4554", "#602953");
    // Layers of furballs cheering on the two teams.
    var seats = scatter(3, 1, function (row) {
      var crowd = scatter(25, 44 + row, function (i, rand) {
        var x = 10 * i + (row % 2) * 4, y = 50 + row * 10 - 6 * Math.sin(x * Math.PI / 240);
        var c = ["#689dff", "#65d8e6", "#ff5988", "#ffba3f", "#be89e9", "#ff9164"][Math.floor(rand() * 6)];
        var ears = i % 3 === 0 ? path("M-4-3L-4-10L0-7L4-10V-3", c) :
          i % 3 === 1 ? disc(-3, -6, 1.8, c) + disc(3, -6, 1.8, c) : "";
        return at(x, y, 1, ears + disc(0, -3, 4.5, c) + disc(-1.6, -4, 0.8, "#362851") + disc(1.6, -4, 0.8, "#362851") +
          path("M-1-3H1Q0-1-1-3", "#6b3564") + oval(0, -0.8, 2.8, 1.6, "#fff", 0.35), rand() * 24 - 12);
      });
      return crowd + at(0, 50 + 10 * row, 1, path("M0 0Q120-12 240 0V8Q120-4 0 8Z", "#663354") +
        path("M0 0Q120-12 240 0V2Q120-10 0 2Z", "#ffbd69"));
    });
    var ring = oval(120, 86, 144, 19, "#c06a58") + oval(120, 86, 128, 17, "#ffcb80") +
      oval(120, 86, 105, 13, "#fff1aa") + oval(120, 86, 100, 12, "#f8b460");
    var flame = path("M0 0Q-9-2-4-11Q-2-7-2-9T0-18Q0-15 4-10Q9-3 0 0", "#ff7231") +
      path("M0 0Q-5-2-2-8L0-5L1-10Q5-2 0 0", "#fff8ad") + glow(0, -6, 18, "#ff9d21", 0.65) +
      path("M-5 0H5L2 6V27H-2V6Z", "#542447") + rect(-6, -1, 12, 2, "#ffa636", {rx: 1}) + rect(-3, 6, 6, 2, "#ffa636");
    return sky + pennon(48, 41, "#ef3251") + pennon(181, 40, "#4385e8") + seats + ring +
      scatter(18, 691, function (i, rand) {
        return at(Math.round(rand() * 240), Math.round(rand() * 35), 1, rect(0, 0, 1.4, 3, ["#ffbf38", "#69deed", "#ff5c91"][i % 3]), rand() * 140);
      }) + at(17, 49, 1.2, flame) + at(223, 49, 1.2, flame) +
      poly("30,0 62,0 130,85 96,85", "#fff4b9", 0.17) + poly("178,0 210,0 144,85 110,85", "#fff4b9", 0.17);
  };

  P.tower = function () {
    var keep = tower(0, 0, 22, 50, "#262051", "#644aa0") + path("M-15-52L0-81L15-52Z", "#151336") +
      path("M0-81L15-52H4Z", "#443383") + rect(-14, -53, 28, 3, "#8762cb") +
      scatter(4, 2, function (i) {
        return rect(-2.4, -45 + i * 10, 4.8, 7, "#d19fff", {rx: 2}) + glow(0, -41 + i * 10, 8, "#a440fa", 0.8);
      });
    return twilight() + at(43, 68, 0.56, keep) + at(76, 70, 0.65, keep) + at(58, 80, 0.96, keep) +
      el("g", { opacity: 0.8 }, bird(100, 21, 2, "#100e32") + bird(113, 12, 1.6, "#100e32") + bird(103, 15, 1.3, "#100e32")) +
      hill("M0 57Q63 52 93 71T240 66", "#252051", "#140f2d") + woods(true) +
      glow(180, 52, 33, "#a883ff", 0.43) + flowers(true);
  };

  /* Your Stall: the inside of your own little shop — striped wallpaper,
     shelves of real goods (jars, tins, a hat, a plant, books), a wooden
     counter with a bell and a cash tin, a scalloped awning over the
     window and a sign that says it is yours. */
  P.stall = function () {
    var g = vgrad([[0, "#f3a970"], [1, "#ffefc9"]]);
    var paper = "";
    for (var i = 0; i < 20; i++) paper += rect(i * 12, 0, 6, 60, "#ffe2bf", { opacity: 0.55 });
    function shelf(y) { return rect(6, y, 228, 2.6, "#a9743f") + rect(6, y + 2.6, 228, 1.2, "#7a5230", { opacity: 0.5 }); }
    var goods = "";
    // top shelf: jars and tins
    [[14, "#ffd166"], [24, "#ff9ad5"], [34, "#8fd8ff"], [44, "#a8e6a0"]].forEach(function (j) {
      goods += rect(j[0], 20, 8, 10, "#fff", { rx: 1.5, opacity: 0.9 }) + rect(j[0] + 1, 23, 6, 6, j[1], { rx: 1 }) + rect(j[0] + 0.5, 19.5, 7, 1.5, "#a9743f");
    });
    [[64, "#e8384f"], [74, "#2b7fff"], [84, "#2fbf4f"]].forEach(function (t) {
      goods += rect(t[0], 21, 8, 9, t[1], { rx: 1 }) + rect(t[0], 24, 8, 2.4, "#fff", { opacity: 0.8 });
    });
    // a hat on a stand, a plant, a row of books
    goods += line(112, 30, 112, 22, "#8a5a2b", 1.2) + el("ellipse", { cx: 112, cy: 22, rx: 8, ry: 2.4, fill: "#8a3ffc" }) + rect(107, 15, 10, 7, "#8a3ffc", { rx: 2 }) + rect(107, 19, 10, 1.4, "#ffd166");
    goods += rect(132, 24, 8, 6, "#c0552f", { rx: 1 }) + disc(136, 21, 3, "#4fae63") + disc(133, 19, 2.4, "#4fae63") + disc(139, 19, 2.4, "#4fae63");
    [[154, "#c05f8f"], [159, "#5f8fc0"], [164, "#c0a05f"], [169, "#5fc09a"], [174, "#e07a5f"]].forEach(function (b, i) {
      goods += rect(b[0], 20 + (i % 2), 4.4, 10 - (i % 2), b[1], { rx: 0.6 });
    });
    // second shelf: teddy, cakes, soap, a lamp
    goods += disc(20, 46, 4, "#c99a6b") + disc(17, 42.5, 1.6, "#c99a6b") + disc(23, 42.5, 1.6, "#c99a6b") + disc(18.6, 45.4, 0.6, "#241f36") + disc(21.4, 45.4, 0.6, "#241f36");
    [[40, "#ff9ad5"], [50, "#ffd166"], [60, "#a8e6a0"]].forEach(function (c) {
      goods += rect(c[0], 45, 8, 5, "#f6e2c0", { rx: 1 }) + rect(c[0], 43, 8, 2.5, c[1], { rx: 1 }) + disc(c[0] + 4, 42, 1, "#e8384f");
    });
    goods += rect(78, 45, 9, 5, "#8fd8ff", { rx: 1.5 }) + rect(90, 45, 9, 5, "#ff9ad5", { rx: 1.5 });
    goods += rect(112, 40, 2, 10, "#3b2a1a") + poly("106,40 120,40 117,34 109,34", "#ffe08a") + glow(113, 37, 10, "#ffe08a", 0.35);
    goods += rect(134, 42, 10, 8, "#fff6e2", { rx: 1 }) + rect(136, 44, 6, 4, "#e8384f", { rx: 0.6 });
    goods += disc(158, 46, 4.2, "#ff8c1a") + disc(167, 46, 4.2, "#ffd400") + disc(176, 46, 4.2, "#2fbf4f");
    // the window with its awning, looking out on the lane
    var win = rect(190, 14, 40, 34, "#8a5a2b", { rx: 2 }) + rect(193, 17, 34, 28, "#bfe9ff", { rx: 1 }) +
      ridge([[200, 36], [215, 33], [230, 37]], 36, "#a8dd8f").replace('d="M-5', 'd="M193').replace(/L\d+,36 L\d+,120 L-5,120 Z/, "L227,36 L227,45 L193,45 Z") +
      disc(219, 24, 3.6, "#ffe27a") + rect(209, 17, 1.6, 28, "#8a5a2b") + rect(193, 30, 34, 1.6, "#8a5a2b");
    var awn = "";
    for (var k = 0; k < 8; k++) awn += rect(186 + k * 6, 8, 6, 6, k % 2 ? "#e8384f" : "#fff6e2") + disc(189 + k * 6, 14, 3, k % 2 ? "#e8384f" : "#fff6e2");
    // the counter, the bell and the cash tin
    var counter = hill("M0 60H240", "#b35738", "#eaa555") + rect(0, 60, 240, 3, "#ffce79") +
      el("g", { opacity: 0.25 }, line(24, 66, 24, 90, "#7a5230", 1) + line(120, 66, 120, 90, "#7a5230", 1) + line(216, 66, 216, 90, "#7a5230", 1)) +
      rect(0, 74, 240, 2, "#a9743f", { opacity: 0.6 }) +
      el("g", {}, disc(206, 56, 4.4, "#ffd166") + rect(201.6, 56, 8.8, 3, "#ffd166") + rect(200, 59, 12, 1.6, "#a9743f") + disc(206, 51, 1, "#a9743f")) +
      el("g", {}, rect(20, 50, 16, 10, "#3b2a1a", { rx: 1.5 }) + rect(22, 52, 12, 3, "#ffe08a", { rx: 0.5 }) + disc(28, 58, 1.2, "#ffd166")) +
      el("g", {}, rect(25, 66, 48, 14, "#fff6e2", { rx: 2, stroke: "#813f38", "stroke-width": 1 }) +
        el("text", { x: 49, y: 76, "text-anchor": "middle", "font-size": 7, fill: "#813f38",
          "font-family": "system-ui, sans-serif", "font-weight": "bold" }, "MY SHOP"));
    return defs(g.def) + rect(0, 0, 240, 90, "url(#" + g.id + ")") + paper +
      shelf(30) + shelf(50) + goods + win + awn + counter +
      glow(205,33,37,"#fff3a1",0.38) + twinkle(204,53,2) +
      at(0,-6,1,pennants());
  };

  P.nest = function () {
    var g = vgrad([[0, "#ffe9c9"], [0.7, "#fff6e8"], [1, "#ffeeda"]]);
    return defs(g.def) + rect(0, 0, 240, 90, "url(#" + g.id + ")") +
      el("g", { opacity: 0.5 }, path("M0,70 q60,-10 120,0 t120,0 L240,90 L0,90 Z", "#e8cfa8"));
  };

  function noticeBoard(x, y) {
    var notes = scatter(4, 100, function (i, rand) {
      return at(12 + i * 14, 18 + (i % 2) * 4, 1, rect(-6, -8, 12, 18, "#6f3739", {rx: 0.7}) +
        rect(-6, -9, 12, 18, i % 2 ? "#fff0c0" : "#fff9e8", {rx: 0.7}) +
        disc(0, -8, 1, "#f14b3d") + rect(-4, 0, 8, 0.7, "#b17d60") + rect(-4, 2, 6, 0.7, "#b17d60") +
        rect(-4, 4, 7, 0.7, "#b17d60") + twinkle(0, -4, 2.8, ["#f18a47", "#348ec1", "#43ac63", "#f6649d"][i]), rand() * 22 - 11);
    });
    return at(x, y, 1, oval(33, 53, 42, 3, "#407633", 0.54) +
      rect(6, 10, 4, 42, "#77464a") + rect(54, 10, 4, 42, "#77464a") +
      rect(0, 0, 66, 37, "#773d3a", {rx: 2}) + rect(1, 1, 64, 33, "#ec9440", {rx: 2}) +
      rect(3, 3, 60, 29, "#b56331", {rx: 1}) + notes + path("M-4 3L4-3H62L70 3Z", "#d65636") +
      rect(-4, 2, 74, 2, "#813f3f", {rx: 1}));
  }
  P.quests = function () {
    return sunshine() + meadow() + woods() + fence() + lamp(179, 72, 1.33) + noticeBoard(27, 26) + flowers();
  };
  P.map = function () {
    var village = scatter(10, 17, function (i, rand) {
      var x = i > 4 ? 105 + i * 11 : 16 + i * 12;
      return at(x, 51 + Math.round(rand() * 10), 0.7 + rand() * 0.45,
        hut(0, 0, 12, 8, "#fff7d4", i % 2 ? "#dc6749" : "#776eaf", "#4b4070") + pine(6, 2, 0.9));
    });
    var sign = rect(-2, -33, 4, 34, "#724443") + path("M-14-32H10L15-27L10-22H-14ZM-10-20H14V-10H-10L-15-15Z", "#ef9844") +
      path("M-9-29H4V-31L11-27L4-23V-25H-9ZM9-17H-4V-19L-11-15L-4-11V-13H9Z", "#fff2c2");
    return sunshine() + village + meadow() + woods() + at(76, 75, 1.08, sign) + flowers();
  };

  // Shared lamplit oak shelves in the library, games room and trophy hall.
  function gallery(top, bottom, display) {
    var room = wash(top, bottom, function (fill) { return rect(0, 0, 240, 90, fill); }) +
      scatter(16, 13, function (i) { return rect(i * 16, 0, 8, 72, "#fff", {opacity: 0.04});});
    var shelves = [0, 155].map(function (x, side) {
      var tiers = scatter(2, side, function (row) {
        var id = row + side * 2;
        return at(0, 31 + 29 * row, 1, display(id) + rect(-3, 0, 91, 3, "#ac5c3c", {rx: 1}) +
          rect(-3, 0, 91, 1.2, "#ffbb69", {rx: 0.5}) + rect(0, 3, 86, 3, "#241532", {opacity: 0.35}));
      });
      return at(x, 0, 1, rect(0, 0, 85, 70, "#261332", {opacity: 0.37}) + tiers +
        rect(side ? 1 : 80, 0, 4, 74, "#9b4837") + rect(side ? 0 : 83, 0, 1.4, 74, "#f3a658"));
    }).join("");
    var floor = hill("M0 70H240", "#945149", "#ed9551") + rect(0, 69, 240, 1, "#ffc878") +
      scatter(12, 4, function (i) {
        return line(20 * i + 10, 70, 26 * i - 23, 90, "#8f5443", 0.65);
      });
    return room + shelves + glow(120, 27, 66, "#ffe98f", 0.37) + floor +
      oval(120, 87, 75, 13, "#783049") + oval(120, 87, 72, 12, "#ffd57e") + oval(120, 87, 67, 11, "#b34251") +
      [89, 151].map(function (x) {
        return line(x, 0, x, 13, "#5f3345", 1.1) + disc(x, 15, 3.1, "#fffab1") +
          path("M"+(x - 6)+" 14l4-6h4l4 6Z", "#ffad3e") + glow(x, 16, 16, "#ffba58", 0.65);
      }).join("");
  }
  P.case = function () {
    return gallery("#2e204c", "#806bc1", function (row) {
      return scatter(3, row, function (i, rand) {
        var cup = path("M-5-9Q-15-17-11-19H-6V-17H-10Q-9-13-5-12ZM5-9Q15-17 11-19H6V-17H10Q9-13 5-12", "#f8af35") +
          path("M-8-20H8Q8-9 2-7L3-3H-3L-2-7Q-8-9-8-20", "#ffb52e") +
          rect(-9, -21, 18, 2.8, "#fff38b", {rx: 1}) + rect(-6, -4, 12, 4, "#8a4538", {rx: 1}) +
          rect(-4, -3, 8, 2, "#eeb656", {rx: 0.5}) + twinkle(0, -14, 4, "#ffffd5") + glow(0, -15, 15, "#ffef6d", 0.3);
        return at(16 + i * 26, 0, 0.75 + rand() * 0.3, cup);
      });
    }) + starfield(60, 240, 62, "#fff", 55) + twinkle(34, 36, 2.3) + twinkle(166, 36, 2.5);
  };

  var spines = ["#fc7557", "#fdae31", "#4cc2ad", "#63a8ef", "#e681aa", "#b589e6"];
  function books(row) {
    return scatter(11, 29 + row, function (i, rand) {
      var h = 14 + Math.round(9 * rand());
      return at(6 + i * 6.8, 0, 1, rect(0, -h, 6, h, spines[(i + row) % spines.length], {rx: 0.7}) +
        rect(0, -h, 1, h, "#703454", {opacity: 0.32}) + rect(1, -h + 3, 5, 1.6, "#ffeaab") + rect(1, -3, 5, 1, "#ffeaab"));
    });
  }
  P.diary = function () { return gallery("#4f2944", "#e19a58", books); };
  P.bag = function () {
    function backpack(i) {
      return at(16 + i * 26, 0, 1, rect(-4, -23, 8, 7, "#803f42", {rx: 2}) +
        rect(-9, -20, 18, 20, spines[3 + i], {rx: 4}) + rect(-9, -17, 18, 6, "#fff", {opacity: 0.22}) +
        rect(-7, -9, 14, 7, "#e88636", {rx: 1}) + rect(-7, -9, 14, 2, "#ffcf67") + rect(-1, -10, 2, 4, "#884637", {rx: 0.5}) +
        twinkle(0, -15, 3, "#fffcbe"));
    }
    return gallery("#1a4a62", "#77d4cc", function (row) {
      return row % 2 ? scatter(3, row, backpack) : books(row);
    });
  };
  P.games = function () {
    return gallery("#35286e", "#6686d2", function (row) {
      return scatter(3, 30 + row, function (i, rand) {
        var color = spines[(i + row) % 6];
        var dice = rect(-9, -9, 18, 18, color, {rx: 3}) + rect(-9, -9, 18, 5, "#fff", {opacity: 0.15, rx: 2}) +
          disc(-5, -5, 1.8, "#fff") + disc(5, 5, 1.8, "#fff");
        if (i !== 1) dice += disc(0, 0, 1.8, "#fff");
        if (i !== 0) dice += disc(-5, 5, 1.8, "#fff") + disc(5, -5, 1.8, "#fff");
        return at(16 + i * 26, -10, 1, dice, rand() * 15 - 7);
      });
    }) + pennants();
  };

  // Cache each illustration as a single vector image. Repainting a question
  // reuses the same SVG without rebuilding thousands of DOM nodes. Leave
  // the landscape uncropped so pets always stand on the ground.
  var backdrops = Object.create(null);
  function panoSvg(id) {
    if (!Object.prototype.hasOwnProperty.call(P, id)) return "";
    var key = season() + "/" + id;
    if (!backdrops[key]) {
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 90" preserveAspectRatio="none">' +
        P[id]() + defs(el("radialGradient", { id:"shade", r:0.7 },
          el("stop",{offset:0.55,"stop-color":"#201546","stop-opacity":0}) +
          el("stop",{offset:1,"stop-color":"#201546","stop-opacity":0.35}))) +
        rect(0,0,240,90,"url(#shade)") + "</svg>";
      // Hundreds of scattered plants need at most two decimal places.
      svg = svg.replace(/(\d+\.\d\d)\d+/g, "$1");
      backdrops[key] = '<img class="pano-art" alt="" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '">';
    }
    return backdrops[key];
  }

  return {
    view: viewSvg,
    tree: tree, pine: pine,
    /* which frame this home wears */
    frame: frameFor,
    /* the painted panorama for a place that is not home */
    pano: panoSvg,
    hasPano: function (id) { return !!P[id]; },
    hasView: function (id) { return !!V[id]; },
    /* CSS background-image for a wall or a floor's texture */
    wallTexture: function (w) {
      var f = WALL_TEX[(w && w.tex) || "plain"] || WALL_TEX.plain;
      return f(w && w.a, w && w.b);
    },
    floorTexture: function (f) {
      var fn = FLOOR_TEX[(f && f.tex) || "plain"] || FLOOR_TEX.plain;
      return fn(f && f.a, f && f.b);
    },
    shade: shade
  };
})();
