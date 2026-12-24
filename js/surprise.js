/* ==========================================================================
   surprise.js — the little bouquet that hides the big bouquet, in its own
   pop-up opened from the "click here for a surprise" button on the side.
   tap it → "tap it again" → "again" → … (lines in js/config.js → surprise).
   it grows and wiggles more with every tap. the tap after the last line
   makes it burst into sparkles + flowers, and the bouquet blooms out.
   ========================================================================== */
(() => {
  "use strict";

  const star = document.getElementById("surpriseStar");
  const stage = document.getElementById("surpriseStage");
  const win = document.getElementById("bouquetWindow");
  if (!star || !stage || !win) return;
  const msg = document.getElementById("surpriseMsg");
  const pips = document.getElementById("surprisePips");
  const S = window.SITE || {};
  const LINES = Array.isArray(S.surprise) && S.surprise.length ? S.surprise : ["tap it again", "again", "again!", "again!!", "one more time ♡"];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const Sound = window.SiteSound;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  const TOTAL = LINES.length + 1; // taps needed
  let taps = 0, done = false;
  pips.innerHTML = Array.from({ length: TOTAL }, () => "<i></i>").join("");
  const NOTES = [523, 587, 659, 784, 880, 988, 1047, 1175];

  // little things that fly out of the star
  function spray(n, opts = {}) {
    if (reduceMotion) return;
    const r = star.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const glyphs = opts.glyphs || ["✦", "✧", "⋆", "♥"];
    const cols = opts.colors || ["#fff7c2", "#ffd447", "#ffd3ee", "#ff9ad6", "#c8a4ff"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "surprise-bit";
      p.textContent = pick(glyphs);
      const a = rand(0, Math.PI * 2), d = rand(opts.min || 60, opts.max || 160);
      p.style.left = cx + "px";
      p.style.top = cy + "px";
      p.style.color = pick(cols);
      p.style.fontSize = rand(opts.small || 14, opts.big || 30) + "px";
      p.style.setProperty("--dx", Math.cos(a) * d + "px");
      p.style.setProperty("--dy", Math.sin(a) * d + (opts.fall ? rand(40, 160) : 0) + "px");
      p.style.setProperty("--rot", rand(-360, 360) + "deg");
      p.style.animationDuration = rand(0.6, opts.slow ? 1.8 : 1.0) + "s";
      document.body.append(p);
      p.addEventListener("animationend", () => p.remove());
    }
  }

  function tap() {
    if (done) return;
    taps++;
    [...pips.children].forEach((pip, i) => pip.classList.toggle("is-on", i < taps));
    if (taps >= TOTAL) return burst();

    if (Sound) Sound.play([NOTES[Math.min(taps - 1, NOTES.length - 1)]], 0.09, "square", 0.04);
    msg.textContent = LINES[taps - 1];
    msg.classList.remove("is-pop");
    void msg.offsetWidth;
    msg.classList.add("is-pop");
    star.style.setProperty("--grow", (1 + taps * 0.12).toFixed(2));
    star.style.setProperty("--glow", (taps / TOTAL).toFixed(2));
    star.classList.remove("is-tapped");
    void star.offsetWidth;
    star.classList.add("is-tapped");
    stage.dataset.taps = taps;
    spray(6 + taps * 3);
  }

  function burst() {
    done = true;
    msg.textContent = "✦✦✦";
    stage.classList.add("is-bursting");
    if (Sound) Sound.play([523, 659, 784, 1047, 1319, 1568, 2093], 0.07, "square", 0.05);
    const show = () => {
      spray(70, { min: 120, max: Math.max(320, innerWidth * 0.45), big: 40, slow: true });
      spray(40, { glyphs: ["✿", "❀", "✾", "❁"], colors: ["#c052ea", "#8f74ff", "#d64fd0", "#eaa8ff", "#b77aec"], min: 100, max: 380, small: 22, big: 48, slow: true, fall: true });
      const flash = document.createElement("div");
      flash.className = "surprise-flash";
      const r = star.getBoundingClientRect();
      flash.style.setProperty("--x", r.left + r.width / 2 + "px");
      flash.style.setProperty("--y", r.top + r.height / 2 + "px");
      document.body.append(flash);
      flash.addEventListener("animationend", () => flash.remove());
      if (Sound) Sound.chime();
      // swap the star for the bouquet; it blooms in on its own the first time it's on screen
      stage.hidden = true;
      win.hidden = false;
      if (window.BouquetRefresh) window.BouquetRefresh(); // size it now that it's visible
      win.classList.add("is-blooming");
      win.addEventListener("animationend", () => win.classList.remove("is-blooming"), { once: true });
      const note = document.getElementById("bouquetNote");
      if (note) {
        note.textContent = (S.bouquet && S.bouquet.note) || "";
        setTimeout(() => note.classList.add("is-shown"), reduceMotion ? 0 : 2600); // after the flowers have opened
      }
      const target = win.getBoundingClientRect();
      if (target.top < 60 || target.top > innerHeight * 0.5) win.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    };
    if (reduceMotion) show();
    else setTimeout(show, 650); // star swells + shakes first
  }

  star.addEventListener("click", tap);

  /* ---------- the pop-up + the side button that opens it ---------- */
  const pop = document.getElementById("surprisePop");
  const tab = document.getElementById("surpriseTab");
  const closeBtn = document.getElementById("surpriseClose");
  if (!pop || !tab) return;
  let lastFocus = null;
  function openPop() {
    if (!pop.hidden) return;
    document.querySelectorAll("dialog[open]").forEach((d) => d.close()); // one thing at a time
    lastFocus = document.activeElement;
    pop.hidden = false;
    pop.scrollTop = 0;
    document.body.classList.add("surprise-open");
    if (Sound) Sound.coin();
    if (done && window.BouquetRefresh) window.BouquetRefresh(); // already bloomed: re-size it now that it's visible
    (done ? closeBtn : star).focus({ preventScroll: true });
  }
  function closePop() {
    if (pop.hidden) return;
    pop.hidden = true;
    document.body.classList.remove("surprise-open");
    if (Sound) Sound.blip();
    (lastFocus && lastFocus.focus ? lastFocus : tab).focus({ preventScroll: true });
  }
  tab.addEventListener("click", openPop);
  closeBtn.addEventListener("click", closePop);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) closePop(); });
  // the "surprise" link in the menu opens it too
  document.querySelectorAll('.nav a[href="#bouquet"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); openPop(); }));
  // ?skip#bouquet opens it straight away (handy while editing)
  if (location.hash === "#bouquet" && /[?&]skip\b/.test(location.search)) setTimeout(openPop, 0);
  window.SurprisePop = { open: openPop, close: closePop };
})();
