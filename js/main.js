/* ==========================================================================
   main.js — boot screen, sprites, sounds, memories, playlist, letter.
   the bouquet lives in bouquet.js. content lives in config.js.
   ========================================================================== */
(() => {
  "use strict";

  const S = window.SITE || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // tiny element builder: h("div", {class: "x", onclick: fn}, child, "text")
  function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false || kid === "") continue;
      el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
  }

  /* ------------------------------------------------------------------
     8-BIT SPRITES — drawn from little text maps. add your own!
     "." is transparent, every other letter maps to a colour.
     ------------------------------------------------------------------ */
  const SPRITES = {
    heart: {
      map: [
        ".pp.pp.",
        "pwppppp",
        "ppppppp",
        ".ppppp.",
        "..pdp..",
        "...d...",
      ],
      colors: { p: "#ff4fb4", w: "#ffd3ee", d: "#d6177f" },
    },
    crown: {
      map: [
        "j.....j.....j",
        "g....ggg....g",
        "gg..ggggg..gg",
        "ggg.ggggg.ggg",
        "ggggggggggggg",
        "gpgwgpgpgwgpg",
        "ddddddddddddd",
      ],
      colors: { g: "#ffd447", d: "#d99a00", j: "#ff4fb4", p: "#ff4fb4", w: "#ffffff" },
    },
    star: {
      map: [
        "...w...",
        "...w...",
        "..wpw..",
        "wwpppww",
        "..wpw..",
        "...w...",
        "...w...",
      ],
      colors: { w: "#ffffff", p: "#ffd3ee" },
    },
    note: {
      map: [
        "..wwwww",
        "..w...w",
        "..w...w",
        "..w...w",
        "www.www",
        "www.www",
      ],
      colors: { w: "#ffffff" },
    },
    flower: {
      map: [
        ".p.p.p.",
        "ppppppp",
        ".pyyyp.",
        "ppppppp",
        ".p.g.p.",
        "...g...",
        "..gg...",
      ],
      colors: { p: "#ffd3ee", y: "#ffd447", g: "#7dffb0" },
    },
  };

  function spriteSVG(name, scale = 4) {
    const s = SPRITES[name];
    if (!s) return "";
    const hgt = s.map.length, wid = s.map[0].length;
    let rects = "";
    s.map.forEach((row, y) => {
      [...row].forEach((c, x) => {
        if (c !== ".") rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${s.colors[c]}"/>`;
      });
    });
    return `<svg viewBox="0 0 ${wid} ${hgt}" width="${wid * scale}" height="${hgt * scale}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
  }
  function sprite(name, scale) {
    const span = h("span", { class: "sprite" });
    span.innerHTML = spriteSVG(name, scale);
    return span;
  }
  $$("[data-sprite]").forEach((el) => {
    el.innerHTML = spriteSVG(el.dataset.sprite, +el.dataset.scale || 4);
  });

  /* ------------------------------------------------------------------
     FILL TEXT FROM CONFIG
     ------------------------------------------------------------------ */
  $$("[data-fill]").forEach((el) => {
    const v = S[el.dataset.fill];
    if (v != null) el.textContent = v;
  });
  if (S.herName) document.title = `for ${S.herName} ♡`;

  /* ------------------------------------------------------------------
     8-BIT SOUNDS (generated, no files needed)
     ------------------------------------------------------------------ */
  const Sound = {
    on: (() => { try { return localStorage.getItem("sound") !== "off"; } catch (_) { return true; } })(),
    ctx: null,
    play(notes, dur = 0.08, type = "square", vol = 0.05) {
      if (!this.on) return;
      try {
        this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
        const ctx = this.ctx;
        if (ctx.state !== "running") ctx.resume(); // iPhone/iPad start it suspended
        let t = ctx.currentTime;
        for (const f of notes) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = type;
          o.frequency.value = f;
          g.gain.setValueAtTime(vol, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(g).connect(ctx.destination);
          o.start(t);
          o.stop(t + dur + 0.02);
          t += dur * 0.85;
        }
      } catch (_) { /* no audio, no problem */ }
    },
    chime() { this.play([523, 659, 784, 1047, 1319, 1568], 0.09); },
    coin()  { this.play([988, 1319], 0.1); },
    blip()  { this.play([880], 0.04, "square", 0.03); },
    nope()  { this.play([330, 220], 0.12, "square", 0.04); },
  };
  window.SiteSound = Sound;
  // iPhone/iPad only allow sound after a touch: wake the audio up on the first one
  const unlockAudio = () => {
    try {
      Sound.ctx = Sound.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (Sound.ctx.state !== "running") Sound.ctx.resume();
    } catch (_) { /* no audio */ }
  };
  addEventListener("pointerdown", unlockAudio, { once: true, capture: true });
  addEventListener("touchend", unlockAudio, { once: true, capture: true });

  const soundBtn = $("#soundToggle");
  const syncSoundBtn = () => {
    soundBtn.textContent = Sound.on ? "♪ on" : "♪ off";
    soundBtn.setAttribute("aria-pressed", String(Sound.on));
  };
  syncSoundBtn();
  soundBtn.addEventListener("click", () => {
    Sound.on = !Sound.on;
    try { localStorage.setItem("sound", Sound.on ? "on" : "off"); } catch (_) { /* storage blocked: fine */ }
    syncSoundBtn();
    Sound.blip();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest(".px-btn, .nav a")) Sound.blip();
  });

  /* ------------------------------------------------------------------
     TOAST
     ------------------------------------------------------------------ */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2600);
  }

  /* ------------------------------------------------------------------
     BOOT SCREEN
     ------------------------------------------------------------------ */
  function boot() {
    // no loading screen any more: the page opens straight onto the gift (js/gift.js)
    const finish = () => {
      document.body.classList.remove("is-booting");
      startCounter();
    };
    // dev shortcut: open letter.html?skip to jump straight past the gift
    if (new URLSearchParams(location.search).has("skip") || !window.GiftIntro) {
      setTimeout(() => {          // after the rest of this script has set up
        finish();
        const target = location.hash && document.querySelector(location.hash);
        if (target && target.scrollIntoView && !(target instanceof HTMLDialogElement)) target.scrollIntoView({ behavior: "instant" });
      }, 0);
      return;
    }
    window.GiftIntro.start({ name: S.herName, onCovered: () => document.body.classList.add("gift-covered"), onDone: finish });
  }
  boot();

  /* ------------------------------------------------------------------
     SPARKLE CURSOR TRAIL
     ------------------------------------------------------------------ */
  if (!reduceMotion && matchMedia("(pointer: fine)").matches) {
    const glyphs = ["✦", "✧", "♡", "⋆", "✦", "✩"];
    const colors = ["#ffffff", "#ffd3ee", "#ff5cbf", "#c8a4ff", "#ffd447"];
    let last = 0;
    window.addEventListener("pointermove", (e) => {
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      const s = h("span", { class: "trail", text: pick(glyphs), "aria-hidden": "true" });
      s.style.left = e.clientX + "px";
      s.style.top = e.clientY + "px";
      s.style.color = pick(colors);
      s.style.setProperty("--dx", (Math.random() * 40 - 20).toFixed(1) + "px");
      document.body.append(s);
      s.addEventListener("animationend", () => s.remove());
    });
  }

  /* ------------------------------------------------------------------
     HERO: glitter name, floating sprites, counter, marquee
     ------------------------------------------------------------------ */
  // (the hero + counter + marquee were removed from the page; this all skips itself if they're missing)
  const heroName = $(".hero-name");
  if (heroName) heroName.dataset.text = S.herName || "";

  const floaties = $(".floaties");
  if (floaties && !reduceMotion) {
    for (let i = 0; i < 16; i++) {
      const f = sprite(pick(["heart", "heart", "star", "star", "flower"]), pick([2, 3, 3, 4]));
      f.classList.add("floatie");
      f.style.left = (Math.random() * 100).toFixed(1) + "%";
      f.style.animationDuration = (9 + Math.random() * 10).toFixed(1) + "s";
      f.style.animationDelay = (-Math.random() * 18).toFixed(1) + "s";
      f.style.opacity = (0.35 + Math.random() * 0.5).toFixed(2);
      floaties.append(f);
    }
  }

  const counterEl = $("#counter");
  const digitsEl = $("#counterDigits");
  const days = (() => {
    if (!S.startDate) return null;
    const start = new Date(S.startDate + "T00:00:00");
    if (isNaN(start)) return null;
    return Math.max(0, Math.floor((Date.now() - start) / 86400000));
  })();
  const renderDigits = (n) => {
    const str = String(n).padStart(Math.max(5, String(days).length), "0");
    digitsEl.innerHTML = [...str].map((d) => `<span>${d}</span>`).join("");
  };
  if (counterEl && digitsEl) {
    if (days == null) counterEl.hidden = true;
    else renderDigits(0);
  }

  function startCounter() {
    if (days == null || !digitsEl) return;
    if (reduceMotion) return renderDigits(days);
    const t0 = performance.now(), dur = 1600;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      renderDigits(Math.round(days * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const marqueeItems = (S.marquee && S.marquee.length ? S.marquee : ["xoxo"]);
  const track = $("#marqueeTrack");
  const oneRun = marqueeItems.map((m) => `<span>${escapeHTML(m)}</span><span class="m-dot">✦</span>`).join("");
  if (track) track.innerHTML = oneRun.repeat(4) + oneRun.repeat(4); // two identical halves → seamless loop

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ------------------------------------------------------------------
     WINDOW TITLEBAR BUTTONS (just for fun)
     ------------------------------------------------------------------ */
  const closeLines = [
    "nice try. ur stuck with me ♡",
    "error 143: closing not allowed",
    "access denied ✦ too cute to close",
    "this window is load-bearing, sorry",
  ];
  $$(".section [data-win]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const win = btn.closest(".window");
      if (btn.dataset.win === "min") {
        win.classList.toggle("is-min");
        Sound.blip();
      } else {
        Sound.nope();
        win.classList.remove("is-shake");
        void win.offsetWidth;
        win.classList.add("is-shake");
        toast(pick(closeLines));
      }
    });
  });

  /* ------------------------------------------------------------------
     MEMORIES + LIGHTBOX
     ------------------------------------------------------------------ */
  const memories = S.memories || [];
  const grid = $("#memoryGrid");
  const tilts = [-3, 2, -1.5, 3, -2, 1.5];

  memories.forEach((m, i) => {
    // a memory can be a photo or a video ({ video: "assets/photos/x.mp4" })
    const img = m.video
      ? h("video", { muted: "", playsinline: "", preload: "metadata", poster: m.poster, "aria-hidden": "true" })
      : h("img", { alt: m.title || "a memory of us", loading: "lazy", style: m.pos ? `object-position:${m.pos}` : null });
    const photoBtn = h(
      "button",
      { class: "memory-photo", type: "button", "aria-label": `open memory: ${m.title || i + 1}`, onclick: () => openLightbox(i) },
      img,
      m.video && h("span", { class: "memory-play", "aria-hidden": "true", text: "▶" }),
      h("span", { class: "placeholder" }, sprite("heart", 7), h("span", { text: m.video ? "add a video ♡" : "add a photo ♡" }), h("small", { text: m.video || m.photo || "assets/photos/…" }))
    );
    if (m.video) {
      photoBtn.classList.add("is-video");
      img.muted = true;
      img.addEventListener("error", () => photoBtn.classList.add("is-missing"));
      img.src = m.video + "#t=0.1"; // #t shows the first frame as a cover (iPhone too)
    } else if (m.photo) {
      img.addEventListener("error", () => photoBtn.classList.add("is-missing"));
      img.src = m.photo;
    } else {
      photoBtn.classList.add("is-missing");
    }
    grid.append(
      h(
        "figure",
        { class: m.video ? "memory is-video" : "memory", style: `--tilt:${tilts[i % tilts.length]}deg` },
        photoBtn,
        m.date && h("span", { class: "memory-date", text: m.date }),
        h("figcaption", {}, h("h3", { text: m.title || "" }), m.caption && h("p", { text: m.caption }))
      )
    );
  });

  const lb = $("#lightbox");
  const lbImg = $("#lbImg");
  const lbPhoto = $("#lbPhoto");
  const lbVid = $("#lbVid");
  let lbIndex = 0;
  const stopVideo = () => { lbVid.pause(); lbVid.removeAttribute("src"); lbVid.load(); };

  function showMemory(i) {
    if (!memories.length) return;
    lbIndex = (i + memories.length) % memories.length;
    const m = memories[lbIndex];
    $("#lbName").textContent = `memory_${String(lbIndex + 1).padStart(2, "0")}.${m.video ? "mp4" : "jpg"}`;
    $("#lbTitle").textContent = m.title || "";
    $("#lbDate").textContent = m.date || "";
    $("#lbCaption").textContent = m.caption || "";
    lbPhoto.classList.remove("is-missing");
    stopVideo();
    lbPhoto.classList.toggle("is-video", !!m.video);
    if (m.video) {
      lbVid.onerror = () => lbPhoto.classList.add("is-missing");
      lbVid.src = m.video;
      lbVid.play().catch(() => {}); // plays with sound since she tapped to open it
    } else if (m.photo) {
      lbImg.onerror = () => lbPhoto.classList.add("is-missing");
      lbImg.src = m.photo;
      lbImg.alt = m.title || "a memory of us";
      lbImg.style.objectPosition = m.pos || "";
    } else {
      lbPhoto.classList.add("is-missing");
    }
  }
  function openLightbox(i) {
    showMemory(i);
    Sound.coin();
    lb.showModal();
  }
  $("#lbClose").addEventListener("click", () => lb.close());
  lb.addEventListener("close", stopVideo);
  $("#lbPrev").addEventListener("click", () => showMemory(lbIndex - 1));
  $("#lbNext").addEventListener("click", () => showMemory(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showMemory(lbIndex - 1);
    if (e.key === "ArrowRight") showMemory(lbIndex + 1);
  });

  /* ------------------------------------------------------------------
     PLAYLIST / LUV POD
     ------------------------------------------------------------------ */
  const tracks = (S.playlist && S.playlist.tracks) || [];
  const audio = new Audio();
  audio.preload = "metadata";
  const playerEl = $("#player");
  const lcdStatus = $("#lcdStatus");
  const lcdTitle = $("#lcdTitle");
  const lcdArtist = $("#lcdArtist");
  const progress = $("#progress");
  const progressFill = $("#progressFill");
  const playIcon = $(".w-play");
  let cur = -1, shuffle = false, loop = false;

  const fmt = (s) => {
    if (!isFinite(s)) return "0:00";
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, "0")}`;
  };
  const status = (txt) => { lcdStatus.textContent = txt; };

  const listEl = $("#tracklist");
  tracks.forEach((t, i) => {
    listEl.append(
      h(
        "li",
        {},
        h(
          "button",
          { class: "track", type: "button", onclick: () => { load(i); play(); } },
          h("span", { class: "track-num", text: String(i + 1).padStart(2, "0") }),
          h(
            "span",
            { class: "track-info" },
            h("span", { class: "track-title", text: t.title || "untitled" }),
            t.artist && h("span", { class: "track-artist", text: t.artist }),
            t.note && h("span", { class: "track-note", text: t.note })
          ),
          h("span", { class: "track-eq", "aria-hidden": "true" }, h("i"), h("i"), h("i"))
        ),
        t.link && h("a", { class: "track-link", href: t.link, target: "_blank", rel: "noopener" }, "open ↗")
      )
    );
  });

  function setTitle(txt) {
    lcdTitle.textContent = txt;
    lcdTitle.classList.remove("is-scrolling");
    requestAnimationFrame(() => {
      if (lcdTitle.scrollWidth > lcdTitle.parentElement.clientWidth) lcdTitle.classList.add("is-scrolling");
    });
  }

  function load(i) {
    if (!tracks.length) return false;
    cur = (i + tracks.length) % tracks.length;
    const t = tracks[cur];
    setTitle(t.title || "untitled");
    lcdArtist.textContent = t.artist || " ";
    $$(".track", listEl).forEach((b, j) => b.classList.toggle("is-active", j === cur));
    progressFill.style.width = "0%";
    $("#timeCur").textContent = "0:00";
    $("#timeDur").textContent = "0:00";
    if (!t.src) {
      audio.removeAttribute("src");
      audio.load();
      status("✕ NO FILE YET");
      return false;
    }
    audio.src = t.src;
    return true;
  }

  function play() {
    if (cur < 0 && !load(0)) return;
    if (!audio.getAttribute("src")) { status("✕ NO FILE YET"); toast("add an mp3 for this song in config.js ♡"); return; }
    audio.play().catch(() => status("✕ CAN'T PLAY"));
  }
  function next() {
    if (!tracks.length) return;
    let n = cur + 1;
    if (shuffle && tracks.length > 1) {
      do { n = Math.floor(Math.random() * tracks.length); } while (n === cur);
    }
    const keepGoing = !audio.paused || audio.ended; // check before load() swaps the song (it resets "ended")
    if (load(n) && keepGoing) play();
  }
  function prev() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    const wasPlaying = !audio.paused;
    if (load(cur - 1) && wasPlaying) play();
  }

  $("#btnPlay").addEventListener("click", () => {
    Sound.blip();
    if (audio.paused) play(); else audio.pause();
  });
  $("#btnNext").addEventListener("click", () => { Sound.blip(); next(); });
  $("#btnPrev").addEventListener("click", () => { Sound.blip(); prev(); });
  $("#btnShuffle").addEventListener("click", (e) => {
    shuffle = !shuffle;
    e.currentTarget.setAttribute("aria-pressed", String(shuffle));
    Sound.blip();
    toast(shuffle ? "shuffle on ✦" : "shuffle off");
  });
  $("#btnLoop").addEventListener("click", (e) => {
    loop = !loop;
    audio.loop = loop;
    e.currentTarget.setAttribute("aria-pressed", String(loop));
    Sound.blip();
    toast(loop ? "on repeat (like u in my head) ✦" : "repeat off");
  });

  audio.addEventListener("play", () => {
    playerEl.classList.add("is-playing");
    playIcon.textContent = "❚❚";
    $("#btnPlay").setAttribute("aria-label", "pause");
    status("▶ NOW PLAYING");
  });
  audio.addEventListener("pause", () => {
    playerEl.classList.remove("is-playing");
    playIcon.textContent = "▶";
    $("#btnPlay").setAttribute("aria-label", "play");
    if (!audio.ended && audio.getAttribute("src")) status("❚❚ PAUSED");
  });
  audio.addEventListener("ended", () => { if (!loop) next(); });
  audio.addEventListener("error", () => {
    if (!audio.getAttribute("src")) return;
    status("✕ FILE NOT FOUND");
    playerEl.classList.remove("is-playing");
  });
  audio.addEventListener("loadedmetadata", () => { $("#timeDur").textContent = fmt(audio.duration); });
  audio.addEventListener("timeupdate", () => {
    const p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    progressFill.style.width = p + "%";
    progress.setAttribute("aria-valuenow", Math.round(p));
    $("#timeCur").textContent = fmt(audio.currentTime);
  });
  const seek = (frac) => { if (audio.duration) audio.currentTime = Math.min(1, Math.max(0, frac)) * audio.duration; };
  progress.addEventListener("click", (e) => {
    const r = progress.getBoundingClientRect();
    seek((e.clientX - r.left) / r.width);
  });
  progress.addEventListener("keydown", (e) => {
    if (!audio.duration) return;
    if (e.key === "ArrowRight") audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
    if (e.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
  });

  // optional spotify embed
  const sp = S.playlist && S.playlist.spotify;
  if (sp && /open\.spotify\.com\//.test(sp)) {
    const embed = sp.includes("/embed/") ? sp : sp.replace("open.spotify.com/", "open.spotify.com/embed/");
    const box = $("#spotify");
    box.hidden = false;
    box.append(h("iframe", {
      src: embed, width: "100%", height: "352", loading: "lazy", title: "spotify playlist",
      allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture",
    }));
  }

  /* ------------------------------------------------------------------
     LETTER — envelope + typewriter
     ------------------------------------------------------------------ */
  const L = S.letter || {};
  const envelope = $("#envelope");
  const paper = $("#letterPaper");
  const greetEl = $("#letterGreeting");
  const bodyEl = $("#letterBody");
  const closingEl = $("#letterClosing");
  const signEl = $("#letterSign");
  let typeTimer = null;
  let typeQueue = [];

  function buildLetter() {
    bodyEl.innerHTML = "";
    const paras = (L.paragraphs || []).map(() => bodyEl.appendChild(h("p")));
    typeQueue = [
      [greetEl, L.greeting || ""],
      ...paras.map((p, i) => [p, L.paragraphs[i]]),
      [closingEl, L.closing || ""],
      [signEl, L.signature || S.yourName || ""],
    ];
    typeQueue.forEach(([el]) => { el.textContent = ""; });
  }

  function typeAll() {
    const caret = h("span", { class: "caret", "aria-hidden": "true" });
    let qi = 0, ci = 0;
    const step = () => {
      if (qi >= typeQueue.length) { caret.remove(); typeTimer = null; $("#letterSkip").hidden = true; return; }
      const [el, text] = typeQueue[qi];
      if (ci === 0) el.append(caret);
      if (ci < text.length) {
        // type a couple of characters per tick so long letters don't take forever
        const n = Math.min(text.length - ci, 2);
        caret.before(text.slice(ci, ci + n));
        ci += n;
        const ch = text[ci - 1];
        typeTimer = setTimeout(step, /[.,!?]/.test(ch) ? 220 : 38);
      } else {
        qi++; ci = 0;
        typeTimer = setTimeout(step, 320);
      }
    };
    step();
  }

  function finishLetter() {
    clearTimeout(typeTimer);
    typeTimer = null;
    $$(".caret", paper).forEach((c) => c.remove());
    typeQueue.forEach(([el, text]) => { el.textContent = text; });
    $("#letterSkip").hidden = true;
  }

  envelope.addEventListener("click", () => {
    if (envelope.classList.contains("is-open")) return;
    Sound.coin();
    envelope.classList.add("is-open");
    setTimeout(() => {
      envelope.hidden = true;
      paper.hidden = false;
      $("#letterSkip").hidden = false;
      buildLetter();
      if (reduceMotion) finishLetter(); else typeAll();
    }, reduceMotion ? 0 : 750);
  });
  $("#letterSkip").addEventListener("click", finishLetter);
  $("#letterClose").addEventListener("click", () => {
    finishLetter();
    paper.hidden = true;
    envelope.hidden = false;
    envelope.classList.remove("is-open");
    envelope.focus();
  });

  /* ------------------------------------------------------------------
     NAV HIGHLIGHT + SCROLL REVEAL
     ------------------------------------------------------------------ */
  const navLinks = $$(".nav ul a");
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + en.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id], header[id], #galaxy").forEach((s) => navIO.observe(s));

  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); }
    });
  }, { threshold: 0.08 });
  $$(".reveal").forEach((el) => revealIO.observe(el));
})();
