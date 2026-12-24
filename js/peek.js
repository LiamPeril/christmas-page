/* ==========================================================================
   peek.js — the Sylvanian babies (panda + mouse) peek in from the edges
   of the screen every few seconds, one at a time, then duck back out.
   settings: js/config.js → peek
   ========================================================================== */
(() => {
  "use strict";

  const P = (window.SITE || {}).peek || {};
  if (P.show === false) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const IMGS = Array.isArray(P.images) && P.images.length ? P.images : ["assets/peek/panda.png", "assets/peek/mouse.png"];
  const GAP = Math.max(1, P.every ?? 3) * 1000; // pause between peeks
  const STAY = Math.max(0.8, P.stay ?? 2.2) * 1000; // how long one stays out
  IMGS.forEach((src) => { new Image().src = src; }); // preload

  const el = document.createElement("img");
  el.alt = "";
  el.setAttribute("aria-hidden", "true");
  el.draggable = false;

  let last = -1, lastSide = "";
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  function peek() {
    if (document.hidden || document.body.classList.contains("is-booting") || document.querySelector("dialog[open]") || document.body.classList.contains("surprise-open")) return later();
    last = IMGS.length > 1 ? (last + 1 + Math.floor(Math.random() * (IMGS.length - 1))) % IMGS.length : 0; // take turns
    lastSide = pick(["bottom", "left", "right"].filter((s) => s !== lastSide));
    el.src = IMGS[last];
    el.className = `peek peek--${lastSide}`;
    el.style.setProperty("--along", (lastSide === "bottom" ? 12 + Math.random() * 76 : 30 + Math.random() * 50) + "%");
    el.style.setProperty("--tilt", (Math.random() * 14 - 7).toFixed(1) + "deg");
    document.body.append(el);
    void el.offsetWidth; // let it start hidden
    el.classList.add("is-out");
    setTimeout(() => {
      el.classList.remove("is-out");
      setTimeout(() => { el.remove(); later(); }, 650);
    }, STAY);
  }
  function later() { setTimeout(peek, GAP + Math.random() * 1500); }

  later();
})();
