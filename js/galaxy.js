/* ==========================================================================
   galaxy.js — "our galaxy": a full-screen purple 8-bit galaxy that is also
   our timeline. the frames sit along a glowing path that spirals out from
   the core (on phones it winds down the screen): 01 is where it started,
   the last one is the newest. click a frame → a picture + a letter.

   the frames come from SITE.galaxy in js/config.js (one entry = one chapter):
     date   — shown under the frame + in the popup   e.g. "jan 2024"
     title  — big title in the popup
     frame  — heart | polaroid | star | mirror | cd | tv   (the frame's look)
     image  — "assets/photos/whatever.jpg"  (inside the frame + in the popup)
     letter — the letter for that moment (blank lines = new paragraphs)
   empty fields show placeholders.
   ========================================================================== */
(() => {
  "use strict";

  const host = document.getElementById("galaxyStage");
  if (!host) return;
  const canvas = document.getElementById("galaxyCanvas");
  const layer = document.getElementById("galaxyFrames");
  const pop = document.getElementById("galaxyPop");
  const g = canvas.getContext("2d");

  const SITE = window.SITE || {};
  const ITEMS = Array.isArray(SITE.galaxy) ? SITE.galaxy : [];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
  const gauss = () => {
    let u = 0;
    while (!u) u = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (i) => String(i + 1).padStart(2, "0");

  /* ------------------------------------------------------------------
     LAYOUT: where the timeline path goes
     ------------------------------------------------------------------ */
  const PX = 3;          // size of one 8-bit "pixel" in the galaxy
  let TOP = 170;         // room for the title
  let W = 0, H = 0, LW = 0, LH = 0, TILT = 0.42, mode = "spiral";
  let GX = 0, GY = 0;    // galaxy centre (css px)

  function frameSize() { return clamp(Math.min(W, H) * 0.13, 84, 124); }
  // the raw curve. v: 0 = first chapter … 1 = latest (a bit past 1 = "to be continued")
  function curve(v) {
    if (mode === "spiral") { // less than one full turn, so the frames never stack on top of each other
      const size = frameSize();
      const rx = W / 2 - size * 0.85, ry = (H - TOP) / 2 - size * 0.9 - 70;
      const r = 0.2 + 0.8 * v;
      const a = Math.PI * 1.05 + v * TAU * 0.86;
      return [GX + Math.cos(a) * rx * r, GY + Math.sin(a) * ry * r];
    }
    const n = Math.max(2, ITEMS.length);
    const step = 175;
    const k = v * (n - 1);
    return [W / 2 + Math.cos(k * Math.PI) * W * 0.2, TOP + 40 + k * step];
  }
  // same curve, but re-spaced so the frames are evenly apart along the line
  let LUT = [];
  function buildLUT() {
    const N = 400;
    LUT = [0];
    let [px, py] = curve(0);
    for (let i = 1; i <= N; i++) {
      const [x, y] = curve(i / N);
      LUT.push(LUT[i - 1] + Math.hypot(x - px, y - py));
      px = x; py = y;
    }
    const total = LUT[N];
    LUT = LUT.map((d) => d / total);
  }
  function pathAt(u) {
    if (u >= 1 || mode !== "spiral") return curve(u);
    let lo = 0, hi = LUT.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (LUT[mid] < u) lo = mid; else hi = mid; }
    const f = (u - LUT[lo]) / (LUT[hi] - LUT[lo] || 1);
    return curve((lo + f) / (LUT.length - 1));
  }

  /* ------------------------------------------------------------------
     THE GALAXY (drawn small, scaled up with chunky pixels)
     ------------------------------------------------------------------ */
  const ARM_COLS = ["#fff7fc", "#ffd3ee", "#ff9ad6", "#e58cff", "#c8a4ff", "#a27bff", "#7d5fd6", "#5b3ad6", "#3d2a9e"];
  const STAR_COLS = ["#ffffff", "#ffd3ee", "#c8a4ff", "#9fb4ff", "#ffd447"];
  let bg = null, stars = [], arms = [], path = [], shoot = null;

  function buildGalaxy() {
    const R = Math.min(LW * 0.5, (LH * 0.5) / TILT) * (mode === "spiral" ? 0.95 : 1.1);
    arms = [];
    const n = Math.round(Math.min(4200, LW * LH * 0.07));
    for (let i = 0; i < n; i++) {
      const arm = i % 3;
      const t = Math.random() ** 0.62;
      const a = arm * (TAU / 3) + t * 5.2 + (gauss() * (0.28 + 0.12 * (1 - t))) / (t + 0.35);
      const ci = Math.min(ARM_COLS.length - 1, Math.max(0, Math.floor(t * ARM_COLS.length + rand(-0.8, 0.8))));
      arms.push([t * R, a, ARM_COLS[ci], rand(0.45, 1)]);
    }
    for (let i = 0; i < n * 0.22; i++) arms.push([Math.abs(gauss()) * R * 0.1, rand(0, TAU), Math.random() < 0.6 ? "#fff7fc" : "#ffd3ee", 1]);
  }

  function buildBackground() {
    bg = document.createElement("canvas");
    bg.width = LW;
    bg.height = LH;
    const b = bg.getContext("2d");
    const gx = GX / PX, gy = GY / PX;
    const base = b.createRadialGradient(gx, gy, 0, gx, gy, Math.max(LW, LH) * 0.75);
    base.addColorStop(0, "#2e0c52");
    base.addColorStop(0.5, "#14042c");
    base.addColorStop(1, "#070112");
    b.fillStyle = base;
    b.fillRect(0, 0, LW, LH);
    const clouds = [["255,79,180", 0.16], ["162,123,255", 0.2], ["91,58,214", 0.2], ["229,140,255", 0.13], ["80,40,200", 0.17]];
    const nc = Math.round(8 + (LW * LH) / 9000);
    for (let i = 0; i < nc; i++) {
      const [rgb, a] = clouds[i % clouds.length];
      const x = rand(0, LW), y = rand(0, LH), r = rand(0.15, 0.38) * Math.max(LW, Math.min(LH, LW * 1.4));
      const gr = b.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${a})`);
      gr.addColorStop(1, `rgba(${rgb},0)`);
      b.fillStyle = gr;
      b.fillRect(0, 0, LW, LH);
    }
    const glow = b.createRadialGradient(gx, gy, 0, gx, gy, Math.min(LW, LH) * 0.45);
    glow.addColorStop(0, "rgba(255,211,238,0.35)");
    glow.addColorStop(0.4, "rgba(200,164,255,0.12)");
    glow.addColorStop(1, "rgba(200,164,255,0)");
    b.fillStyle = glow;
    b.fillRect(0, 0, LW, LH);
    for (let i = 0; i < LW * LH * 0.01; i++) {
      b.fillStyle = `rgba(220,200,255,${rand(0.08, 0.3)})`;
      b.fillRect(Math.floor(rand(0, LW)), Math.floor(rand(0, LH)), 1, 1);
    }
    planet(b, LW * 0.08, LH * 0.22, Math.max(5, LW * 0.02), "#ff9ad6", "#b0368e", true);
    planet(b, LW * 0.93, LH * 0.8, Math.max(4, LW * 0.014), "#9fb4ff", "#3d2a9e", false);
    planet(b, LW * 0.9, LH * 0.16, Math.max(3, LW * 0.008), "#ffd447", "#c08a00", false);
    stars = Array.from({ length: Math.round(LW * LH * 0.004) }, () => [
      Math.floor(rand(0, LW)), Math.floor(rand(0, LH)), rand(0, TAU), rand(0.8, 3), STAR_COLS[Math.floor(rand(0, STAR_COLS.length))], Math.random() < 0.15,
    ]);
    // the timeline path, sampled in galaxy pixels
    path = [];
    let lx = -99, ly = -99;
    for (let s = 0; s <= 1200; s++) {
      const u = (s / 1200) * 1.1;
      const [x, y] = pathAt(u);
      const px = Math.round(x / PX), py = Math.round(y / PX);
      if (Math.hypot(px - lx, py - ly) >= 5) { path.push([px, py, u]); lx = px; ly = py; }
    }
  }
  function planet(b, x, y, r, light, dark, ring) {
    x = Math.round(x); y = Math.round(y); r = Math.round(r);
    for (let yy = -r; yy <= r; yy++) {
      for (let xx = -r; xx <= r; xx++) {
        if (xx * xx + yy * yy > r * r) continue;
        b.fillStyle = xx + yy < -r * 0.3 ? "#ffffff" : xx + yy < r * 0.5 ? light : dark;
        if (xx * xx + yy * yy > (r - 1) * (r - 1) && xx + yy > 0) b.fillStyle = dark;
        b.fillRect(x + xx, y + yy, 1, 1);
      }
    }
    if (ring) {
      b.fillStyle = "#fff3a8";
      for (let xx = -r * 2; xx <= r * 2; xx++) {
        const yy = Math.round(xx * -0.25);
        if (Math.abs(xx) > r * 0.9 || yy > 0) b.fillRect(x + xx, y + yy, 1, 1);
      }
    }
  }

  function draw(t) {
    g.drawImage(bg, 0, 0);
    for (const [x, y, ph, sp, col, big] of stars) {
      const tw = Math.sin(t * sp + ph);
      if (tw < -0.2) continue;
      g.fillStyle = col;
      g.globalAlpha = 0.4 + 0.6 * Math.max(0, tw);
      g.fillRect(x, y, 1, 1);
      if (big && tw > 0.6) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
    const cx = GX / PX, cy = GY / PX, spin = t * 0.04, Rn = LW * 0.5;
    for (const [r, a, col, alpha] of arms) {
      const aa = a + spin * (1.4 - r / Rn);
      g.globalAlpha = alpha;
      g.fillStyle = col;
      g.fillRect(Math.round(cx + Math.cos(aa) * r), Math.round(cy + Math.sin(aa) * r * TILT), 1, 1);
    }
    // the timeline: dotted glowing path, with a spark travelling 01 → latest
    const head = reduceMotion ? -1 : (t * 0.09) % 1.25;
    for (const [x, y, u] of path) {
      const fade = u > 1 ? 1 - (u - 1) / 0.1 : 1;         // trails off at the end: "to be continued"
      const near = head >= 0 ? Math.max(0, 1 - Math.abs(u - head) / 0.05) : 0;
      g.globalAlpha = (0.8 + 0.2 * near) * fade;
      g.fillStyle = near > 0.3 ? "#ffffff" : "#ffd3ee";
      g.fillRect(x, y, 2, 2);
      g.globalAlpha = 0.35 * fade;
      g.fillStyle = "#ff5cbf";
      g.fillRect(x - 1, y - 1, 4, 4);
      if (near > 0.6) { g.globalAlpha = fade; g.fillStyle = "#ffffff"; g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); }
    }
    g.globalAlpha = 1;
    if (!shoot && !reduceMotion && Math.random() < 0.006) {
      shoot = { x: rand(0, LW * 0.8), y: rand(0, LH * 0.4), vx: rand(60, 110), vy: rand(20, 45), life: 0 };
    }
    if (shoot) {
      shoot.life += 1 / 30;
      const { x, y, vx, vy, life } = shoot;
      for (let k = 0; k < 10; k++) {
        g.globalAlpha = 1 - k / 10;
        g.fillStyle = k < 2 ? "#ffffff" : "#ffd3ee";
        g.fillRect(Math.round(x + vx * life - k * vx * 0.02), Math.round(y + vy * life - k * vy * 0.02), 1, 1);
      }
      g.globalAlpha = 1;
      if (life > 1.2) shoot = null;
    }
  }

  /* ------------------------------------------------------------------
     THE FRAMES
     ------------------------------------------------------------------ */
  const LOOKS = ["heart", "polaroid", "star", "mirror", "cd", "tv"];
  const SVGS = {
    heart: `<svg viewBox="0 0 100 92" class="gf-shape"><path d="M50 88 C20 66 4 50 4 28 C4 12 16 4 28 4 C38 4 46 10 50 18 C54 10 62 4 72 4 C84 4 96 12 96 28 C96 50 80 66 50 88Z" fill="url(#gfChrome)" stroke="#3a0a4f" stroke-width="3"/></svg>`,
    star: `<svg viewBox="0 0 100 96" class="gf-shape"><path d="M50 3 L63 34 L97 36 L71 58 L80 92 L50 73 L20 92 L29 58 L3 36 L37 34Z" fill="url(#gfChrome)" stroke="#3a0a4f" stroke-width="3" stroke-linejoin="round"/></svg>`,
  };
  const labelOf = (item, i) => item.title || item.date || `chapter ${num(i)}`;
  const fileOf = (item, i) => item.title
    ? item.title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") + ".jpg"
    : `chapter_${num(i)}.txt`;
  layer.innerHTML = ITEMS.map((item, i) => {
    const look = LOOKS.includes(item.frame) ? item.frame : LOOKS[i % LOOKS.length];
    const pic = item.image ? `<img src="${esc(item.image)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="gf-empty" aria-hidden="true">✦</span>`;
    return `
      <button class="gf gf--${look}" type="button" data-i="${i}" aria-label="open ${esc(labelOf(item, i))}">
        <span class="gf-num">${num(i)}</span>
        <span class="gf-art">${SVGS[look] || ""}<span class="gf-pic">${pic}</span></span>
        <span class="gf-label">${esc(labelOf(item, i))}</span>
      </button>`;
  }).join("");
  const els = [...layer.querySelectorAll(".gf")];

  function placeFrames(t) {
    const n = els.length;
    els.forEach((el, i) => {
      const [x, y] = pathAt(n > 1 ? i / (n - 1) : 0);
      const bob = reduceMotion ? 0 : Math.sin(t * 1.3 + i * 1.7) * 5;
      el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px)`;
    });
  }

  /* ------------------------------------------------------------------
     THE POPUP: picture + letter
     ------------------------------------------------------------------ */
  const $ = (id) => document.getElementById(id);
  let current = 0;
  function openItem(i) {
    if (!ITEMS.length) return;
    current = clamp(i, 0, ITEMS.length - 1);
    const item = ITEMS[current];
    $("gpName").textContent = fileOf(item, current);
    $("gpCount").textContent = `${num(current)} / ${num(ITEMS.length - 1)}`;
    $("gpDate").textContent = item.title && !item.letter ? item.title : item.date || item.title || "date coming soon";
    $("gpPhoto").parentElement.classList.toggle("is-photo-only", !!item.image && !item.letter); // no letter yet: just the photo, big
    const cap = $("gpDate").textContent;
    $("gpPhoto").classList.toggle("is-caps", /[A-Z]{3}/.test(cap) && cap === cap.toUpperCase()); // ALL CAPS reads badly in the script font
    $("gpTitle").textContent = item.title || `chapter ${num(current)}`;
    const photo = $("gpPhoto"), img = $("gpImg");
    photo.classList.toggle("is-missing", !item.image);
    img.onerror = () => photo.classList.add("is-missing");
    if (item.image) img.src = item.image; else img.removeAttribute("src");
    $("gpLetter").innerHTML = item.letter
      ? String(item.letter).split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join("")
      : `<p class="gp-soon">a letter is coming here soon ♡</p>`;
    $("gpPrev").disabled = current === 0;
    $("gpNext").disabled = current === ITEMS.length - 1;
    if (!pop.open) pop.showModal();
    $("gpPaper").scrollTop = 0;
    if (window.SiteSound) window.SiteSound.coin();
  }
  layer.addEventListener("click", (e) => {
    const b = e.target.closest(".gf");
    if (b) openItem(+b.dataset.i);
  });
  $("gpClose").addEventListener("click", () => pop.close());
  $("gpPrev").addEventListener("click", () => openItem(current - 1));
  $("gpNext").addEventListener("click", () => openItem(current + 1));
  pop.addEventListener("click", (e) => { if (e.target === pop) pop.close(); });
  pop.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" && current > 0) openItem(current - 1);
    if (e.key === "ArrowRight" && current < ITEMS.length - 1) openItem(current + 1);
  });

  /* ------------------------------------------------------------------
     SIZING + LOOP
     ------------------------------------------------------------------ */
  let visible = false, raf = 0, last = 0, t = 0, sizedW = -1, sizedVH = -1;

  function resize(force) {
    const w = host.clientWidth, vh = innerHeight;
    if (!w) return;
    const nextMode = w < 760 ? "snake" : "spiral";
    // phones resize the viewport when the url bar slides; only rebuild if it really changed
    if (!force && w === sizedW && (nextMode === "snake" || Math.abs(vh - sizedVH) < 120)) return;
    sizedW = w;
    sizedVH = vh;
    W = w;
    mode = nextMode;
    TOP = mode === "spiral" ? 170 : 250;
    H = mode === "spiral" ? Math.max(700, vh + 60) : TOP + 40 + (Math.max(2, ITEMS.length) - 1) * 175 + 230;
    host.style.height = H + "px";
    host.dataset.mode = mode;
    GX = W / 2;
    GY = mode === "spiral" ? TOP + (H - TOP) / 2 - 20 : H / 2;
    TILT = mode === "spiral" ? clamp(((H - TOP) / W) * 0.75, 0.38, 0.6) : 0.9;
    buildLUT();
    LW = Math.ceil(W / PX);
    LH = Math.ceil(H / PX);
    canvas.width = LW;
    canvas.height = LH;
    g.imageSmoothingEnabled = false;
    buildBackground();
    buildGalaxy();
    draw(t);
    placeFrames(t);
  }

  function frame(now) {
    raf = 0;
    if (!visible) return;
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / 30) return;
    t += Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    draw(reduceMotion ? 0 : t);
    placeFrames(t);
  }
  function startLoop() { if (!raf && visible) raf = requestAnimationFrame(frame); }

  addEventListener("resize", () => resize(false));
  new ResizeObserver(() => resize(false)).observe(host);
  let onScreen = false;
  const update = () => { visible = onScreen && !document.hidden; startLoop(); };
  new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; update(); }).observe(host);
  document.addEventListener("visibilitychange", update);
  resize(true);
})();
