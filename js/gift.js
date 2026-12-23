/* ==========================================================================
   gift.js — the intro after PRESS START.

   a purple satin gift box sits on screen. click (or enter / space) and it
   shakes, the lid pops off, and purple hibiscus + carnations burst out and
   fill the whole screen. then they blow away and the site is underneath.

   the flowers are painted in code (canvas paths + gradients), once, into
   sprites — no image files needed.

   main.js calls:  GiftIntro.start({ name, onCovered, onDone })
   ========================================================================== */
(() => {
  "use strict";

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const easeOutCubic = (x) => 1 - (1 - x) ** 3;
  const easeInCubic = (x) => x * x * x;
  function seeded(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    return c;
  }

  /* ------------------------------------------------------------------
     PALETTES
     ------------------------------------------------------------------ */
  const HIB = [ // purple hibiscus: dark eye → magenta ring → purple petals → pale edge
    { eye: "#3d0225", ring: "#9c0f5f", mid: "#8e2bc9", light: "#c27bf0", edge: "#e8c4ff", vein: "#4a0a5e", stamen: "#f7c6e8" },
    { eye: "#33021f", ring: "#b0126e", mid: "#a030b8", light: "#d77fe8", edge: "#f8d2ff", vein: "#5a0a52", stamen: "#ffd6ef" },
    { eye: "#2a0438", ring: "#8a1a8a", mid: "#6a3fd6", light: "#a48af5", edge: "#ddd2ff", vein: "#2e0f6e", stamen: "#efe0ff" },
    { eye: "#4a0230", ring: "#c2287f", mid: "#b56be0", light: "#dcaaf7", edge: "#f8ecff", vein: "#6a1a72", stamen: "#fff0f8" },
  ];
  const CARN = [ // carnations: deep base → light ruffled tips (some with a pale picotee edge)
    { deep: "#3e0a5c", mid: "#7d2fb8", light: "#b77aec", tip: null },
    { deep: "#4b1478", mid: "#8f55d6", light: "#cfa8ff", tip: "#ffffff" },
    { deep: "#2e0b5e", mid: "#5b2fc0", light: "#9c82f2", tip: null },
    { deep: "#5a0a5a", mid: "#a3309e", light: "#e38ae0", tip: "#ffe6fb" },
    { deep: "#3a1460", mid: "#7340c4", light: "#b98cf0", tip: "#f5ecff" },
  ];

  /* ------------------------------------------------------------------
     FLOWER PAINTERS (each returns a square canvas, flower centred)
     ------------------------------------------------------------------ */
  function hibiscus(S, pal, seed) {
    const cv = makeCanvas(S, S), g = cv.getContext("2d");
    const r = seeded(seed), c = S / 2, L = S * 0.46;
    const base = r() * TAU;
    const petalGrad = () => {
      const gr = g.createRadialGradient(c, c, 0, c, c, L);
      gr.addColorStop(0, pal.eye);
      gr.addColorStop(0.15, pal.eye);
      gr.addColorStop(0.3, pal.ring);
      gr.addColorStop(0.55, pal.mid);
      gr.addColorStop(0.86, pal.light);
      gr.addColorStop(1, pal.edge);
      return gr;
    };

    for (let i = 0; i < 5; i++) {
      const a = base + (i * TAU) / 5 + (r() - 0.5) * 0.15;
      const ca = Math.cos(a), sa = Math.sin(a);
      const T = (x, y) => [c + x * ca - y * sa, c + x * sa + y * ca];
      const len = L * (0.92 + r() * 0.1), spread = 0.74;

      // ruffled outer edge
      const edge = [];
      const N = 22, ph = r() * 10;
      for (let k = 0; k <= N; k++) {
        const t = k / N, ang = -spread + 2 * spread * t;
        const rr = len * (0.84 + 0.16 * Math.sin(Math.PI * t)) + len * (0.028 * Math.sin(t * 23 + ph) + 0.02 * (r() - 0.5));
        edge.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
      }
      const p = new Path2D();
      p.moveTo(...T(0, 0));
      p.bezierCurveTo(...T(len * 0.3, -len * 0.05), ...T(len * 0.55, -len * 0.48), ...T(edge[0][0], edge[0][1]));
      for (let k = 1; k < edge.length - 1; k++) {
        const mx = (edge[k][0] + edge[k + 1][0]) / 2, my = (edge[k][1] + edge[k + 1][1]) / 2;
        p.quadraticCurveTo(...T(edge[k][0], edge[k][1]), ...T(mx, my));
      }
      const last = edge[edge.length - 1];
      p.lineTo(...T(last[0], last[1]));
      p.bezierCurveTo(...T(len * 0.55, len * 0.48), ...T(len * 0.3, len * 0.05), ...T(0, 0));

      g.save();
      g.shadowColor = "rgba(25, 0, 35, 0.5)";
      g.shadowBlur = S * 0.045;
      g.fillStyle = petalGrad();
      g.fill(p);
      g.restore();

      g.save();
      g.clip(p);
      // veins fanning out from the eye
      g.strokeStyle = pal.vein;
      g.lineCap = "round";
      for (let v = -5; v <= 5; v++) {
        const va = v * 0.13 + (r() - 0.5) * 0.05;
        g.globalAlpha = 0.22 + 0.12 * r();
        g.lineWidth = S * (v === 0 ? 0.005 : 0.0032);
        g.beginPath();
        g.moveTo(...T(len * 0.12, 0));
        g.quadraticCurveTo(...T(len * 0.55, va * len * 0.35), ...T(Math.cos(va) * len * 0.93, Math.sin(va) * len * 0.93));
        g.stroke();
      }
      // soft satin sheen on one side of the petal
      g.globalAlpha = 1;
      const [hx, hy] = T(len * 0.62, -len * 0.18);
      const sh = g.createRadialGradient(hx, hy, 0, hx, hy, len * 0.45);
      sh.addColorStop(0, "rgba(255,255,255,0.28)");
      sh.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = sh;
      g.fillRect(0, 0, S, S);
      g.restore();

      g.save();
      g.globalAlpha = 0.45;
      g.strokeStyle = pal.edge;
      g.lineWidth = S * 0.004;
      g.stroke(p);
      g.restore();
    }

    // the dark eye
    const eye = g.createRadialGradient(c, c, 0, c, c, L * 0.32);
    eye.addColorStop(0, pal.eye);
    eye.addColorStop(0.6, "rgba(40,0,30,0.55)");
    eye.addColorStop(1, "rgba(40,0,30,0)");
    g.fillStyle = eye;
    g.beginPath();
    g.arc(c, c, L * 0.32, 0, TAU);
    g.fill();

    return cv;
  }

  function hibiscusStamen(g, S, pal, seed) {
    const r = seeded(seed + 999), c = S / 2;
    const base = seeded(seed)() * TAU;
    g.lineCap = "round";
    // staminal column: long, curved, with pollen anthers and a 5-part stigma
    const sa = base + 0.5 + r() * 0.6;  // (painted on top of the oil-painted petals)
    const ex = c + Math.cos(sa) * S * 0.37, ey = c + Math.sin(sa) * S * 0.37;
    const qx = c + Math.cos(sa + 0.25) * S * 0.2, qy = c + Math.sin(sa + 0.25) * S * 0.2;
    const col = g.createLinearGradient(c, c, ex, ey);
    col.addColorStop(0, pal.ring);
    col.addColorStop(0.5, pal.stamen);
    col.addColorStop(1, "#ffffff");
    g.save();
    g.shadowColor = "rgba(30,0,30,0.45)";
    g.shadowBlur = S * 0.02;
    g.strokeStyle = col;
    g.lineCap = "round";
    g.lineWidth = S * 0.022;
    g.beginPath();
    g.moveTo(c, c);
    g.quadraticCurveTo(qx, qy, ex, ey);
    g.stroke();
    g.restore();
    const bez = (t) => [
      (1 - t) ** 2 * c + 2 * (1 - t) * t * qx + t * t * ex,
      (1 - t) ** 2 * c + 2 * (1 - t) * t * qy + t * t * ey,
    ];
    for (let k = 0; k < 26; k++) { // anthers
      const t = 0.55 + r() * 0.4;
      const [x, y] = bez(t);
      const off = (r() - 0.5) * S * 0.07;
      const ax = x + Math.cos(sa + Math.PI / 2) * off, ay = y + Math.sin(sa + Math.PI / 2) * off;
      g.strokeStyle = "rgba(255,230,240,0.8)";
      g.lineWidth = S * 0.003;
      g.beginPath(); g.moveTo(x, y); g.lineTo(ax, ay); g.stroke();
      const yel = r() < 0.6 ? [255, 212, 71] : [245, 166, 35];
      brush(g, ax, ay, S * (0.018 + r() * 0.01), S * (0.014 + r() * 0.006), r() * TAU, yel[0], yel[1], yel[2], r);
    }
    for (let k = 0; k < 5; k++) { // stigma
      const a = (k / 5) * TAU;
      const px = ex + Math.cos(a) * S * 0.022, py = ey + Math.sin(a) * S * 0.022;
      g.strokeStyle = pal.ring;
      g.lineWidth = S * 0.005;
      g.beginPath(); g.moveTo(ex, ey); g.lineTo(px, py); g.stroke();
      const sg = g.createRadialGradient(px - S * 0.004, py - S * 0.004, 0, px, py, S * 0.014);
      sg.addColorStop(0, "#ff6fa8");
      sg.addColorStop(1, "#a0104f");
      g.fillStyle = sg;
      g.beginPath(); g.arc(px, py, S * 0.013, 0, TAU); g.fill();
    }
  }

  /* ------------------------------------------------------------------
     OIL PAINT: each flower is first drawn smooth, then re-painted with
     brush strokes on top (colour picked from underneath, strokes follow
     the petals), with paint ridges, thick highlights and canvas weave.
     ------------------------------------------------------------------ */
  function brush(g, x, y, len, wid, a, R, G, B, r) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const bend = (r() - 0.5) * len * 0.35;
    const x0 = x - (ca * len) / 2, y0 = y - (sa * len) / 2, x1 = x + (ca * len) / 2, y1 = y + (sa * len) / 2;
    const mx = x - sa * bend, my = y + ca * bend;
    const line = (ox, oy, w, style) => {
      g.lineWidth = w;
      g.strokeStyle = style;
      g.beginPath();
      g.moveTo(x0 + ox, y0 + oy);
      g.quadraticCurveTo(mx + ox, my + oy, x1 + ox, y1 + oy);
      g.stroke();
    };
    line(0, 0, wid, `rgb(${R | 0},${G | 0},${B | 0})`);
    // the ridge of paint: the side facing the light (top-left) catches it, the other side is in shadow
    let nx = -sa, ny = ca;
    if (nx + ny > 0) { nx = -nx; ny = -ny; }
    const o = wid * 0.32;
    line(nx * o, ny * o, wid * 0.24, "rgba(255,248,240,0.26)");
    line(-nx * o, -ny * o, wid * 0.24, "rgba(25,0,25,0.22)");
    // bristle streaks
    const b = 0.2 + r() * 0.12;
    line(nx * wid * 0.12, ny * wid * 0.12, Math.max(0.6, wid * 0.08), `rgba(${Math.min(255, R + 45) | 0},${Math.min(255, G + 45) | 0},${Math.min(255, B + 45) | 0},${b})`);
  }

  let LINEN = null;
  function linen() { // a little tile of canvas weave
    if (LINEN) return LINEN;
    const c = makeCanvas(96, 96), g = c.getContext("2d"), r = seeded(4242);
    for (let y = 0; y < 96; y += 2) {
      for (let x = 0; x < 96; x += 2) {
        const v = (128 + ((x + y) % 4 === 0 ? 24 : -16) + (r() - 0.5) * 40) | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, y, 2, 2);
      }
    }
    for (let i = 0; i < 260; i++) {
      const v = r() < 0.5 ? 50 : 210;
      g.fillStyle = `rgba(${v},${v},${v},0.3)`;
      g.fillRect(r() * 96, r() * 96, 1 + r() * 4, 1);
    }
    LINEN = c;
    return c;
  }

  // passes: [strokes (for a 300px sprite), length, width] — big strokes first, then finer ones
  function* painterly(base, seed, dir, passes, highlights = 170, glaze = 0.2) {
    const S = base.width, r = seeded(seed);
    const src = base.getContext("2d").getImageData(0, 0, S, S).data;
    const out = makeCanvas(S, S), g = out.getContext("2d");
    g.filter = `blur(${Math.max(1, S * 0.008).toFixed(1)}px)`; // soft underpainting
    g.drawImage(base, 0, 0);
    g.filter = "none";
    g.lineCap = "round";
    const k = (S / 300) ** 2;
    const sample = (x, y) => {
      const i = ((y | 0) * S + (x | 0)) * 4;
      return src[i + 3] < 180 ? null : [src[i], src[i + 1], src[i + 2]];
    };
    for (const [cnt, len, wid] of passes) {
      for (let i = 0; i < cnt * k; i++) {
        if (i % 120 === 0) yield;
        const x = r() * S, y = r() * S, c = sample(x, y);
        if (!c) continue;
        const j = (r() - 0.5) * 34, h = (r() - 0.5) * 18; // a touch of value + warm/cool variation per stroke
        brush(g, x, y, S * len * (0.6 + r() * 0.8), S * wid * (0.6 + r() * 0.7), dir(x, y, r),
          clamp(c[0] + j + h, 0, 255), clamp(c[1] + j, 0, 255), clamp(c[2] + j - h, 0, 255), r);
      }
    }
    yield;
    for (let i = 0; i < highlights * k; i++) { // impasto: thick pale dabs on the lightest bits
      const x = r() * S, y = r() * S, c = sample(x, y);
      if (!c || c[0] + c[1] + c[2] < 470) continue;
      brush(g, x, y, S * 0.03 * (0.6 + r()), S * 0.015 * (0.7 + r() * 0.6), dir(x, y, r),
        c[0] + (255 - c[0]) * 0.32, c[1] + (250 - c[1]) * 0.32, c[2] + (245 - c[2]) * 0.32, r);
    }
    // a thin glaze of the original drawing over the strokes keeps the petal shapes, seams + veins readable
    g.globalAlpha = glaze;
    g.drawImage(base, 0, 0);
    g.globalAlpha = 1;
    // keep the silhouette: trim strokes that wandered too far past the edge (edges stay a bit rough)
    const edge = makeCanvas(S, S), eg = edge.getContext("2d");
    eg.filter = `blur(${Math.max(1, S * 0.006).toFixed(1)}px)`;
    eg.drawImage(base, 0, 0);
    eg.drawImage(base, 0, 0);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(edge, 0, 0);
    g.globalCompositeOperation = "source-over";
    // canvas weave showing through the paint
    const shape = makeCanvas(S, S);
    shape.getContext("2d").drawImage(out, 0, 0);
    g.globalCompositeOperation = "overlay";
    g.globalAlpha = 0.45;
    g.fillStyle = g.createPattern(linen(), "repeat");
    g.fillRect(0, 0, S, S);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "destination-in";
    g.drawImage(shape, 0, 0);
    g.globalCompositeOperation = "source-over";
    return out;
  }

  function* paintHibiscus(S, pal, seed) {
    const c = S / 2;
    const out = yield* painterly(hibiscus(S, pal, seed), seed, (x, y, r) => Math.atan2(y - c, x - c) + (r() - 0.5) * 0.3,
      [[200, 0.085, 0.055], [560, 0.05, 0.03], [1100, 0.028, 0.015]], 70, 0.3);
    hibiscusStamen(out.getContext("2d"), S, pal, seed);
    return out;
  }
  function* paintCarnation(S, pal, seed) {
    const c = S / 2;
    return yield* painterly(carnation(S, pal, seed), seed, (x, y, r) => Math.atan2(y - c, x - c) + (r() - 0.5) * 0.7,
      [[240, 0.05, 0.042], [760, 0.032, 0.022], [1300, 0.02, 0.012]], 90, 0.34);
  }
  function* paintLeaf(S, seed, dark) {
    const c = S / 2;
    return yield* painterly(leaf(S, seed, dark), seed, (x, y, r) => -Math.PI / 2 + Math.sign(x - c) * 0.75 + (r() - 0.5) * 0.3,
      [[160, 0.09, 0.04], [500, 0.05, 0.02]], 60);
  }

  function carnation(S, pal, seed) {
    const cv = makeCanvas(S, S), g = cv.getContext("2d");
    const r = seeded(seed), c = S / 2, R = S * 0.45;
    const layers = [[1.0, 13], [0.88, 12], [0.76, 11], [0.63, 10], [0.5, 9], [0.37, 8], [0.25, 6], [0.14, 5]];
    layers.forEach(([lr, n], li) => {
      const rot = r() * TAU;
      for (let j = 0; j < n; j++) {
        const a = rot + (j / n) * TAU + (r() - 0.5) * 0.3;
        const w = (TAU / n) * (0.75 + r() * 0.25);
        const rad = R * lr * (0.92 + r() * 0.12);
        const inner = R * lr * 0.12;
        const p = new Path2D();
        p.moveTo(c + Math.cos(a) * inner, c + Math.sin(a) * inner);
        const teeth = 10 + Math.floor(r() * 5);
        for (let k = 0; k <= teeth * 2; k++) { // the frilly, serrated edge
          const t = k / (teeth * 2);
          const ang = a - w / 2 + w * t;
          const curl = 0.9 + 0.1 * Math.sin(Math.PI * t);
          const rr = rad * curl * (k % 2 ? 0.9 - r() * 0.05 : 1.0 + r() * 0.03);
          p.lineTo(c + Math.cos(ang) * rr, c + Math.sin(ang) * rr);
        }
        p.closePath();
        const tx = c + Math.cos(a) * rad, ty = c + Math.sin(a) * rad;
        const gr = g.createLinearGradient(c, c, tx, ty);
        const darken = li / layers.length; // inner ruffles sit in more shadow
        gr.addColorStop(0, pal.deep);
        gr.addColorStop(0.45 + 0.2 * darken, pal.mid);
        gr.addColorStop(1, pal.light);
        g.save();
        g.shadowColor = "rgba(20, 0, 35, 0.55)";
        g.shadowBlur = S * 0.025;
        g.shadowOffsetY = S * 0.006;
        g.fillStyle = gr;
        g.fill(p);
        g.restore();
        // crinkle lines
        g.save();
        g.clip(p);
        g.strokeStyle = pal.deep;
        g.globalAlpha = 0.25;
        g.lineWidth = S * 0.003;
        for (let k = 0; k < 3; k++) {
          const ka = a + (r() - 0.5) * w * 0.8;
          g.beginPath();
          g.moveTo(c + Math.cos(ka) * rad * 0.4, c + Math.sin(ka) * rad * 0.4);
          g.lineTo(c + Math.cos(ka) * rad * 0.95, c + Math.sin(ka) * rad * 0.95);
          g.stroke();
        }
        g.restore();
        if (pal.tip) {
          g.save();
          g.strokeStyle = pal.tip;
          g.globalAlpha = 0.4;
          g.lineWidth = S * 0.0035;
          g.stroke(p);
          g.restore();
        }
      }
    });
    // soft light from the top-left over the whole bloom
    const hl = g.createRadialGradient(c - R * 0.35, c - R * 0.4, 0, c, c, R * 1.1);
    hl.addColorStop(0, "rgba(255,255,255,0.14)");
    hl.addColorStop(0.5, "rgba(255,255,255,0.04)");
    hl.addColorStop(1, "rgba(0,0,0,0.12)");
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = hl;
    g.fillRect(0, 0, S, S);
    return cv;
  }

  function leaf(S, seed, dark) {
    const cv = makeCanvas(S, S), g = cv.getContext("2d");
    const r = seeded(seed), c = S / 2, L = S * 0.47, W = S * (0.16 + r() * 0.05);
    const p = new Path2D();
    p.moveTo(c, c + L);
    p.bezierCurveTo(c - W * 1.6, c + L * 0.3, c - W * 1.2, c - L * 0.5, c, c - L);
    p.bezierCurveTo(c + W * 1.2, c - L * 0.5, c + W * 1.6, c + L * 0.3, c, c + L);
    const gr = g.createLinearGradient(c - W, c, c + W, c);
    gr.addColorStop(0, dark ? "#1d5a34" : "#2f7a4a");
    gr.addColorStop(0.5, dark ? "#3a8f55" : "#5fc27a");
    gr.addColorStop(1, dark ? "#164a2a" : "#2a6a40");
    g.save();
    g.shadowColor = "rgba(0,20,10,0.5)";
    g.shadowBlur = S * 0.04;
    g.fillStyle = gr;
    g.fill(p);
    g.restore();
    g.save();
    g.clip(p);
    g.strokeStyle = "rgba(200,255,210,0.45)";
    g.lineWidth = S * 0.008;
    g.beginPath(); g.moveTo(c, c + L); g.lineTo(c, c - L * 0.9); g.stroke();
    g.lineWidth = S * 0.004;
    for (let k = -5; k <= 5; k++) {
      if (!k) continue;
      const y = c + k * L * 0.15;
      g.beginPath(); g.moveTo(c, y); g.quadraticCurveTo(c + Math.sign(k) * W * 0.6, y - L * 0.1, c + Math.sign(k) * W * 1.1, y - L * 0.22); g.stroke();
      g.beginPath(); g.moveTo(c, y); g.quadraticCurveTo(c - Math.sign(k) * W * 0.6, y - L * 0.1, c - Math.sign(k) * W * 1.1, y - L * 0.22); g.stroke();
    }
    g.restore();
    return cv;
  }

  // painting is split into small slices so the loading screen never stutters
  let POOL = null, JOBS = null, cur = null;
  function jobs() {
    if (JOBS) return JOBS;
    POOL = { hib: [], carn: [], leaf: [] };
    JOBS = [];
    for (let i = 0; i < 6; i++) { // interleaved so the pool has some of everything early
      const h = HIB[i % HIB.length], cp = CARN[i % CARN.length];
      JOBS.push([POOL.hib, () => paintHibiscus(300, h, 11 + i * 13)]);
      JOBS.push([POOL.carn, () => paintCarnation(250, cp, 5 + i * 7)]);
      if (i < 3) JOBS.push([POOL.leaf, () => paintLeaf(200, 300 + i * 17, i % 2 === 1)]);
    }
    return JOBS;
  }
  function work(budgetMs) { // returns true when everything is painted
    const q = jobs(), t0 = performance.now();
    while (performance.now() - t0 < budgetMs) {
      if (!cur) {
        if (!q.length) return true;
        const [into, make] = q.shift();
        cur = { into, gen: make() };
      }
      const step = cur.gen.next();
      if (step.done) { cur.into.push(step.value); cur = null; }
    }
    return !q.length && !cur;
  }
  function buildPool() { work(Infinity); return POOL; } // finish everything right now
  let busy = false;
  function buildSome() {
    if (busy) return;
    busy = true;
    const step = () => { if (work(12)) busy = false; else setTimeout(step, 4); };
    step();
  }
  // start as soon as the page loads, unless the boot screen is being skipped (letter.html?skip)
  if (!new URLSearchParams(location.search).has("skip")) setTimeout(buildSome, 60);

  /* ------------------------------------------------------------------
     THE GIFT BOX — 8-bit pixel art: purple box, pink polka dots, pink
     ribbon, rhinestone trim on the lid and a big pink bow
     ------------------------------------------------------------------ */
  const OUTLINE = "#24062f";
  const BOW_MAP = [
    "..ooo.....ooo..",
    ".ohppo...oppho.",
    "ohppppo.oppppho",
    "opppppokopppppo",
    ".opppokkkopppo.",
    "..ooo.oko.ooo..",
    "......opo......",
    ".....op.po.....",
  ];
  function buildGift(Wcss) {
    const u = Math.max(3, Math.round(Wcss / 44));   // css px per pixel
    const W = Math.round(Wcss / u);
    const H = Math.round(W * 0.74);
    const lidH = Math.max(5, Math.round(W * 0.2));
    const over = Math.max(2, Math.round(W * 0.06));
    const lidW = W + 2 * over;
    const rib = Math.max(3, Math.round(W * 0.17));
    const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

    // body
    const body = makeCanvas(W + 2, H + 2), b = body.getContext("2d");
    R(b, OUTLINE, 0, 0, W + 2, H + 2);
    R(b, "#8a46c9", 1, 1, W, H);
    R(b, "#6b2ba8", 1 + Math.round(W * 0.8), 1, W - Math.round(W * 0.8), H);
    R(b, "#b07ae8", 1, 1, 1, H);
    R(b, "#4a1a78", 1, H - 1, W, 2);
    R(b, "#4a1a78", 1, 1, W, 2); // shadow under the lid
    for (let y = 5; y < H - 2; y += 5) {
      for (let x = 3 + ((y / 5) % 2) * 3; x < W - 1; x += 6) R(b, "#ffd3ee", x, y, 1, 1); // polka dots
    }
    const rx = 1 + Math.round((W - rib) / 2);
    R(b, "#ff4fb4", rx, 1, rib, H);
    R(b, "#ff9ad6", rx, 1, 1, H);
    R(b, "#c4006b", rx + rib - 1, 1, 1, H);

    // lid, with the bow on top and a rhinestone trim
    const s = Math.max(1, Math.round(W / 24));
    const bowW = BOW_MAP[0].length * s, bowH = BOW_MAP.length * s;
    const LW = lidW + 2, LH = lidH + 2 + bowH - s;
    const lid = makeCanvas(Math.max(LW, bowW), LH), l = lid.getContext("2d");
    const lx = Math.round((lid.width - LW) / 2), ly = bowH - s;
    R(l, OUTLINE, lx, ly, LW, lidH + 2);
    R(l, "#a463e0", lx + 1, ly + 1, lidW, lidH);
    R(l, "#d1a6ff", lx + 1, ly + 1, lidW, 1);
    R(l, "#7a3cc0", lx + 1, ly + lidH, lidW, 1);
    for (let x = lx + 2; x < lx + lidW; x += 3) R(l, "#ffffff", x, ly + lidH - 1, 1, 1); // rhinestones
    const lrx = Math.round((lid.width - rib) / 2);
    R(l, "#ff4fb4", lrx, ly + 1, rib, lidH);
    R(l, "#ff9ad6", lrx, ly + 1, 1, lidH);
    R(l, "#c4006b", lrx + rib - 1, ly + 1, 1, lidH);
    const bowCols = { o: OUTLINE, p: "#ff4fb4", h: "#ffd3ee", k: "#c4006b" };
    const bx = Math.round((lid.width - bowW) / 2);
    BOW_MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== ".") R(l, bowCols[ch], bx + x * s, y * s, s, s);
    }));
    // sizes in css px (the canvases are tiny and get scaled up with sharp pixels)
    return { body, lid, u, W: (W + 2) * u, H: (H + 2) * u, lidH: (lidH + 2) * u, lidCW: lid.width * u, lidCH: lid.height * u, seat: u };
  }

  /* ------------------------------------------------------------------
     THE INTRO
     ------------------------------------------------------------------ */
  function start({ name = "", onCovered = () => {}, onDone = () => {} } = {}) {
    buildSome(); // keep painting in the background while the box waits to be opened
    const Sound = window.SiteSound;
    const pop = (() => {
      let last = 0;
      return () => {
        const now = performance.now();
        if (!Sound || now - last < 80) return;
        last = now;
        Sound.play([rand(700, 1300)], 0.06, "sine", 0.025);
      };
    })();

    const root = document.createElement("div");
    root.className = "gift";
    root.innerHTML = `
      <canvas class="gift-canvas" aria-hidden="true"></canvas>
      <p class="gift-title chrome">a gift 4 u</p>
      <button class="gift-open" type="button" aria-label="open your gift"></button>
      <p class="gift-hint">click to open \u2661</p>`;
    document.body.append(root);
    const canvas = root.querySelector("canvas");
    const g = canvas.getContext("2d");
    const titleEl = root.querySelector(".gift-title");
    const hintEl = root.querySelector(".gift-hint");
    const openBtn = root.querySelector(".gift-open");
    if (name) titleEl.textContent = `a gift 4 ${name}`;

    let VW = 0, VH = 0, dpr = 1, U = 100, gift = null, bg = null, settled = null, sg = null;
    let cx = 0, bodyX = 0, bodyY = 0, stars = [];

    function layout() {
      const box = root.getBoundingClientRect(); // the fixed overlay = the real visible area (mobile url bars etc.)
      VW = Math.max(innerWidth, box.width, document.documentElement.clientWidth);
      VH = Math.max(innerHeight, box.height, document.documentElement.clientHeight);
      dpr = Math.min(2, devicePixelRatio || 1);
      for (const c of [canvas]) { c.width = VW * dpr; c.height = VH * dpr; c.style.width = VW + "px"; c.style.height = VH + "px"; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      U = clamp(Math.min(VW, VH) * 0.17, 70, 150);

      gift = buildGift(clamp(Math.min(VW, VH) * 0.34, 140, 300));
      cx = VW / 2;
      bodyX = cx - gift.W / 2;
      bodyY = VH * 0.58 - gift.H / 2 + gift.lidH / 2;

      bg = makeCanvas(VW * dpr, VH * dpr);
      const b = bg.getContext("2d");
      b.scale(dpr, dpr);
      const gr = b.createRadialGradient(VW / 2, VH * 0.45, 0, VW / 2, VH * 0.45, Math.max(VW, VH) * 0.75);
      gr.addColorStop(0, "#4a1873");
      gr.addColorStop(0.5, "#260a3d");
      gr.addColorStop(1, "#0d0114");
      b.fillStyle = gr;
      b.fillRect(0, 0, VW, VH);

      settled = makeCanvas(VW * dpr, VH * dpr);
      sg = settled.getContext("2d");
      sg.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: 70 }, () => [rand(0, VW), rand(0, VH), rand(0, TAU), rand(1, 3), rand(0.6, 1.8)]);

      const lidTop = bodyY - gift.lidCH + gift.seat;
      titleEl.style.top = Math.max(16, lidTop - 20) + "px";
      titleEl.style.transform = "translate(-50%, -100%)";
      hintEl.style.top = bodyY + gift.H + 34 + "px";
      Object.assign(openBtn.style, {
        left: bodyX - 20 + "px",
        top: lidTop + "px",
        width: gift.W + 40 + "px",
        height: bodyY + gift.H - lidTop + "px",
      });
    }
    layout();

    let state = "idle", T0 = 0, TR = 0, coverAt = Infinity, finished = false, lid = null;
    const flowers = [];
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;

    function onResize() { if (state === "idle") layout(); }
    addEventListener("resize", onResize);

    /* ---------- open: plan every flower's flight ---------- */
    function open() {
      if (state !== "idle" && state !== "waiting") return;
      if (!work(8)) { // flowers not painted yet: shake + keep painting each frame, then open
        if (state !== "waiting") { state = "waiting"; root.classList.add("is-opening"); }
        return;
      }
      state = "opening";
      T0 = now();
      root.classList.add("is-opening");
      openBtn.blur();

      const mouthY = bodyY + 4;
      const add = (img, tx, ty, ts, dur, size) => {
        const sx = cx + rand(-gift.W * 0.3, gift.W * 0.3), sy = mouthY + rand(0, 10);
        const rotEnd = rand(-Math.PI, Math.PI);
        flowers.push({
          img, sx, sy, tx, ty, t0: ts, dur, size,
          c1x: (sx + tx) / 2 + rand(-VW * 0.08, VW * 0.08),
          c1y: Math.min(sy, ty) - rand(VH * 0.1, VH * 0.35),
          rot0: rotEnd + rand(-1, 1) * Math.PI * 2, rotEnd, baked: false, landed: false,
        });
      };

      // targets covering the whole screen, filled outward from the box
      const C = U * 0.72, cells = [];
      for (let y = -C / 2; y < VH + C; y += C) {
        for (let x = -C / 2; x < VW + C; x += C) {
          const tx = x + rand(-C * 0.3, C * 0.3), ty = y + rand(-C * 0.3, C * 0.3);
          cells.push([tx, ty, Math.hypot(tx - cx, ty - mouthY) + rand(0, C * 4)]);
        }
      }
      cells.sort((a, b) => a[2] - b[2]);
      const startT = T0 + 0.5, spread = 2.0;
      for (let i = 0; i < cells.length * 0.3; i++) { // leaves first, underneath
        const [tx, ty] = pick(cells);
        add(pick(POOL.leaf), tx, ty, startT + rand(0, spread * 0.6), rand(0.6, 0.9), U * rand(1.1, 1.4));
      }
      cells.forEach(([tx, ty], i) => {
        const hib = Math.random() < 0.55;
        add(hib ? pick(POOL.hib) : pick(POOL.carn), tx, ty, startT + spread * (i / cells.length) ** 0.85, rand(0.65, 1.0),
          hib ? U * rand(1.35, 1.7) : U * rand(1.0, 1.3));
      });
      for (let i = 0; i < cells.length * 0.3; i++) { // extra carnations tucked in between
        const [tx, ty] = pick(cells);
        add(pick(POOL.carn), tx + rand(-C / 3, C / 3), ty + rand(-C / 3, C / 3), startT + rand(0.3, spread + 0.3), rand(0.6, 0.95), U * rand(0.8, 1.05));
      }
      const big = Math.round(clamp((VW * VH) / 60000, 6, 22)); // the big finish: giant hibiscus
      for (let i = 0; i < big; i++) {
        add(pick(POOL.hib), rand(0, VW), rand(0, VH), startT + spread * 0.7 + rand(0, 0.7), rand(0.7, 0.9), U * rand(2.5, 3.1));
      }
      flowers.sort((a, b) => a.t0 - b.t0);
      coverAt = Math.max(...flowers.map((f) => f.t0 + f.dur)) + 0.4;

      if (reduceMotion) {
        flowers.forEach((f) => { f.t0 = T0; f.dur = 0.001; });
        coverAt = T0 + 0.6;
      }
      if (Sound) Sound.play([523, 659, 784, 1047, 1319, 1568], 0.09, "sine", 0.05);
    }
    openBtn.addEventListener("click", open);
    root.addEventListener("click", (e) => { if (e.target !== openBtn) open(); });
    const onKey = (e) => {
      if ((e.key === "Enter" || e.key === " ") && state === "idle") { e.preventDefault(); open(); }
    };
    addEventListener("keydown", onKey);

    /* ---------- drawing ---------- */
    function drawImg(ctx, img, x, y, size, rot, alpha = 1) {
      const s = size / img.width;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.drawImage(img, (-img.width * s) / 2, (-img.height * s) / 2, img.width * s, img.height * s);
      ctx.restore();
    }
    function sparkle(x, y, s, a) {
      g.save();
      g.globalAlpha = a;
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(x, y - s); g.quadraticCurveTo(x, y, x + s, y); g.quadraticCurveTo(x, y, x, y + s);
      g.quadraticCurveTo(x, y, x - s, y); g.quadraticCurveTo(x, y, x, y - s);
      g.fill();
      g.restore();
    }

    function frame() {
      if (finished) return;
      requestAnimationFrame(frame);
      const t = now();

      if (state === "reveal") { g.clearRect(0, 0, VW, VH); drawReveal(t); return; }
      if (state === "waiting") open(); // keeps painting a slice per frame, opens when ready

      g.drawImage(bg, 0, 0, VW, VH);
      for (const [x, y, ph, sp, s] of stars) {
        const tw = Math.sin(t * sp + ph);
        if (tw > 0) sparkle(x, y, s * (1 + tw * 1.5), tw * 0.9);
      }

      const k = state === "opening" ? t - T0 : -1;
      // 8-bit motion: everything moves in whole pixels
      const u = gift.u;
      let ox = 0, oy = Math.round(Math.sin(t * 2.2) * 1.4) * u;
      if (state !== "opening" && t % 3 < 0.45) ox = (Math.sin(t * 38) > 0 ? 1 : -1) * u;           // little wiggle
      if (state === "waiting") ox = (Math.floor(t * 20) % 2 ? 1 : -1) * u;                          // eager shake while it finishes painting
      if (k >= 0 && k < 0.45) { ox = (Math.floor(k * 30) % 2 ? 1 : -1) * Math.ceil(1 + 2 * (k / 0.45)) * u; oy = 0; }
      if (k >= 0.45) oy = 0;

      // soft shadow under the box
      const shy = bodyY + gift.H + 8;
      const sh = g.createRadialGradient(cx, shy, 0, cx, shy, gift.W * 0.7);
      sh.addColorStop(0, "rgba(0,0,0,0.45)");
      sh.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = sh;
      g.beginPath(); g.ellipse(cx, shy, gift.W * 0.7, gift.W * 0.12, 0, 0, TAU); g.fill();

      g.save();
      g.imageSmoothingEnabled = false; // crisp pixels for the box (the flowers stay smooth)
      g.translate(Math.round(cx - gift.W / 2) + ox, Math.round(bodyY + gift.H) + oy);
      g.drawImage(gift.body, 0, -gift.H, gift.W, gift.H);
      if (k < 0.45) g.drawImage(gift.lid, Math.round((gift.W - gift.lidCW) / 2), -gift.H - gift.lidCH + gift.seat, gift.lidCW, gift.lidCH);
      g.imageSmoothingEnabled = true;
      g.restore();

      // light pouring out of the open box
      if (k >= 0.45 && k < 1.8) {
        const p = (k - 0.45) / 1.35;
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = (1 - p) * 0.9;
        const len = VH * 0.8 * easeOutCubic(Math.min(1, p * 2));
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI + (i + 0.5) * (Math.PI / 9);
          const rg = g.createLinearGradient(cx, bodyY, cx + Math.cos(a) * len, bodyY + Math.sin(a) * len);
          rg.addColorStop(0, "rgba(255,240,210,0.9)");
          rg.addColorStop(1, "rgba(255,180,240,0)");
          g.fillStyle = rg;
          g.beginPath();
          g.moveTo(cx, bodyY);
          g.lineTo(cx + Math.cos(a - 0.06) * len, bodyY + Math.sin(a - 0.06) * len);
          g.lineTo(cx + Math.cos(a + 0.06) * len, bodyY + Math.sin(a + 0.06) * len);
          g.fill();
        }
        const glow = g.createRadialGradient(cx, bodyY, 0, cx, bodyY, gift.W * 0.8);
        glow.addColorStop(0, "rgba(255,230,250,0.9)");
        glow.addColorStop(1, "rgba(255,200,250,0)");
        g.fillStyle = glow;
        g.fillRect(cx - gift.W, bodyY - gift.W, gift.W * 2, gift.W * 2);
        g.restore();
      }

      g.drawImage(settled, 0, 0, VW, VH);
      drawFlying(t);

      // the lid pops off and tumbles away
      if (k >= 0.45) {
        if (!lid) {
          lid = { x: cx, y: bodyY - gift.lidCH / 2, vx: pick([-1, 1]) * VW * rand(0.12, 0.2), vy: -VH * 1.5, rot: 0, spin: rand(-6, 6), last: t };
        }
        const dt = Math.min(0.05, t - lid.last);
        lid.last = t;
        lid.vy += VH * 2.6 * dt;
        lid.x += lid.vx * dt;
        lid.y += lid.vy * dt;
        lid.rot += lid.spin * dt;
        if (lid.y < VH + gift.lidCH) {
          g.save();
          g.translate(lid.x, lid.y);
          g.rotate(lid.rot);
          g.imageSmoothingEnabled = false;
          g.drawImage(gift.lid, -gift.lidCW / 2, -gift.lidCH / 2, gift.lidCW, gift.lidCH);
          g.imageSmoothingEnabled = true;
          g.restore();
        }
      }

      if (state === "opening" && t >= coverAt) {
        state = "reveal";
        TR = t;
        onCovered();
        if (Sound) Sound.chime();
        if (reduceMotion) {
          root.classList.add("is-fading");
          setTimeout(finish, 550);
        }
      }
    }

    function drawFlying(t) {
      for (const f of flowers) {
        if (f.baked || t < f.t0) continue;
        const p = clamp((t - f.t0) / f.dur, 0, 1);
        const e = easeOutCubic(p);
        const x = (1 - e) ** 2 * f.sx + 2 * (1 - e) * e * f.c1x + e * e * f.tx;
        const y = (1 - e) ** 2 * f.sy + 2 * (1 - e) * e * f.c1y + e * e * f.ty;
        let size = f.size * (0.2 + 0.8 * e);
        if (p >= 1) {
          if (!f.landed) { f.landed = true; pop(); }
          const pp = (t - f.t0 - f.dur) / 0.2;
          if (pp >= 1) { f.baked = true; drawImg(sg, f.img, f.tx, f.ty, f.size, f.rotEnd); continue; }
          size *= 1 + 0.1 * Math.sin(pp * Math.PI);
        }
        drawImg(g, f.img, x, y, size, f.rotEnd + (f.rot0 - f.rotEnd) * (1 - e));
      }
    }

    // the flowers spread out a little, then fall down the screen (bottom ones first), uncovering the page
    function drawReveal(t) {
      if (reduceMotion) { g.drawImage(settled, 0, 0, VW, VH); return; }
      const k = t - TR, mx = VW / 2, my = VH / 2;
      const spread = easeOutCubic(clamp(k / 0.45, 0, 1));
      const grav = VH * 2.3;
      let alive = 0;
      for (const f of flowers) {
        if (f.fallAt == null) {
          f.fallAt = 0.35 + (f.ty / VH < 0 ? 0 : 1 - clamp(f.ty / VH, 0, 1)) * 0.55 + Math.random() * 0.5;
          f.spin = rand(-2.6, 2.6);
          f.drift = rand(-0.06, 0.06) * VW;
          f.wob = rand(2, 4);
        }
        const x0 = f.tx + (f.tx - mx) * 0.07 * spread, y0 = f.ty + (f.ty - my) * 0.07 * spread;
        const size = f.size * (1 + 0.07 * spread);
        const ft = Math.max(0, k - f.fallAt);
        const y = y0 + 0.5 * grav * ft * ft - (ft > 0 ? VH * 0.05 * Math.min(1, ft * 4) : 0); // tiny hop, then drop
        if (y - size / 2 > VH) continue;
        alive++;
        const x = x0 + f.drift * ft + Math.sin(ft * f.wob) * size * 0.12 * Math.min(1, ft * 2);
        drawImg(g, f.img, x, y, size, f.rotEnd + f.spin * ft);
      }
      if ((!alive && k > 0.5) || k > 3.6) finish();
    }

    function finish() {
      if (finished) return;
      finished = true;
      removeEventListener("resize", onResize);
      removeEventListener("keydown", onKey);
      root.remove();
      onDone();
    }

    requestAnimationFrame(frame);
  }

  window.GiftIntro = { start };
})();
