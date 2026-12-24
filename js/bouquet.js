/* ==========================================================================
   bouquet.js — the bouquet, drawn in ascii on a <canvas>.

   the renderer is ported from bouquet.py (v2): point clouds + little
   rasterised flower discs, a z-buffer, ascii shading and xterm-256 colours.

   the wrap is the original bouquet.py one: a pink paper cone with a lavender
   band and printed hearts, a cream cuff, two crinkly tissue collars, a ribbon
   with a bow, curly ribbon tails, a swinging heart gift tag, twine and stems.

   the flowers are all purple: big purple hibiscus (with their long stamens),
   lavender + violet roses, delphinium spikes, lupines, campanula stars,
   purple hydrangea, button mums, eucalyptus and baby's breath.

   keys (click the bouquet first):  space pause | + / - speed | r 360° ↔ sway | n next message
   ========================================================================== */
(() => {
  "use strict";

  const canvas = document.getElementById("bouquetCanvas");
  if (!canvas) return;
  const screenEl = document.getElementById("bouquetScreen");
  const msgEl = document.getElementById("bouquetMsg");
  const sigEl = document.getElementById("bouquetSig");
  const ctx = canvas.getContext("2d");

  const SITE = window.SITE || {};
  const BQ = SITE.bouquet || {};
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TO_NAME = BQ.showName ? SITE.herName ?? "" : ""; // no text in the drawing unless bouquet.showName: true
  const MESSAGES = Array.isArray(BQ.messages) && BQ.messages.length ? BQ.messages : [""];
  const SPEED = BQ.spin ?? 0.55;
  const TILT = BQ.tilt ?? 0.30;
  const CAM_DIST = Math.max(0.5, BQ.cameraDistance ?? 4.0);
  const INTRO = (BQ.intro ?? true) && !reduceMotion;
  const SWAY_AMP = 0.7; // radians either side of the front view
  const ROLL = BQ.lean ?? 0.0;
  const ZOOM = Math.min(1.25, Math.max(0.6, BQ.size ?? 1.0)); // how big the bouquet is drawn (height-wise)
  const DARK_CORE = BQ.darkCore ?? false;          // dark shading between the flowers
  const FPS = 30;
  const FONT = '"Courier New", Courier, monospace';

  if (sigEl) sigEl.textContent = BQ.signature || "";

  const NUM_HEARTS = 16, NUM_PETALS = 26, TYPE_CPS = 28.0;
  const HEART = "\u2665";

  /* ---------- palettes (xterm-256 indices, dark → light) ---------- */
  // flowers — all purple
  const HIB_PURPLE = [53, 90, 91, 127, 128, 164, 165, 171, 177, 213, 219];
  const HIB_LILAC = [54, 91, 92, 128, 134, 135, 171, 177, 183, 219, 225];
  const HIB_VIOLET = [54, 55, 92, 93, 129, 135, 141, 171, 177, 183];
  const HIB_EYE = [52, 52, 88, 89, 125, 161];
  const HIB_STAMEN = [89, 125, 126, 162, 163, 169, 170];
  const HIB_POLLEN = [136, 178, 214, 220, 227, 229];
  const ROSE_LAV = [54, 97, 103, 140, 147, 183, 189];
  const ROSE_PLUM = [53, 89, 90, 96, 133, 139, 176, 182];
  const ROSE_VIOLET = [54, 55, 91, 97, 98, 134, 141, 183];
  const DELPH_PERI = [17, 18, 61, 62, 63, 105, 111, 147];
  const DELPH_LAV = [54, 55, 97, 98, 134, 140, 141, 183];
  const DELPH_VIOLET = [17, 18, 55, 56, 57, 63, 99, 141];
  const LUPINE = [53, 54, 55, 91, 92, 97, 98, 134, 140, 176];
  const LUP_TIP = [58, 101, 107, 143, 144, 150, 187, 193];
  const BELL_LAV = [54, 60, 97, 98, 104, 140, 141, 147, 183];
  const BELL_PURPLE = [54, 55, 91, 97, 98, 134, 140, 141, 177, 183];
  const BELL_PALE = [60, 103, 140, 146, 183, 189, 225];
  const BELL_CENTER = [146, 188, 189, 230, 231];
  const HYDRANGEA = [55, 61, 62, 98, 104, 105, 141, 147, 183];
  const POM_PURPLE = [54, 55, 91, 92, 98, 134, 135, 171];
  const POM_LILAC = [96, 133, 139, 140, 176, 177, 183];
  const GREENS = [22, 28, 28, 34, 35, 71, 77, 114];
  const EUCALYPTUS = [22, 28, 29, 35, 65, 72, 107, 108, 114];
  const STEM = GREENS;
  const CORE_DARK = [53, 53, 54, 54, 55, 91];   // deep purple shadow between the flowers (blends into the page)
  // the wrap — straight from bouquet.py
  const PAPER_PINK = [95, 132, 168, 174, 211, 217, 224];
  const PAPER_LAV = [97, 103, 140, 146, 183, 189, 225];
  const PAPER_CREAM = [101, 137, 144, 180, 187, 223, 230, 231];
  const TISSUE = [138, 175, 181, 218, 224, 225, 231];
  const TISSUE_LAV = [97, 103, 140, 147, 183, 189, 225];
  const RIBBON = [52, 88, 124, 160, 197, 204, 217, 231];
  const HEART_PRINT = [89, 125, 161, 197];
  const TWINE = [94, 137, 180, 223];
  const TAG_PAL = [137, 180, 187, 223, 230, 231];
  const CUT_END = [151, 187, 230];
  // particles + text
  const HEART_COLORS = [161, 197, 204, 205, 211, 218];
  const PETAL_COLORS = [134, 140, 141, 177, 183, 189, 225];
  const MSG_COLORS = [97, 134, 140, 141, 183, 189, 225, 189, 183, 141];

  // xterm-256 index → css colour
  const XTERM = (() => {
    const out = [
      [0, 0, 0], [128, 0, 0], [0, 128, 0], [128, 128, 0], [0, 0, 128], [128, 0, 128], [0, 128, 128], [192, 192, 192],
      [128, 128, 128], [255, 0, 0], [0, 255, 0], [255, 255, 0], [0, 0, 255], [255, 0, 255], [0, 255, 255], [255, 255, 255],
    ];
    const lv = [0, 95, 135, 175, 215, 255];
    for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) out.push([lv[r], lv[g], lv[b]]);
    for (let i = 0; i < 24; i++) { const v = 8 + 10 * i; out.push([v, v, v]); }
    return out.map(([r, g, b]) => `rgb(${r},${g},${b})`);
  })();

  const SHADE = ".:-=+*%@";
  const FLORET_SHADE = ".,:*o%@";
  const POM_SHADE = ".:o%@@";
  const PETAL_SHADE = ".:+*#%";
  const HIB_SHADE = ".:-=*%@@";
  const CORE_SHADE = " .,:;";
  const PETAL_CHARS = ",'`.";

  const PI = Math.PI, TWO_PI = 2 * Math.PI;
  const PIVOT_Y = 0.24, TOP_Y = 1.24, INV_2PI = 1 / TWO_PI, AMBIENT = 0.36;
  const LAYOUT_W = 3.6, LAYOUT_H = 2.0; // scene size in world units (for fitting the grid)
  const OFFSET_X = 0.0;
  const [LX, LY, LZ] = norm([-0.45, 0.6, 0.66]);

  const CEN = [0.0, 0.14, 0.0], DOME = 0.68, CORE_R = 0.50;
  const NECK = [0.0, -0.10, 0.0], STEM_CUT = 0.24;
  // the paper cone (bouquet.py)
  const Y0 = -0.30, Y1 = 0.30, R0 = 0.05, R1 = 0.44;
  const KC = (R1 - R0) / (Y1 - Y0);
  const BY = -0.06; // ribbon height

  const ROSE = 0, BELL = 1, BELLDOWN = 2, HIBISCUS = 3;
  const SPEC = {
    //            centre  base  slope  cup  petals  centre palette
    [ROSE]: [0.0, 0.50, 0.0, 0.45, 0, null],
    [BELL]: [0.14, 0.46, 0.40, 0.35, 5, BELL_CENTER],
    [HIBISCUS]: [0.24, 0.50, 0.62, 0.18, 5, HIB_EYE],
  };
  const NTAB = 96;
  const LEAF_OFFS = [[-0.7, 0.0], [-0.3, -0.45], [-0.3, 0.0], [-0.3, 0.45], [0.1, -0.5], [0.1, 0.0], [0.1, 0.5], [0.5, 0.0]];

  /* ---------- little maths helpers ---------- */
  function norm(v) {
    const m = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1.0;
    return [v[0] / m, v[1] / m, v[2] / m];
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function basis(axis) {
    const helper = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(helper, axis));
    return [u, cross(axis, u)];
  }
  const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const pmod = (a, b) => ((a % b) + b) % b;
  const trunc = Math.trunc;
  const rad = (d) => (d * PI) / 180;
  // az: 0 = front (toward you), 90 = right, -90 = left, 180 = back.  el: up from horizontal.
  const dirAt = (az, el) => [Math.cos(rad(el)) * Math.sin(rad(az)), Math.sin(rad(el)), Math.cos(rad(el)) * Math.cos(rad(az))];
  function easeOutBack(x) {
    x = clamp(x, 0, 1);
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
  }
  // world → camera. pivot=true for positions, false for directions/normals
  function xf(v, pivot) {
    const m = cam.m, x = v[0], y = pivot ? v[1] - PIVOT_Y : v[1], z = v[2];
    return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
  }
  const coneR = (y) => Math.max(R0, R0 + KC * (y - Y0));
  function onCone(xo, y, lift) { // wrap a flat (x, y) spot at the front of the cone onto its surface
    const r = coneR(y);
    const phi = clamp(xo / r, -1.5, 1.5);
    const sp = Math.sin(phi), cp = Math.cos(phi);
    return [r * sp, r * cp + lift, norm([sp, -KC, cp])];
  }

  function makeRng(seed) {
    let a = seed >>> 0;
    const random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      random,
      uniform: (lo, hi) => lo + (hi - lo) * random(),
      choice: (arr) => arr[Math.floor(random() * arr.length)],
      gauss: () => {
        let u = 0;
        while (u === 0) u = random();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(TWO_PI * random());
      },
    };
  }

  /* ---------- rasterised flowers (hibiscus, roses, campanula) ---------- */
  function tables(kind, petals) {
    const reach = [], tone = [];
    for (let i = 0; i < NTAB; i++) {
      const ph = ((i + 0.5) / NTAB) * TWO_PI;
      let r = 1.0, tn = 0.0;
      if (kind === ROSE) {
        r = 0.90 + 0.10 * Math.cos(5 * ph);
      } else if (kind === BELL) { // five broad, slightly pointed petals
        const c = Math.abs(Math.cos((petals * ph) / 2));
        r = 0.55 + 0.45 * c ** 1.6;
        tn = 0.12 * (c - 0.5);
      } else if (kind === HIBISCUS) { // five big round overlapping petals, ruffled edge, dark seams
        const c = Math.abs(Math.cos((petals * ph) / 2));
        r = 0.80 + 0.20 * c ** 0.45 + 0.035 * Math.sin(29 * ph);
        tn = 0.10 * (c - 0.5) - 0.40 * Math.exp(-((c / 0.14) ** 2)) + 0.05 * Math.sin(41 * ph);
      }
      reach.push(r);
      tone.push(tn);
    }
    return [reach, tone];
  }
  function makeFlower(kind, pos, axis, pal, R, seed, delay) {
    const [u, v] = basis(axis);
    const [cr, base, slope, cup, petals, cpal] = SPEC[kind] || [0.0, 0.5, 0.0, 0.0, 0, null];
    const [reach, tone] = tables(kind, petals);
    return { kind, pos, axis, pal, R, seed, delay, u, v, cr, base, slope, cup, cpal, reach, tone };
  }

  /* ======================================================================
     THE SCENE
     ====================================================================== */
  function buildScene(density) {
    const rnd = makeRng(21);
    const K = clamp(density, 0.6, 1.6);
    const n1 = (n) => Math.max(3, trunc(n * K));
    const pts = [];
    // point: x y z | normal | palette | tone | two-sided | char override | z-bias | appear time | shade ramp | cell fill
    const P = (q, n, pal, tone = 0, two = true, ov = null, zb = 0, appear = 0, ramp = SHADE, fill = false) =>
      pts.push([q[0], q[1], q[2], n[0], n[1], n[2], pal, tone, two, ov, zb, appear, ramp, fill]);
    const P0 = (x, y, z, n, pal, tone = 0, two = true, ov = null, zb = 0) => P([x, y, z], n, pal, tone, two, ov, zb);
    const flowers = [];

    /* --- flowers on the dome. hibiscus first, one at each quarter, so one always faces you --- */
    const placed = [];
    const fits = (pos, R, f) => placed.every(([q, Rq]) => dist(pos, q) >= f * (R + Rq));
    const HIBS = [[0, 34, HIB_PURPLE], [95, 42, HIB_LILAC], [185, 32, HIB_VIOLET], [270, 40, HIB_PURPLE], [45, 72, HIB_LILAC]];
    const slots = [];
    HIBS.forEach(([az, el, pal]) => {
      const d = dirAt(az + rnd.uniform(-8, 8), el + rnd.uniform(-5, 5));
      const R = el > 60 ? 0.19 : 0.25;
      const pos = add(CEN, d, DOME * 1.04);
      placed.push([pos, R]);
      slots.push([HIBISCUS, pal, R, pos, d]);
    });

    const wish = [];
    for (const pal of [ROSE_LAV, ROSE_PLUM, ROSE_VIOLET, ROSE_LAV, ROSE_PLUM, ROSE_VIOLET, ROSE_LAV]) wish.push([ROSE, pal, 0.15, 1.0]);
    for (const pal of [BELL_LAV, BELL_PURPLE, BELL_PALE, BELL_LAV, BELL_PURPLE, BELL_LAV, BELL_PALE, BELL_PURPLE]) wish.push([BELL, pal, 0.095, 1.05]);
    for (let i = 0; i < 4; i++) wish.push(["hydra", HYDRANGEA, 0.12, 0.97]);
    for (let i = 0; i < 12; i++) wish.push(["pom", i % 3 === 1 ? POM_LILAC : POM_PURPLE, 0.05, 1.08]);

    const shi = Math.sin(rad(84));
    for (const [kind, pal, R, radial] of wish) {
      const slo = Math.sin(rad(kind === "pom" ? 20 : 10));
      let factor = 0.84, pos = null, d = null;
      for (let attempt = 0; attempt < 480; attempt++) {
        if (attempt && attempt % 80 === 0) factor *= 0.92;
        const s = rnd.uniform(slo, shi);
        const c = Math.sqrt(1 - s * s);
        const az = rnd.uniform(0, TWO_PI);
        d = [c * Math.cos(az), s, c * Math.sin(az)];
        pos = add(CEN, d, DOME * radial * rnd.uniform(0.97, 1.04));
        if (fits(pos, R, factor)) break;
      }
      placed.push([pos, R]);
      slots.push([kind, pal, R, pos, d]);
    }
    slots.sort((a, b) => a[4][1] - b[4][1]);

    slots.forEach(([kind, pal, R, pos, d], rank) => {
      const delay = 0.45 + rank * 0.06 + rnd.uniform(0, 0.12);
      const axis = norm([d[0] + rnd.uniform(-0.15, 0.15), d[1] + rnd.uniform(-0.05, 0.18), d[2] + rnd.uniform(-0.15, 0.15)]);
      // stem down to the neck (only the bit above the collar shows)
      const base = add(pos, axis, -0.03);
      if (base[1] > STEM_CUT) {
        const tcut = (base[1] - STEM_CUT) / (base[1] - NECK[1]);
        const ns = n1(18);
        for (let j = 0; j < ns; j++) {
          const tt = (tcut * j) / (ns - 1);
          P([base[0] + (NECK[0] - base[0]) * tt, base[1] + (NECK[1] - base[1]) * tt, base[2] + (NECK[2] - base[2]) * tt],
            [axis[0], 0, axis[2]], STEM, -0.25, true, null, 0, delay - 0.3);
        }
      }
      if (kind === "hydra") { // purple hydrangea ball
        for (let k = 0, cnt = n1(150); k < cnt; k++) {
          const v = norm([rnd.gauss(), rnd.gauss(), rnd.gauss()]);
          const ov = rnd.random() < 0.4 ? rnd.choice("*+x*") : null;
          P(add(pos, v, R * rnd.uniform(0.82, 1.0)), v, pal, rnd.uniform(-0.08, 0.14), false, ov, 0, delay + rnd.uniform(0, 0.5));
        }
        return;
      }
      if (kind === "pom") { // button mum
        for (let k = 0, cnt = n1(55); k < cnt; k++) {
          const v = norm([rnd.gauss(), rnd.gauss(), rnd.gauss()]);
          const ov = rnd.random() < 0.45 ? rnd.choice("@%*") : null;
          P(add(pos, v, R * rnd.uniform(0.85, 1.0)), v, pal, rnd.uniform(-0.08, 0.08), false, ov, 0, delay, POM_SHADE);
        }
        return;
      }
      const fl = makeFlower(kind, pos, kind === HIBISCUS ? norm([d[0], d[1] + 0.12, d[2]]) : axis, pal, R, rnd.uniform(0, 6.28), delay);
      flowers.push(fl);
      if (kind === HIBISCUS) { // the long staminal column with a pollen tip
        const a = fl.axis, [bu] = basis(a);
        const ns = n1(12), len = R * 1.05;
        for (let j = 0; j < ns; j++) {
          const u = j / (ns - 1);
          const q = add(add(pos, a, R * fl.cup * 0.6 + len * u), bu, 0.25 * R * u * u);
          P(q, a, HIB_STAMEN, 0.05, true, j % 3 ? null : ":", 0.03, delay + 0.7);
        }
        const tip = add(add(pos, a, R * fl.cup * 0.6 + len), bu, 0.25 * R);
        for (let k = 0; k < 7; k++) {
          const v = norm([rnd.gauss(), rnd.gauss(), rnd.gauss()]);
          P(add(tip, v, R * 0.12), v, HIB_POLLEN, 0.15, false, k < 4 ? "*" : "o", 0.04, delay + 0.8);
        }
      }
    });

    /* --- loose purple florets packing the gaps between flowers --- */
    const FACE_PALS = [DELPH_LAV, DELPH_VIOLET, DELPH_PERI, POM_PURPLE, BELL_LAV, POM_LILAC, ROSE_LAV];
    for (let i = 0, nFace = n1(170); i < nFace; i++) {
      const s0 = rnd.uniform(Math.sin(rad(8)), Math.sin(rad(80))), c0 = Math.sqrt(1 - s0 * s0), az = rnd.uniform(0, TWO_PI);
      const d = [c0 * Math.cos(az), s0, c0 * Math.sin(az)];
      const fc = add(CEN, d, rnd.uniform(0.56, 0.64));
      const n = norm([d[0] + rnd.uniform(-0.3, 0.3), d[1] + rnd.uniform(-0.2, 0.3), d[2] + rnd.uniform(-0.3, 0.3)]);
      const pal = rnd.choice(FACE_PALS);
      const appear = 1.0 + rnd.uniform(0, 1.4);
      const [fu, fv] = basis(n);
      const fr = rnd.uniform(0.022, 0.032);
      P(add(fc, n, 0.004), n, pal, 0.04, true, null, 0.004, appear, FLORET_SHADE);
      for (let m = 0; m < 5; m++) {
        const ang = (m / 5) * TWO_PI + i;
        P([fc[0] + (fu[0] * Math.cos(ang) + fv[0] * Math.sin(ang)) * fr,
           fc[1] + (fu[1] * Math.cos(ang) + fv[1] * Math.sin(ang)) * fr,
           fc[2] + (fu[2] * Math.cos(ang) + fv[2] * Math.sin(ang)) * fr], n, pal, rnd.uniform(-0.16, -0.02), true, null, 0, appear, FLORET_SHADE);
      }
    }

    /* --- delphinium + lupine spikes, rising out all the way round --- */
    function spike(az, el, L, pal, budPal, delay, o = {}) {
      const d = dirAt(az + rnd.uniform(-4, 4), el + rnd.uniform(-3, 3));
      const base = add(CEN, d, o.start ?? 0.50);
      const step = o.step ?? 0.024;
      const rings = Math.max(8, trunc((L / step) * Math.min(K, 1.2)));
      const r0 = o.r0 ?? 0.07, fr0 = o.fr ?? 0.026, tipAt = o.tipAt ?? 0.82, per = o.per ?? 6, bend = o.bend ?? 0.25;
      for (let i = 0; i < rings; i++) {
        const u = i / (rings - 1);
        const p = [base[0] + d[0] * L * u, base[1] + d[1] * L * u + bend * L * u * u * 0.5, base[2] + d[2] * L * u];
        const a = norm([d[0], d[1] + bend * u, d[2]]);
        const [bu, bv] = basis(a);
        const rs = r0 * (1 - u) ** 0.7 + 0.010;
        const bud = u > tipAt;
        const nflo = bud ? 3 : per;
        const appear = delay + u * 1.1;
        for (let k = 0; k < nflo; k++) {
          const th = (k / nflo) * TWO_PI + i * 1.15;
          const ct = Math.cos(th), st = Math.sin(th);
          const rd = [bu[0] * ct + bv[0] * st, bu[1] * ct + bv[1] * st, bu[2] * ct + bv[2] * st];
          const fc = add(p, rd, rs);
          const n = norm([rd[0] + a[0] * 0.4, rd[1] + a[1] * 0.4, rd[2] + a[2] * 0.4]);
          if (bud) { P(fc, n, budPal, rnd.uniform(-0.06, 0.04), true, null, 0, appear, FLORET_SHADE); continue; }
          const [fu, fv] = basis(n);
          const fr = fr0 * (1 - 0.45 * u);
          P(add(fc, n, 0.004), n, pal, 0.04, true, null, 0.004, appear, FLORET_SHADE);
          for (let m = 0; m < 5; m++) {
            const ang = (m / 5) * TWO_PI + th;
            const q = [
              fc[0] + (fu[0] * Math.cos(ang) + fv[0] * Math.sin(ang)) * fr,
              fc[1] + (fu[1] * Math.cos(ang) + fv[1] * Math.sin(ang)) * fr,
              fc[2] + (fu[2] * Math.cos(ang) + fv[2] * Math.sin(ang)) * fr,
            ];
            P(q, n, pal, rnd.uniform(-0.16, -0.02), true, null, 0, appear, FLORET_SHADE);
          }
        }
      }
    }
    const SPIKE_PALS = [DELPH_LAV, DELPH_VIOLET, DELPH_PERI, DELPH_LAV, DELPH_VIOLET, DELPH_LAV, DELPH_PERI];
    SPIKE_PALS.forEach((pal, i) => spike((i / 7) * 360 + 20, rnd.uniform(58, 76), rnd.uniform(0.40, 0.52), pal, pal, 0.6 + i * 0.07));
    const LUP = { r0: 0.045, fr: 0.013, step: 0.013, per: 7, tipAt: 0.72, start: 0.52, bend: 0.2 };
    spike(70, 55, 0.34, LUPINE, LUP_TIP, 1.2, LUP);
    spike(235, 58, 0.32, LUPINE, LUP_TIP, 1.3, LUP);

    /* --- eucalyptus sprigs (bouquet.py) --- */
    const leaf = (q, e, f, ln, wd, tone) => {
      const n = norm(cross(e, f));
      for (const [a, b] of LEAF_OFFS) {
        P([q[0] + e[0] * a * ln + f[0] * b * wd, q[1] + e[1] * a * ln + f[1] * b * wd, q[2] + e[2] * a * ln + f[2] * b * wd],
          n, EUCALYPTUS, tone - 0.10 + 0.10 * a - 0.05 * Math.abs(b), true, null, 0, 0.3);
      }
    };
    for (let i = 0; i < 10; i++) {
      const az = ((i + rnd.uniform(0.0, 0.8)) / 10) * TWO_PI;
      const c = Math.cos(az), s = Math.sin(az);
      const d = norm([c, rnd.uniform(0.15, 0.7), s]);
      const side = [-s, 0, c];
      const base = [0.30 * c, 0.27, 0.30 * s];
      const Ls = rnd.uniform(0.42, 0.58), droop = rnd.uniform(0.10, 0.22);
      const sp = (u) => [base[0] + d[0] * Ls * u, base[1] + d[1] * Ls * u - droop * u * u, base[2] + d[2] * Ls * u];
      const nst = n1(12);
      for (let j = 0; j < nst; j++) P(sp(j / (nst - 1)), [c, 0.3, s], EUCALYPTUS, -0.2, true, null, 0, 0.3);
      for (let k = 0; k < 6; k++) {
        const u = 0.28 + 0.12 * k;
        const p = sp(u), p2 = sp(Math.min(1, u + 0.05));
        const tang = norm([p2[0] - p[0], p2[1] - p[1], p2[2] - p[2]]);
        for (const sgn of [-1, 1]) {
          const e = norm([tang[0] + side[0] * sgn * 0.9, tang[1], tang[2] + side[2] * sgn * 0.9]);
          let f = norm(cross(e, [0, 1, 0]));
          if (f[0] === 0 && f[1] === 0 && f[2] === 0) f = basis(e)[0];
          leaf(add(p, e, 0.03), e, f, 0.062 - (0.012 * k) / 5, 0.034, rnd.uniform(-0.08, 0.08));
        }
      }
    }

    /* --- big green leaves (bouquet.py) --- */
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TWO_PI + rnd.uniform(-0.1, 0.1);
      const c = Math.cos(a), s = Math.sin(a);
      const base = [0.30 * c, 0.27, 0.30 * s];
      const d = norm([c, 0.30 + rnd.uniform(-0.1, 0.15), s]);
      const side = [-s, 0, c];
      const n = norm(cross(side, d));
      const Ll = rnd.uniform(0.30, 0.40), W = 0.075;
      const nu = n1(24), nv = n1(9) | 1;
      for (let ti = 0; ti < nu; ti++) {
        const t = ti / (nu - 1);
        const wid = W * Math.sin(PI * t ** 0.85) * (1 + 0.10 * Math.sin(26 * t));
        for (let wi = 0; wi < nv; wi++) {
          const w = (wi / (nv - 1)) * 2 - 1;
          const rib = wi === nv >> 1 ? 0.22 : 0.0;
          P0(base[0] + d[0] * Ll * t + side[0] * wid * w + n[0] * 0.03 * w * w,
            base[1] + d[1] * Ll * t - 0.16 * t * t + n[1] * 0.03 * w * w,
            base[2] + d[2] * Ll * t + side[2] * wid * w + n[2] * 0.03 * w * w,
            n, GREENS, rib - 0.28 - 0.15 * Math.abs(w));
        }
      }
    }

    /* ================= THE WRAP (bouquet.py) ================= */
    // paper cone: pink, with a lavender band spiralling round it and a cream cuff
    const rings = n1(52);
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1);
      const r = R0 + (R1 - R0) * t;
      const cnt = Math.max(10, trunc(170 * r * K));
      for (let j = 0; j < cnt; j++) {
        const ph = ((j + rnd.random() * 0.9) / cnt) * TWO_PI;
        const c = Math.cos(ph), s = Math.sin(ph);
        const cuff = t > 0.9;
        let rr = r * (1 + 0.05 * (0.3 + 0.7 * t) * Math.sin(7 * ph + 1.3 * t));
        if (cuff) rr *= 1 + (0.08 * (t - 0.9)) / 0.1;
        const y = Y0 + (Y1 - Y0) * t + 0.045 * (Math.abs(Math.sin(5 * ph + 0.3)) - 0.55) * t ** 4;
        const d = pmod(ph - (0.7 + 2.1 * t) + PI, TWO_PI) - PI;
        let tone = 0.30 + 0.17 * Math.cos(7 * ph + 1.3 * t) - 0.14 * (1 - t);
        let pal;
        if (cuff) { pal = PAPER_CREAM; tone += 0.10; }
        else if (Math.abs(d) < 0.55) {
          pal = PAPER_LAV;
          if (Math.abs(Math.abs(d) - 0.55) < 0.05) tone += 0.30;
        } else pal = PAPER_PINK;
        P0(rr * c, y, rr * s, norm([c, -KC, s]), pal, tone);
      }
    }
    // little hearts printed on the paper
    for (let k = 0; k < 7; k++) {
      const t = 0.14 + 0.11 * k;
      const r = R0 + (R1 - R0) * t;
      const cnt = Math.max(5, trunc(r * 17 * K));
      for (let j = 0; j < cnt; j++) {
        const ph = ((j + 0.5 * (k % 2)) / cnt) * TWO_PI;
        const d = pmod(ph - (0.7 + 2.1 * t) + PI, TWO_PI) - PI;
        if (Math.abs(d) < 0.68) continue;
        const c = Math.cos(ph), s = Math.sin(ph);
        const rr = r * (1 + 0.05 * (0.3 + 0.7 * t) * Math.sin(7 * ph + 1.3 * t)) * 1.012;
        P0(rr * c, Y0 + (Y1 - Y0) * t, rr * s, norm([c, -KC, s]), HEART_PRINT, 0.30, false, HEART, 0.03);
      }
    }
    // crinkly tissue collars
    const collar = (ya, yb, ra, rb, nrings, kCnt, pal, crink, rimAmp, phase) => {
      const nr = n1(nrings);
      const slope = (rb - ra) / (yb - ya);
      for (let i = 0; i < nr; i++) {
        const t = i / (nr - 1);
        const r = ra + (rb - ra) * t ** 0.8;
        const cnt = Math.max(10, trunc(kCnt * r * K));
        for (let j = 0; j < cnt; j++) {
          const ph = ((j + rnd.random()) / cnt) * TWO_PI;
          const c = Math.cos(ph), s = Math.sin(ph);
          const rr = r * (1 + crink * t * (Math.sin(9 * ph + 3 * t + phase) + 0.5 * Math.sin(23 * ph + phase)));
          const y = ya + (yb - ya) * t + rimAmp * t ** 3 * (Math.abs(Math.sin(6.5 * ph + phase)) - 0.5);
          const tone = 0.18 + 0.22 * Math.cos(9 * ph + 3 * t + phase) + 0.10 * Math.sin(23 * ph) - 0.10 * (1 - t);
          P0(rr * c, y, rr * s, norm([c, -slope * 0.8, s]), pal, tone);
        }
      }
    };
    collar(0.24, 0.45, 0.34, 0.66, 18, 120, TISSUE, 0.07, 0.07, 0.4);
    collar(0.24, 0.56, 0.32, 0.50, 14, 100, TISSUE_LAV, 0.06, 0.06, 2.0);
    // ribbon band
    const br = coneR(BY) + 0.012;
    for (let j = 0, nbr = n1(110); j < nbr; j++) {
      const ph = (j / nbr) * TWO_PI;
      const c = Math.cos(ph), s = Math.sin(ph);
      for (const dy of [-0.016, -0.005, 0.005, 0.016]) {
        const rr = br + KC * dy;
        P0(rr * c, BY + dy, rr * s, [c, -0.1, s], RIBBON, 0.28 + 0.12 * Math.sin(3 * ph) + (dy === 0.005 ? 0.12 : 0.0));
      }
    }
    // the bow
    const k0y = BY, k0z = coneR(BY) + 0.03;
    const e1 = [1, 0, 0], e2 = norm([0, 1, KC]), nB = norm([0, -KC, 1]);
    const bow = (xx, yy, hh) => [
      xx * e1[0] + yy * e2[0] + nB[0] * hh,
      k0y + xx * e1[1] + yy * e2[1] + nB[1] * hh,
      k0z + xx * e1[2] + yy * e2[2] + nB[2] * hh,
    ];
    {
      const L = 0.20, W = 0.075, nu = n1(24), nv = n1(9);
      for (const side of [-1, 1]) {
        const alpha = 0.42;
        const dx2 = side * Math.cos(alpha), dy2 = Math.sin(alpha);
        const px = -dy2, py = dx2;
        for (let iu = 0; iu < nu; iu++) {
          const u = 0.06 + (0.94 * iu) / (nu - 1);
          const wv = W * Math.max(0, Math.sin(PI * u ** 0.8)) ** 0.8 * Math.min(1, 0.35 + u * 1.2);
          for (let iv = 0; iv < nv; iv++) {
            const v = (iv / (nv - 1)) * 2 - 1;
            const tone = 0.26 - 0.34 * (1 - Math.abs(v)) * Math.sin(PI * u) + (Math.abs(v) > 0.8 ? 0.10 : 0.0);
            P(bow(dx2 * L * u + px * wv * v, dy2 * L * u + py * wv * v, 0.010), nB, RIBBON, tone, true, null, 0.01);
          }
        }
      }
      for (let i = 0; i < 6; i++) { // the knot
        for (let j = 0; j < 6; j++) {
          P(bow(((i / 5) * 2 - 1) * 0.030, ((j / 5) * 2 - 1) * 0.026, 0.020), nB, RIBBON, 0.40 - (0.08 * j) / 5, true, null, 0.02);
        }
      }
    }
    // stems poking out the bottom + twine
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TWO_PI + rnd.uniform(-0.2, 0.2);
      const ca = Math.cos(a), sa = Math.sin(a);
      const spread = rnd.uniform(0.02, 0.07);
      const ey = -0.56 - rnd.uniform(0, 0.03);
      const ns = n1(26);
      for (let j = 0; j < ns; j++) {
        const t = j / (ns - 1);
        const r = 0.02 + (spread - 0.02) * t;
        P0(r * ca, Y0 + 0.04 + (ey - Y0 - 0.04) * t, r * sa, [ca, 0, sa], GREENS, 0.0);
      }
      P0(spread * ca, ey, spread * sa, [ca, -1, sa], CUT_END, 0.2, true, "o", 0.01);
    }
    for (const yy of [-0.43, -0.445]) {
      for (let j = 0; j < 24; j++) {
        const ph = (j / 24) * TWO_PI;
        P0(0.055 * Math.cos(ph), yy, 0.055 * Math.sin(ph), [Math.cos(ph), 0, Math.sin(ph)], TWINE, 0.25, true, null, 0.02);
      }
    }

    /* --- baby's breath, sparkles, fireflies, background stars --- */
    const babies = [];
    for (let i = 0, nbb = n1(110); i < nbb; i++) {
      const a = rnd.random() * TWO_PI, el = rnd.uniform(0.15, 1.45), rr = rnd.uniform(0.66, 0.92);
      babies.push([rr * Math.cos(a) * Math.cos(el), CEN[1] + rr * Math.sin(el), rr * Math.sin(a) * Math.cos(el), rnd.uniform(0, 6.28)]);
    }
    const sparkles = [];
    for (let i = 0; i < 40; i++) {
      const a = rnd.random() * TWO_PI, rr = rnd.uniform(0.85, 1.1);
      sparkles.push([rr * Math.cos(a), rnd.uniform(-0.3, 1.05), rr * Math.sin(a), rnd.uniform(0, 6.28), rnd.uniform(1.5, 4.0)]);
    }
    const flies = [];
    for (let i = 0; i < 12; i++) {
      flies.push([rnd.uniform(0.9, 1.2), rnd.uniform(-0.2, 0.95), rnd.uniform(0.4, 0.9) * rnd.choice([-1, 1]), rnd.uniform(0, 6.28)]);
    }
    const stars = [];
    for (let i = 0; i < 70; i++) stars.push([rnd.random(), rnd.random(), rnd.uniform(0, 6.28), rnd.uniform(0.6, 2.2)]);
    return { pts, flowers, babies, sparkles, flies, stars, K };
  }

  /* ---------- things that move every frame: ribbon tails + gift tag (bouquet.py) ---------- */
  function dynamicPoints(t, K) {
    const out = [];
    const D = (x, y, z, nn, pal, tone, ov = null, zb = 0.015, two = true) =>
      out.push([x, y, z, nn[0], nn[1], nn[2], pal, tone, two, ov, zb, 0, SHADE, false]);
    const nu = Math.max(8, trunc(24 * K)), nv = Math.max(3, trunc(5 * K));
    for (const side of [-1, 1]) {
      for (let i = 0; i < nu; i++) {
        const u = i / (nu - 1);
        const sway = 0.035 * Math.sin(t * 1.7 + side * 0.9 + u * 2.0) * u;
        const xo = side * (0.040 + 0.065 * u) + sway;
        const y = BY - 0.045 - 0.30 * u;
        for (let j = 0; j < nv; j++) {
          const v = (j / (nv - 1)) * 2 - 1;
          if (u > 1 - 0.14 * (1 - Math.abs(v))) continue;
          const [x, z, nn] = onCone(xo + 0.020 * v, y, 0.016);
          D(x, y, z, nn, RIBBON, 0.28 + 0.2 * Math.sin(5 * u + side) + 0.08 * (1 - Math.abs(v)));
        }
      }
    }
    const nc = Math.max(14, trunc(28 * K));
    for (let k = 0; k < 4; k++) { // curly ribbon
      const side = k % 2 === 0 ? -1 : 1;
      const ph0 = k * 1.3;
      for (let i = 0; i < nc; i++) {
        const u = i / (nc - 1);
        const sway = 0.03 * Math.sin(t * 1.9 + k) * u;
        const xo = side * (0.050 + 0.05 * u + 0.012 * k) + 0.016 * Math.sin(u * PI * 7 + ph0) * (0.3 + u) + sway;
        const y = BY - 0.05 - (0.20 + 0.03 * k) * u;
        const [x, z, nn] = onCone(xo, y, 0.018 + 0.018 * Math.cos(u * PI * 7 + ph0) * u);
        D(x, y, z, nn, RIBBON, 0.32 + 0.2 * Math.cos(u * 20 + k), null, 0.02);
      }
    }
    // swinging gift tag
    const th = 0.16 * Math.sin(t * 1.25);
    const ax = Math.sin(th), ay = -Math.cos(th);
    const px = Math.cos(th), py = Math.sin(th);
    const p0x = 0.0, p0y = BY - 0.02, ls = 0.07;
    const tx = p0x + ax * ls, ty = p0y + ay * ls;
    for (let k = 0; k < 6; k++) {
      const u = k / 5;
      const yy = p0y + ay * ls * u;
      const [x, z, nn] = onCone(p0x + ax * ls * u, yy, 0.040);
      D(x, yy, z, nn, TWINE, 0.0, null, 0.01);
    }
    const hw = 0.050, hh = 0.068;
    const gx = Math.max(5, trunc(6 * K)), gy = Math.max(7, trunc(8 * K));
    for (let i = 0; i < gx; i++) {
      for (let j = 0; j < gy; j++) {
        const qx = ((i / (gx - 1)) * 2 - 1) * hw;
        const qy = (j / (gy - 1)) * 2 * hh;
        const edge = i === 0 || i === gx - 1 || j === 0 || j === gy - 1;
        const yy = ty + py * qx + ay * qy;
        const [x, z, nn] = onCone(tx + px * qx + ax * qy, yy, 0.046);
        D(x, yy, z, nn, TAG_PAL, edge ? 0.0 : 0.26, null, 0.02);
      }
    }
    {
      const yy = ty + ay * hh;
      const [x, z, nn] = onCone(tx + ax * hh, yy, 0.046);
      D(x, yy, z, nn, HEART_PRINT, 0.5, HEART, 0.06, false);
    }
    return out;
  }

  /* ======================================================================
     RENDER STATE
     ====================================================================== */
  let cols = 80, rows = 40, scale = 10, cellW = 6, cellH = 12, cssW = 0, cssH = 0;
  let zbuf = new Float32Array(0), chars = [], colors = new Int16Array(0), fills = new Int16Array(0);
  const buckets = Array.from({ length: 256 }, () => []);
  let scene = null, sceneDensity = null;
  let cam = null;

  /* dark mass inside the bouquet, so gaps between flowers read as shadow */
  function drawCore() {
    const { m, cx, cy, sxs } = cam;
    const [xr, yt, zt] = xf(CEN, true);
    const f = CAM_DIST / (CAM_DIST - zt);
    const fx = cx + xr * f * sxs, fy = cy - yt * f * scale;
    const rx = CORE_R * f * sxs, ry = CORE_R * f * scale;
    const r0 = Math.max(0, trunc(fy - ry) - 1), r1 = Math.min(rows, trunc(fy + ry) + 2);
    for (let row = r0; row < r1; row++) {
      const dy = (row + 0.5 - fy) / ry;
      const c0 = Math.max(0, trunc(fx - rx) - 1), c1 = Math.min(cols, trunc(fx + rx) + 2);
      for (let col = c0; col < c1; col++) {
        const dx = (col + 0.5 - fx) / rx;
        const q = dx * dx + dy * dy;
        if (q >= 1) continue;
        const nzv = Math.sqrt(1 - q);
        const zz = zt + CORE_R * nzv;
        const k = row * cols + col;
        if (zz <= zbuf[k]) continue;
        const ox = dx * CORE_R, oy = -dy * CORE_R, oz = nzv * CORE_R;
        const yw = CEN[1] + m[1] * ox + m[4] * oy + m[7] * oz; // back to world height
        if (yw < 0.27) continue;                                 // only above the tissue collar
        const d = dx * LX - dy * LY + nzv * LZ;
        const b = clamp(0.15 + 0.3 * Math.max(0, d), 0, 0.999);
        zbuf[k] = zz;
        if (DARK_CORE) {
          chars[k] = CORE_SHADE[trunc(b * CORE_SHADE.length)];
          colors[k] = CORE_DARK[trunc(b * CORE_DARK.length)];
        } // otherwise the gaps stay see-through (no dark blob behind the flowers)
      }
    }
  }

  function drawPoints(list, gate) {
    const { m, cx, cy, sxs } = cam;
    const [m00, m01, m02, m10, m11, m12, m20, m21, m22] = m;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p[11] > gate) continue;
      const x = p[0], y = p[1] - PIVOT_Y, z = p[2];
      const xr = m00 * x + m01 * y + m02 * z;
      const yt = m10 * x + m11 * y + m12 * z;
      const zt = m20 * x + m21 * y + m22 * z;
      const f = CAM_DIST / (CAM_DIST - zt);
      const col = trunc(cx + xr * f * sxs);
      const row = trunc(cy - yt * f * scale);
      if (row < 0 || row >= rows || col < 0 || col >= cols) continue;
      const zz = zt + p[10];
      const k = row * cols + col;
      if (zz <= zbuf[k] && !p[13]) continue;
      const nx = p[3], ny = p[4], nz = p[5];
      const nxr = m00 * nx + m01 * ny + m02 * nz;
      const nyt = m10 * nx + m11 * ny + m12 * nz;
      const nzt = m20 * nx + m21 * ny + m22 * nz;
      let d = nxr * LX + nyt * LY + nzt * LZ;
      if (p[8] && d < 0) d = -d * 0.55;
      let b = AMBIENT + 0.70 * (d > 0 ? d : 0) + p[7];
      b = b < 0 ? 0 : b > 0.999 ? 0.999 : b;
      if (p[13]) {
        fills[k] = WRAP_FILL[trunc(b * WRAP_FILL.length)];
        if (zz <= zbuf[k]) continue;
      }
      const pal = p[6];
      zbuf[k] = zz;
      chars[k] = p[9] || p[12][trunc(b * p[12].length)];
      colors[k] = pal[trunc(b * pal.length)];
    }
  }

  function rasterFlower(fl, g, t) {
    const { cx, cy, sxs } = cam;
    const [xr, yt, zt] = xf(fl.pos, true);
    const f = CAM_DIST / (CAM_DIST - zt);
    const fx = cx + xr * f * sxs, fy = cy - yt * f * scale;
    const R = fl.R * g * (1 + 0.03 * Math.sin(t * 1.6 + fl.seed));
    const dim = -0.4 * (1 - clamp((zt + 0.6) / 1.2, 0, 1));
    const pal = fl.pal, npal = pal.length;
    const Rx = R * f * sxs, Ry = R * f * scale;
    const PS = PETAL_SHADE, NP = PS.length;

    if (fl.kind === BELLDOWN) { // hanging bell: rounded shoulder, straight sides, flared scalloped mouth
      const rx = Rx * 0.72, ry = Ry * 0.95;
      if (ry < 0.5) return;
      const r0 = Math.max(0, trunc(fy - ry) - 1), r1 = Math.min(rows, trunc(fy + ry) + 2);
      for (let row = r0; row < r1; row++) {
        const dy = (row + 0.5 - fy) / ry;
        const v = (1 + dy) / 2; // 0 = top, 1 = mouth
        if (v < 0 || v > 1) continue;
        const hw = 0.42 * Math.sin(PI * 0.5 * Math.min(1, v * 2.2 + 0.1)) + 0.22 * Math.max(0, v - 0.6) / 0.4;
        const c0 = Math.max(0, trunc(fx - rx) - 1), c1 = Math.min(cols, trunc(fx + rx) + 2);
        for (let col = c0; col < c1; col++) {
          const dx = (col + 0.5 - fx) / rx;
          if (Math.abs(dx) > hw) continue;
          const xn = dx / hw;
          if (v > 0.88 + 0.12 * Math.cos(2.5 * PI * xn) ** 2) continue;
          const k = row * cols + col;
          if (zt + 0.03 <= zbuf[k]) continue;
          const seam = Math.abs(Math.abs(xn) - 0.4) < 0.1 && v > 0.25 ? -0.15 : 0;
          const rim = Math.abs(xn) > 0.85 || v < 0.05 ? -0.22 : 0;
          const lip = v > 0.8 ? 0.08 : 0;
          const b = clamp(0.50 - 0.28 * xn + 0.10 * (1 - v) + seam + rim + lip + dim, 0, 0.999);
          zbuf[k] = zt + 0.03;
          chars[k] = PS[trunc(b * NP)];
          colors[k] = pal[trunc(b * npal)];
        }
      }
      return;
    }

    const [uxr, uyt, uzt] = xf(fl.u, false);
    const [vxr, vyt, vzt] = xf(fl.v, false);
    const [axr, ayt, azt] = xf(fl.axis, false);
    const m11 = uxr * Rx, m12 = vxr * Rx, m21 = -uyt * Ry, m22 = -vyt * Ry;
    const big = Math.max(Math.abs(m11), Math.abs(m12), Math.abs(m21), Math.abs(m22));
    if (big < 0.55) {
      const c0 = trunc(fx), r0 = trunc(fy);
      if (r0 >= 0 && r0 < rows && c0 >= 0 && c0 < cols && big > 0.05) {
        const k = r0 * cols + c0;
        if (zt > zbuf[k]) { zbuf[k] = zt; chars[k] = "o"; colors[k] = pal[npal >> 1]; }
      }
      return;
    }
    let det = m11 * m22 - m12 * m21;
    const thr = 0.55 * big;
    if (Math.abs(det) < thr) det = det >= 0 ? thr : -thr;
    const inv = 1 / det;
    const ex = Math.hypot(m11, m12) || 1e-6, ey = Math.hypot(m21, m22) || 1e-6;

    const back = azt < -0.08;
    const bl = 0.20 * (axr * LX + ayt * LY + azt * LZ);
    const kz = R * fl.cup * azt;
    const off = (fl.seed + t * 0.3 + (1 - Math.min(g, 1)) * 2.5) * INV_2PI;
    const { kind, cr, base, slope, reach, tone, cpal } = fl;
    const ncp = cpal ? cpal.length : 1;

    const r0 = Math.max(0, trunc(fy - ey) - 1), r1 = Math.min(rows, trunc(fy + ey) + 2);
    const c0 = Math.max(0, trunc(fx - ex) - 1), c1 = Math.min(cols, trunc(fx + ex) + 2);
    for (let row = r0; row < r1; row++) {
      const sy = row + 0.5 - fy;
      const shy = (-0.26 * sy) / ey;
      for (let col = c0; col < c1; col++) {
        const sx = col + 0.5 - fx;
        const a = (m22 * sx - m12 * sy) * inv;
        const b2 = (m11 * sy - m21 * sx) * inv;
        const s2 = a * a + b2 * b2;
        if (s2 > 1) continue;
        const zc = zt + R * (a * uzt + b2 * vzt) + kz * (1 - s2);
        const k = row * cols + col;
        if (zc <= zbuf[k]) continue;
        const s = Math.sqrt(s2);
        const u01 = Math.atan2(b2, a) * INV_2PI + off;
        let ti = trunc(pmod(u01, 1) * NTAB);
        if (ti >= NTAB) ti = NTAB - 1;
        const rch = reach[ti];
        if (s > rch) continue;
        const sh = shy - (0.20 * sx) / ex;
        let b, ch, color;
        if (back) {
          if (s < 0.5) {
            b = clamp(0.30 + sh + dim * 0.5, 0, 0.999);
            ch = "%";
            color = STEM[trunc(b * STEM.length)];
          } else {
            b = clamp(0.30 + sh + dim - (s > rch - 0.10 ? 0.2 : 0), 0, 0.999);
            ch = PS[trunc(b * NP)];
            color = pal[trunc(b * npal)];
          }
        } else if (kind === ROSE) {
          const sw = pmod(s * 2.4 - u01, 1);
          b = base + sh + bl + dim;
          if (sw < 0.22) b -= 0.30;
          else if (sw > 0.82) b += 0.16;
          if (s < 0.14) b -= 0.22;
          else if (s > rch - 0.10) b -= 0.28;
          b = clamp(b, 0, 0.999);
          ch = PS[trunc(b * NP)];
          color = pal[trunc(b * npal)];
        } else if (s < cr) {
          b = clamp(0.55 + 1.5 * sh + dim, 0, 0.999);
          ch = s < cr * 0.55 ? "@" : "o";
          color = cpal[trunc(b * ncp)];
        } else {
          b = base + sh + tone[ti] + bl + dim + slope * (s - 0.5);
          if (s > rch - 0.10) b -= 0.25;
          b = clamp(b, 0, 0.999);
          if (kind === HIBISCUS) {
            if (s < cr + 0.07) { ch = "@"; color = cpal[cpal.length - 1]; } // bright ring round the dark eye
            else { ch = HIB_SHADE[trunc(b * HIB_SHADE.length)]; color = pal[trunc(b * npal)]; }
          } else {
            ch = PS[trunc(b * NP)];
            color = pal[trunc(b * npal)];
          }
        }
        zbuf[k] = zc;
        chars[k] = ch;
        colors[k] = color;
      }
    }
  }

  function plot(col, row, z, ch, color) {
    if (row < 0 || row >= rows || col < 0 || col >= cols) return;
    const k = row * cols + col;
    if (z > zbuf[k]) { zbuf[k] = z; chars[k] = ch; colors[k] = color; }
  }

  function renderFrame() {
    zbuf.fill(-1e9);
    chars.fill(" ");
    colors.fill(0);
    fills.fill(-1);

    const tilt = TILT + 0.03 * Math.sin(t * 0.5);
    const ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
    const cr = Math.cos(ROLL), sr = Math.sin(ROLL);
    cam = {
      m: [
        ca * cr, -sr, -sa * cr,
        ca * sr * ct - sa * st, cr * ct, -sa * sr * ct - ca * st,
        ca * sr * st + sa * ct, cr * st, -sa * sr * st + ca * ct,
      ],
      sxs: scale * 2.0, cx: cols / 2 + OFFSET_X * scale * 2.0, cy: 1 + (TOP_Y - PIVOT_Y) * scale,
    };

    if (BQ.showSky) for (const [sx, sy, ph, spd] of scene.stars) {
      const tw = Math.sin(t * spd + ph);
      const col = trunc(sx * cols), row = trunc(sy * rows);
      if (tw > 0.93) plot(col, row, -80, "+", 252);
      else if (tw > 0.5) plot(col, row, -80, "·", 247);
      else if (tw > 0.0) plot(col, row, -80, "·", 240);
    }
    if (BQ.showSky) for (const [x, y, , phase, color] of hearts) {
      plot(pmod(trunc((x + 0.015 * Math.sin(t * 1.2 + phase)) * cols), cols), trunc(y * rows), -50, HEART, color);
    }
    if (BQ.showSky) for (const [x, y, , phase, color] of petals) {
      plot(pmod(trunc((x + 0.04 * Math.sin(t * 0.9 + phase)) * cols), cols), trunc(y * rows), -50,
        PETAL_CHARS[pmod(trunc(t * 2.2 + phase * 3), 4)], color);
    }

    drawCore();
    for (const fl of scene.flowers) {
      const g = INTRO ? easeOutBack((t - fl.delay) / 1.1) : 1.0;
      if (g > 0.02) rasterFlower(fl, g, t);
    }
    drawPoints(scene.pts, INTRO ? t : Infinity);
    drawPoints(dynamicPoints(t, scene.K), Infinity);

    // baby's breath, sparkles, fireflies fade in after the bloom (bouquet.py)
    const project = (x, y, z) => {
      const [xr, yt, zt] = xf([x, y, z], true);
      const f = CAM_DIST / (CAM_DIST - zt);
      return [trunc(cam.cx + xr * f * cam.sxs), trunc(cam.cy - yt * f * scale), zt];
    };
    const show = INTRO ? clamp((t - 2.5) / 2.0, 0, 1) : 1.0;
    if (show > 0) {
      const nb = scene.babies.length;
      for (let i = 0; i < nb; i++) {
        if (i / nb > show) break;
        const [x, y, z, phase] = scene.babies[i];
        const [col, row, zt] = project(x, y, z);
        const star = Math.sin(t * 2 + phase) > 0.6;
        plot(col, row, zt + 0.02, star ? "*" : "\u00b7", star ? 231 : 255);
      }
      for (const [x, y, z, phase, speed] of scene.sparkles) {
        const [col, row, zt] = project(x, y, z);
        const tw = Math.sin(t * speed + phase);
        if (tw > 0.85) plot(col, row, zt, "*", 231);
        else if (tw > 0.4) plot(col, row, zt, "+", 225);
        else if (tw > 0.0) plot(col, row, zt, "\u00b7", 183);
      }
      const trail = [["*", 229], ["+", 223], ["\u00b7", 183], ["\u00b7", 141]];
      for (const [radius, y0, omega, phase] of scene.flies) {
        trail.forEach(([chh, colr], k) => {
          const a = phase + t * omega - k * 0.10 * (omega > 0 ? 1 : -1);
          const yy = y0 + 0.08 * Math.sin(t * 0.9 + phase);
          const [col, row, zt] = project(radius * Math.cos(a), yy, radius * Math.sin(a));
          plot(col, row, zt + 0.1, chh, colr);
        });
      }
    }

    if (TO_NAME) {
      const shift = trunc(t * 8);
      const label = "for " + TO_NAME;
      const st0 = Math.max(0, (cols - label.length) >> 1);
      for (let i = 0; i < label.length; i++) {
        if (st0 + i < cols && label[i] !== " ") {
          chars[st0 + i] = label[i];
          colors[st0 + i] = MSG_COLORS[(i + shift) % MSG_COLORS.length];
        }
      }
    }
    paint();
  }

  function paint() {
    ctx.clearRect(0, 0, cssW, cssH);
    for (const b of buckets) b.length = 0;
    const n = cols * rows;
    for (let k = 0; k < n; k++) if (fills[k] >= 0) buckets[fills[k]].push(k);
    for (let c = 0; c < 256; c++) {
      const b = buckets[c];
      if (!b.length) continue;
      ctx.fillStyle = XTERM[c];
      for (const k of b) {
        const row = (k / cols) | 0, col = k - row * cols;
        ctx.fillRect(col * cellW - 0.3, row * cellH - 0.3, cellW + 0.6, cellH + 0.6);
      }
      b.length = 0;
    }
    for (let k = 0; k < n; k++) if (chars[k] !== " ") buckets[colors[k]].push(k);
    for (let c = 0; c < 256; c++) {
      const b = buckets[c];
      if (!b.length) continue;
      ctx.fillStyle = XTERM[c];
      for (const k of b) {
        const row = (k / cols) | 0, col = k - row * cols;
        ctx.fillText(chars[k], (col + 0.5) * cellW, (row + 0.5) * cellH);
      }
    }
  }

  /* ---------- falling petals + hearts ---------- */
  const hearts = [], petals = [];
  function updateParticles(dt) {
    const rf = (lo, hi) => lo + Math.random() * (hi - lo);
    const rc = (arr) => arr[Math.floor(Math.random() * arr.length)];
    while (hearts.length < NUM_HEARTS) hearts.push([Math.random(), rf(0, 1.25), rf(0.03, 0.08), rf(0, 6.28), rc(HEART_COLORS)]);
    while (petals.length < NUM_PETALS) petals.push([Math.random(), rf(0, 1.25), rf(0.05, 0.11), rf(0, 6.28), rc(PETAL_COLORS)]);
    for (const group of [hearts, petals]) {
      for (const p of group) {
        p[1] -= p[2] * dt;
        if (p[1] < 0) {
          p[0] = Math.random();
          p[1] = 1.0;
          p[4] = rc(group === hearts ? HEART_COLORS : PETAL_COLORS);
        }
      }
    }
  }

  /* ---------- typed messages (HTML under the canvas) ---------- */
  function msgPhase(n, tt) {
    const typeD = n / TYPE_CPS, hold = 2.6 + 0.03 * n, eraseD = 0.9;
    if (tt < 0) return [0, 0, false];
    if (tt < typeD) return [0, trunc(tt * TYPE_CPS), false];
    if (tt < typeD + hold) return [0, n, false];
    if (tt < typeD + hold + eraseD) return [trunc(((tt - typeD - hold) / eraseD) * n), n, false];
    return [n, n, tt > typeD + hold + eraseD + 0.5];
  }
  const esc = (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] || c);
  let msgI = 0, msgT0 = INTRO ? 0.9 : 0.3, lastMsgKey = "";
  function updateMessage() {
    if (!msgEl) return;
    let text = MESSAGES[msgI] || "";
    const [lo, hi, done] = msgPhase(text.length, t - msgT0);
    if (done) { msgI = (msgI + 1) % MESSAGES.length; msgT0 = t; text = MESSAGES[msgI] || ""; }
    const shift = trunc(t * 8);
    const typing = lo === 0 && hi < text.length && trunc(t * 3) % 2 === 0;
    const key = `${msgI}|${lo}|${hi}|${shift}|${typing}`;
    if (key === lastMsgKey) return;
    lastMsgKey = key;
    let html = "";
    for (let i = 0; i < text.length; i++) {
      const ch = esc(text[i]);
      if (i >= lo && i < hi) html += `<span style="color:${XTERM[MSG_COLORS[(i + shift) % MSG_COLORS.length]]}">${ch}</span>`;
      else if (i === hi && typing) html += `<span class="bq-cursor">_</span>`;
      else html += `<span class="bq-ghost">${ch}</span>`;
    }
    msgEl.innerHTML = html || "&nbsp;";
  }

  /* ======================================================================
     LOOP, SIZING, CONTROLS
     ====================================================================== */
  let t = 0, ang = 0, spinMul = 1, moving = !reduceMotion;
  let sway = BQ.sway ?? false;     // false: full 360° spin like bouquet.py; true: rock gently around the front
  let swayPhase = 0, swayBase = 0;
  let running = false, rafId = 0, lastDraw = 0;

  function resize() {
    const W = Math.max(220, screenEl.clientWidth);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const target = clamp(W / 180, 4.2, 8);
    const fontSize = target / 0.6;
    ctx.font = `${fontSize}px ${FONT}`;
    cellW = ctx.measureText("M").width || target;
    cellH = cellW * 2;
    cols = Math.max(40, Math.floor(W / cellW));
    const wantRows = Math.round(((cols - 2) / LAYOUT_W) * LAYOUT_H) + 3;
    const fitH = Math.min(window.innerHeight * Math.min(0.98, 0.8 * ZOOM), window.innerHeight - 100); // size 1 = 80% of the screen tall, always leaving room for the note
    const maxRows = Math.floor(fitH / cellH);
    rows = Math.max(24, Math.min(wantRows, maxRows));
    scale = Math.max(1, Math.min((rows - 2) / LAYOUT_H, (cols - 2) / LAYOUT_W));

    cssW = cols * cellW;
    cssH = rows * cellH;
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${fontSize}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const n = cols * rows;
    zbuf = new Float32Array(n);
    chars = new Array(n).fill(" ");
    colors = new Int16Array(n);
    fills = new Int16Array(n);

    const density = Math.round(clamp(scale / 24, 0.6, 1.6) * 4) / 4;
    if (!scene || density !== sceneDensity) { scene = buildScene(density); sceneDensity = density; }
    if (!running) renderFrame();
  }

  function step(dt) {
    if (sway) {
      // ease the centre of the sway back to the front, then rock around it
      const target = Math.round(swayBase / TWO_PI) * TWO_PI;
      swayBase += (target - swayBase) * Math.min(1, dt * 1.5);
      if (moving) swayPhase += SPEED * 0.9 * Math.abs(spinMul) * dt;
      ang = swayBase + SWAY_AMP * Math.sin(swayPhase);
    } else if (moving) {
      ang += SPEED * spinMul * dt;
    }
  }

  function frame(now) {
    rafId = requestAnimationFrame(frame);
    if (lastDraw && now - lastDraw < 1000 / FPS - 2) return;
    const dt = lastDraw ? Math.min(0.1, (now - lastDraw) / 1000) : 0;
    lastDraw = now;
    t += dt;
    step(dt);
    updateParticles(dt);
    renderFrame();
    updateMessage();
  }
  function start() { if (running) return; running = true; lastDraw = 0; rafId = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(rafId); }

  let onScreen = false;
  new IntersectionObserver(([en]) => {
    onScreen = en.isIntersecting;
    if (onScreen && !document.hidden) start(); else stop();
  }, { threshold: 0.05 }).observe(canvas);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(); else if (onScreen) start();
  });
  new ResizeObserver(() => resize()).observe(screenEl);
  window.BouquetRefresh = () => { resize(); renderFrame(); }; // surprise.js calls this when the bouquet is revealed

  const pauseBtn = document.querySelector('[data-bq="pause"]');
  const modeBtn = document.querySelector('[data-bq="mode"]');
  const syncButtons = () => {
    if (pauseBtn) pauseBtn.textContent = moving ? "❚❚ pause" : "▶ play";
    if (modeBtn) modeBtn.textContent = sway ? "⟲ 360°" : "↔ sway";
  };
  const actions = {
    pause() { moving = !moving; syncButtons(); },
    faster() { spinMul = Math.sign(spinMul) * Math.min(6, Math.abs(spinMul) * 1.25); },
    slower() { spinMul = Math.sign(spinMul) * Math.max(0.1, Math.abs(spinMul) / 1.25); },
    mode() {
      sway = !sway;
      if (sway) { swayBase = ang; swayPhase = 0; } // glide back to the front from wherever it is
      syncButtons();
    },
    next() { msgI = (msgI + 1) % MESSAGES.length; msgT0 = t; },
  };
  syncButtons();
  document.querySelectorAll("[data-bq]").forEach((b) => b.addEventListener("click", () => actions[b.dataset.bq]?.()));
  canvas.addEventListener("keydown", (e) => {
    const map = { " ": "pause", "+": "faster", "=": "faster", "-": "slower", _: "slower", r: "mode", R: "mode", n: "next", N: "next" };
    if (map[e.key]) { e.preventDefault(); actions[map[e.key]](); }
  });

  resize();
})();
