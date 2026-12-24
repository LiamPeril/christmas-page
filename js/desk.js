/* ==========================================================================
   desk.js — the row of things under the galaxy.
   click the photos → memories, the luv pod → playlist, the envelope → letter.
   each one opens its window as a pop-up (the music keeps playing when you
   close the playlist, like a real ipod).
   ========================================================================== */
(() => {
  "use strict";

  const S = window.SITE || {};
  const Sound = window.SiteSound;
  const pops = ["memories", "playlist", "letter"].map((id) => document.getElementById(id)).filter(Boolean);

  function open(id) {
    const d = document.getElementById(id);
    if (!d || !d.showModal) return;
    pops.forEach((p) => { if (p !== d && p.open) p.close(); });
    if (!d.open) d.showModal();
    d.querySelector(".window-body").scrollTop = 0;
    if (Sound) Sound.coin();
  }

  // the things
  document.querySelectorAll("[data-open]").forEach((btn) => {
    btn.addEventListener("click", () => open(btn.dataset.open));
  });
  // nav links (memories / playlist / letter) open the pop-ups too
  document.querySelectorAll(".nav a[href^='#']").forEach((a) => {
    const id = a.getAttribute("href").slice(1);
    if (!pops.some((p) => p.id === id)) return;
    a.addEventListener("click", (e) => { e.preventDefault(); open(id); });
  });

  pops.forEach((d) => {
    // titlebar _ and × just close the pop-up
    d.querySelectorAll("[data-win]").forEach((b) => b.addEventListener("click", () => {
      d.close();
      if (Sound) Sound.blip();
    }));
    // clicking the dark area outside the window closes it
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  });

  // memories: the top polaroid shows the first photo, if there is one
  const first = (S.memories || []).find((m) => m && m.src);
  const pic = document.getElementById("thingPhoto");
  if (first && pic) {
    const img = new Image();
    img.onload = () => { pic.style.backgroundImage = `url("${first.src}")`; pic.classList.add("has-photo"); };
    img.src = first.src;
  }

  // luv pod: show what's playing on its little screen
  const now = document.getElementById("ipodNow");
  const title = document.getElementById("lcdTitle");
  const player = document.getElementById("player");
  const ipod = document.querySelector(".thing--ipod");
  if (now && title && player && ipod) {
    const sync = () => {
      const playing = player.classList.contains("is-playing");
      ipod.classList.toggle("is-playing", playing);
      now.textContent = playing ? "♪ " + title.textContent : "♪ sophia anne playlist";
    };
    new MutationObserver(sync).observe(player, { attributes: true, attributeFilter: ["class"], subtree: true, childList: true, characterData: true });
    sync();
  }

  // letter.html?skip#letter (etc.) opens that pop-up straight away, handy while editing
  if (new URLSearchParams(location.search).has("skip") && location.hash) {
    const id = location.hash.slice(1);
    if (pops.some((p) => p.id === id)) setTimeout(() => open(id), 50);
  }
})();
