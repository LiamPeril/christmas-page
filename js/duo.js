/* ==========================================================================
   Wanda + Vision — the two pixel buddies from the countdown, floating around
   the page in Santa hats. Click one to hear what they say (lines change with
   the part of the page she's looking at). Every so often they find each other.
   Their lines live in js/config.js → duo.
   ========================================================================== */
(() => {
  "use strict";
  const S = window.SITE || {};
  const D = S.duo || {};
  if (D.show === false) return;
  const NAME = S.herName || "you";
  const fill = (s) => String(s).replace(/\{name\}/g, NAME);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const Sound = () => window.SiteSound;

  const WANDA_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB0AAAAeCAYAAADQBxWhAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAF8SURBVEhL3ZRNSsRQEISznwEHDLNxq7jzEt4g4BG8gjtv4gVyCNeCq1l5nUi1U2+qO51E5UXRgib9/urr90Oa5g9oiB1BS+Nf1nC/28F0MmS8msyU8Xp34WINqANmYPbVgjpTwrJ8NSjy4dBbKIztGtDR8cG8vzmzIFyLWA0KPTeNBdr2HYZ/AiW4HCfF/NBXAUIOqo/o5enRgu0jsAoUclC04wPSvk+D++12amIx0yOWXVncbjajIqIRNOKgI3SOjPRBAaR5Nn/G+yQZNLPzdu9MYE6YfiMU63giKZAdHHzbfyxgwECqTqE6TiADfgouBSiQwUXhfpagNkeBDLdjrUAn6WQ1XIIu+Ti/bLcBapCHtrVv13WuTfCURyj+BIR0kUx2jwihd6ePKRavvgWsFXBAQ4F8KJdX16Ncjzl6RAZz18GJUIQCkuXZ3aqfcopwFNqOu9SdZnkGTfymJQV8a5fUImhGNLSd8WeheQaspTnoavoVKKSQHwFW0zuErekn2go6XwAAAABJRU5ErkJggg==";
  const VISION_SRC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABcAAAAXCAYAAADgKtSgAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAFlSURBVEhLtVMxTsNAEFwqHkBLRYXcu4yEKCwh0VC5RYrED/IJ+AC/yAfS8AFekL8s2vXNeu58JsYJJ42s3O3OzM1tRJYtncHZS2X3NKBv8++ZAk7yKZvAJQWc8CDPAfutKqr65V8XXCEQrpmcBXC2jjxdHSSPcuuAAPYuQm5L9keHO94fh70V5Lb+jXxoSu7L3Bl/Iffi948BcM+Zc/ZhYoGAvtzdO74PErD9mAy7Sd8GsRlAzymBaPbirnFAYIKuGepSz2/kTvJ2dROkIdY1vp+dgyzV4nxOYGwmd3HlRAC3FIPjJLkVWJb0lw5nuD7HhRq8BxmbrCDOyJEnosB3zDh65sZSXx+uR0IR3W5z5xOB5DzqEognJ7dCfEEc01AIRDxJgPuZPA6yQ4qDH5AfmOOpcpSucT17HH8guC2j6tuxhiKpkqOAH4cnoGzEZNWGICOvkVYmIENZUxOJ3BeAV3lWg/wAGFs4CjjtEGAAAAAASUVORK5CYII=";

  const PX = 3, EDGE = 8, FRAME_MS = 100;
  const snap = (v) => Math.round(v / PX) * PX;

  function charHTML(kind, src, w, h, label) {
    const div = document.createElement("div");
    div.className = `wv is-${kind}`;
    div.innerHTML = `
      <canvas class="wv-heart" width="7" height="6" aria-hidden="true"></canvas>
      <div class="wv-bubble" aria-live="polite"></div>
      <button type="button" class="wv-btn" aria-label="${label}">
        <span class="wv-bob"><span class="wv-face"><img class="wv-sprite" alt="" width="${w}" height="${h}" src="${src}"><canvas class="wv-hat" width="14" height="9"></canvas></span></span>
      </button>
      <span class="wv-shadow" aria-hidden="true"></span>`;
    document.body.append(div);
    return div;
  }

  function drawPattern(canvas, rows, pal) {
    const g = canvas.getContext("2d");
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); }
    }));
  }
  const HAT = [
    "..........WW..",
    ".........RWW..",
    "........RRR...",
    ".......RRRR...",
    ".....RRRRRR...",
    "...RRRRRRRRR..",
    ".RRRRRRRRRRRR.",
    "WWWWWWWWWWWWWW",
    "WWWWWWWWWWWWWW",
  ];
  const HEART = [
    ".XX.XX.",
    "XLXXXXX",
    "XXXXXXX",
    ".XXXXX.",
    "..XXX..",
    "...X...",
  ];

  // ---- pixel spell circles (45x45 grid, one stage per click frame) ----
  const SIG = 45, SC = 22;
  const dot = (g, x, y) => g.fillRect(Math.round(x), Math.round(y), 1, 1);
  function pixLine(g, x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function pixRing(g, r, portion) {
    const n = Math.ceil(2 * Math.PI * r * 1.5);
    for (let i = 0; i < n * portion; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      dot(g, SC + Math.cos(a) * r, SC + Math.sin(a) * r);
    }
  }
  function polygon(g, points, step, radius, spin) {
    const pts = Array.from({ length: points }, (_, i) => {
      const a = -Math.PI / 2 + spin + (i * 2 * Math.PI) / points;
      return [SC + Math.cos(a) * radius, SC + Math.sin(a) * radius];
    });
    for (let i = 0; i < points; i++) {
      const p = pts[i], q = pts[(i + step) % points];
      pixLine(g, p[0], p[1], q[0], q[1]);
    }
  }
  function drawSigil(g, stage, style, main, light) {
    g.clearRect(0, 0, SIG, SIG);
    const spin = Math.max(0, stage - 2) * (Math.PI * 2 / 28);
    g.globalAlpha = stage === 4 ? 0.55 : stage === 5 ? 0.25 : 1;
    g.fillStyle = main;
    pixRing(g, 21, stage === 0 ? 0.5 : 1);
    if (stage >= 1) pixRing(g, 17, 1);
    if (stage < 2) return;
    if (style === "hex") {          // Wanda: seven-point star + runes turning the other way
      g.fillStyle = light;
      polygon(g, 7, 3, 16, spin);
      g.fillStyle = main;
      for (let i = 0; i < 14; i++) {
        const a = -spin + (i * Math.PI) / 7;
        for (const r of (i % 2 ? [19] : [18, 19, 20])) dot(g, SC + Math.cos(a) * r, SC + Math.sin(a) * r);
      }
    } else {                        // Vision: two crossed squares + a ring of dots
      g.fillStyle = light;
      polygon(g, 4, 1, 16, spin);
      polygon(g, 4, 1, 16, spin + Math.PI / 4);
      g.fillStyle = main;
      for (let i = 0; i < 16; i++) {
        const a = -spin + (i * Math.PI) / 8;
        dot(g, SC + Math.cos(a) * 19, SC + Math.sin(a) * 19);
      }
      for (let i = 0; i < 8; i++) {
        const a = spin + (i * Math.PI) / 4;
        for (const r of [5, 6, 7]) dot(g, SC + Math.cos(a) * r, SC + Math.sin(a) * r);
      }
    }
    g.fillStyle = light;
    dot(g, SC, SC); dot(g, SC - 1, SC); dot(g, SC + 1, SC); dot(g, SC, SC - 1); dot(g, SC, SC + 1);
  }

  // ---- which part of the page is she looking at? ----
  function where() {
    const win = document.getElementById("bouquetWindow");
    const inView = (el) => {
      if (!el || el.hidden) return false;
      const r = el.getBoundingClientRect();
      return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4;
    };
    if (inView(win)) return "bouquet";
    if (inView(document.getElementById("bouquet"))) return "star";
    if (inView(document.getElementById("things"))) return "desk";
    if (inView(document.getElementById("galaxy"))) return "galaxy";
    return "";
  }

  function setup(kind, opts) {
    const wrap = charHTML(kind, opts.src, opts.w, opts.h, opts.label);
    const c = Object.assign({
      wrap,
      btn: wrap.querySelector(".wv-btn"),
      bubble: wrap.querySelector(".wv-bubble"),
      face: wrap.querySelector(".wv-face"),
      bob: wrap.querySelector(".wv-bob"),
      w: 0, h: 0, px: 0, py: 0, tx: 0, ty: 0, vx: 0, vy: 0,
      pauseUntil: 0, seeking: false, pools: {}, bubbleTimer: 0, loveTimer: 0,
    }, opts);
    drawPattern(wrap.querySelector(".wv-hat"), HAT, { R: "#d23a4a", W: "#f4eefc" });
    drawPattern(wrap.querySelector(".wv-heart"), HEART, { X: "#ff5cbf", L: "#ffd3ee" });
    c.btn.addEventListener("click", () => {
      const spot = where();
      const local = (c.lines[spot] || []).length;
      const key = local && Math.random() < 0.65 ? spot : "any";
      const list = c.lines[key] || c.lines.any || [];
      if (!list.length) return;
      if (!c.pools[key] || !c.pools[key].length) c.pools[key] = list.slice().sort(() => Math.random() - 0.5);
      let line = fill(c.pools[key].pop());
      if (line === c.bubble.textContent && c.pools[key].length) line = fill(c.pools[key].pop());
      say(c, line, Math.max(3500, line.length * 70));
      burst(c);
      const snd = Sound();
      if (snd) snd.play(c.notes, 0.07, "square", 0.03);
      c.pauseUntil = performance.now() + Math.max(3500, line.length * 70);
    });
    c.bob.addEventListener("animationend", (e) => {
      if (e.animationName === "wvCast") c.btn.classList.remove("is-casting");
    });
    return c;
  }

  function say(c, text, ms) {
    c.bubble.textContent = text;
    c.bubble.classList.add("is-show");
    clearTimeout(c.bubbleTimer);
    c.bubbleTimer = setTimeout(() => c.bubble.classList.remove("is-show"), ms);
  }

  function magicBit(c, origin, spread) {
    const b = document.createElement("span");
    b.className = "wv-bit";
    const dir = origin.dir || (Math.random() < 0.5 ? -1 : 1);
    b.style.left = snap(origin.x + (Math.random() - 0.5) * 8) + "px";
    b.style.top = snap(origin.y + (Math.random() - 0.5) * 10) + "px";
    b.style.setProperty("--dx", snap(dir * (4 + Math.random() * 14 * spread)) + "px");
    b.style.setProperty("--dy", snap(-(6 + Math.random() * 22 * spread)) + "px");
    b.style.setProperty("--life", (0.8 + Math.random() * 0.6 * spread).toFixed(2) + "s");
    b.addEventListener("animationend", () => b.remove(), { once: true });
    c.face.appendChild(b);
  }

  function castSigil(c) {
    c.face.querySelectorAll(".wv-sigil").forEach((s) => s.remove());
    const cv = document.createElement("canvas");
    cv.width = cv.height = SIG;
    cv.className = "wv-sigil";
    c.face.prepend(cv);
    const g = cv.getContext("2d");
    let stage = 0;
    setTimeout(function next() {
      if (stage > 5) { cv.remove(); return; }
      drawSigil(g, stage++, c.sigil, c.colors[0], c.colors[1]);
      setTimeout(next, 90);
    }, 180);
  }

  function burst(c) {
    if (reduce) return;
    for (let i = 0; i < 18; i++) magicBit(c, c.origins[i % c.origins.length], 2.2);
    castSigil(c);
    c.btn.classList.remove("is-casting");
    void c.btn.offsetWidth;
    c.btn.classList.add("is-casting");
  }

  function init() {
    const lines = (who) => {
      const L = D[who] || {};
      return Array.isArray(L) ? { any: L } : L;
    };
    const wanda = setup("wanda", {
      src: WANDA_SRC, w: 29, h: 30, label: "Wanda in a Santa hat. Click to hear what she says.",
      sigil: "hex", colors: ["#ff3b4e", "#ff9aa5"], notes: [784, 988, 1175],
      origins: [{ x: 4.5 * PX + 6, y: 17 * PX + 6, dir: -1 }, { x: 24.5 * PX + 6, y: 17 * PX + 6, dir: 1 }],
      topRoom: 40, lines: lines("wanda"),
    });
    const vision = setup("vision", {
      src: VISION_SRC, w: 23, h: 23, label: "Vision in a Santa hat. Click to hear what he says.",
      sigil: "mind", colors: ["#ffd23a", "#fff3a8"], notes: [523, 659, 784],
      origins: [{ x: 14.5 * PX + 6, y: 3.5 * PX + 6, dir: 0 }],
      topRoom: 48, lines: lines("vision"),
    });
    const chars = [wanda, vision];

    if (!reduce) {
      let h = 0;
      setInterval(() => { if (!document.hidden) magicBit(wanda, wanda.origins[h++ % 2], 1); }, 220);
      setInterval(() => { if (!document.hidden) magicBit(vision, vision.origins[0], 0.8); }, 420);
    }

    // ---- flying ----
    const measure = (c) => { c.w = c.wrap.offsetWidth; c.h = c.wrap.offsetHeight; };
    const TOPBAR = 64; // keep clear of the nav
    const bounds = (c) => ({
      minX: EDGE, minY: TOPBAR + c.topRoom,
      maxX: Math.max(EDGE, innerWidth - c.w - EDGE),
      maxY: Math.max(TOPBAR + c.topRoom, innerHeight - c.h - EDGE),
    });
    const pickTarget = (c) => {
      const b = bounds(c);
      c.tx = b.minX + Math.random() * (b.maxX - b.minX);
      c.ty = b.minY + Math.random() * (b.maxY - b.minY);
    };
    const place = (c) => {
      const b = bounds(c);
      c.px = Math.min(Math.max(c.px, b.minX), b.maxX);
      c.py = Math.min(Math.max(c.py, b.minY), b.maxY);
      c.wrap.style.transform = `translate(${snap(c.px)}px, ${snap(c.py)}px)`;
      c.wrap.classList.toggle("is-left", c.px + c.w / 2 < innerWidth / 2);
      c.wrap.classList.toggle("is-below", c.py < 190);
    };
    const centre = (c) => ({ x: c.px + c.w / 2, y: c.py + c.h / 2 });

    function step(c, now, dt) {
      if (now > c.pauseUntil) {
        const dx = c.tx - c.px, dy = c.ty - c.py, dist = Math.hypot(dx, dy);
        if (dist < 6) {
          if (c.seeking) { c.vx *= 0.5; c.vy *= 0.5; }
          else { c.pauseUntil = now + 700 + Math.random() * 1800; pickTarget(c); }
        } else {
          const speed = Math.min(c.seeking ? 80 : 55, dist * 1.2);
          const k = Math.min(1, dt * 1.6);
          c.vx += ((dx / dist) * speed - c.vx) * k;
          c.vy += ((dy / dist) * speed - c.vy) * k;
        }
      } else {
        const damp = Math.pow(0.04, dt);
        c.vx *= damp; c.vy *= damp;
      }
      c.px += c.vx * dt; c.py += c.vy * dt;
    }

    // ---- now and then they find each other ----
    const MEET_DIST = 120;
    const meets = (D.together && D.together.length) ? D.together : [["I love you", "I love you"]];
    let meetPool = [];
    let nextMeet = performance.now() + 14000 + Math.random() * 10000;
    let loveCooldown = performance.now() + 9000, meetStart = 0;

    function startMeet(now) {
      const a = centre(wanda), b = centre(vision);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const side = a.x <= b.x ? -1 : 1;
      wanda.tx = mid.x + side * 45 - wanda.w / 2;  wanda.ty = mid.y - wanda.h / 2;
      vision.tx = mid.x - side * 45 - vision.w / 2; vision.ty = mid.y - vision.h / 2;
      wanda.seeking = vision.seeking = true;
      meetStart = now;
    }
    function together(now) {
      loveCooldown = now + 30000;
      nextMeet = now + 30000 + Math.random() * 15000;
      const wandaLeft = centre(wanda).x <= centre(vision).x;
      wanda.face.classList.toggle("is-flip", !wandaLeft);
      vision.face.classList.toggle("is-flip", wandaLeft);
      if (!meetPool.length) meetPool = meets.slice().sort(() => Math.random() - 0.5);
      const [wl, vl] = meetPool.pop();
      chars.forEach((c, i) => {
        c.seeking = false;
        c.vx = c.vy = 0;
        c.pauseUntil = now + 5200;
        if (i === 0) say(c, fill(wl), 5000);
        else setTimeout(() => say(c, fill(vl), 3800), 1200); // he answers her
        c.wrap.classList.remove("is-love");
        void c.wrap.offsetWidth;
        c.wrap.classList.add("is-love");
        clearTimeout(c.loveTimer);
        c.loveTimer = setTimeout(() => { c.wrap.classList.remove("is-love"); pickTarget(c); }, 5200);
      });
    }

    let lastFly = performance.now(), lastDraw = 0;
    function fly(now) {
      const dt = Math.min(0.05, (now - lastFly) / 1000);
      lastFly = now;
      chars.forEach((c) => step(c, now, dt));
      const a = centre(wanda), b = centre(vision);
      const apart = Math.hypot(a.x - b.x, a.y - b.y);
      if (apart < MEET_DIST && now > loveCooldown) together(now);
      else if (!wanda.seeking && now > nextMeet && now > loveCooldown) startMeet(now);
      else if (wanda.seeking && now - meetStart > 12000) { wanda.seeking = vision.seeking = false; nextMeet = now + 15000; }
      if (now - lastDraw >= FRAME_MS) {
        lastDraw = now;
        chars.forEach((c) => {
          if (Math.abs(c.vx) > 6) c.face.classList.toggle("is-flip", c.vx < 0);
          place(c);
        });
      }
      requestAnimationFrame(fly);
    }

    chars.forEach(measure);
    { // start in the bottom corners: Wanda right, Vision left
      const bw = bounds(wanda), bv = bounds(vision);
      wanda.px = bw.maxX - 10; wanda.py = bw.maxY - 10;
      vision.px = bv.minX + 10; vision.py = bv.maxY - 10;
    }
    chars.forEach(place);
    addEventListener("resize", () => chars.forEach((c) => { measure(c); place(c); }));
    if (!reduce) { chars.forEach(pickTarget); requestAnimationFrame(fly); }

    // a little hello once she's on the page
    if (D.hello) setTimeout(() => { say(wanda, fill(D.hello), 4500); }, 1800);
  }

  // wait for the gift intro to finish before they fly in
  const ready = () => !document.body.classList.contains("is-booting");
  if (ready()) init();
  else {
    const mo = new MutationObserver(() => { if (ready()) { mo.disconnect(); init(); } });
    mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }
})();
