// Toolbar: a floating pill; going down it turns flat halfway to the features section and is
// gone by the time that section reaches the top; any scroll up brings the pill back. The
// pinned intro is drawn from the scroll position. Screenshots and boxes open like flashcards.
// Boxes and screenshots float and lean toward the mouse. The section on screen is marked in
// the toolbar.
(() => {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = document.getElementById("bar");
  const menu = document.getElementById("menu");
  const label = document.querySelector("#bar-dl span");
  const setDownload = on => {
    bar.classList.toggle("show-dl", on);
    label.textContent = on ? "Download 1.0.0" : "Download";
  };
  const clamp = v => Math.min(1, Math.max(0, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // The pinned intro. p runs 0 to 1 over the intro's scroll distance: 0 to 0.45 the orange
  // rises and pushes the headline out, 0.4 to 0.8 the library slides in from the left, then it
  // holds until the page scrolls on.
  const intro = document.getElementById("intro");
  const hero = document.getElementById("hero");
  const fill = document.getElementById("fill");
  const heroShot = document.getElementById("shot");
  const pinned = root.classList.contains("anim");
  let introP = 0;
  // Measured once and on resize, never while scrolling, so scrolling never forces a layout.
  let introTop = 0, total = 1, h = 1, w = 1, peek = 72;
  const measure = () => {
    if (!pinned) return;
    h = fill.parentElement.clientHeight || window.innerHeight;
    w = fill.parentElement.clientWidth || window.innerWidth;
    introTop = intro.getBoundingClientRect().top + window.scrollY;
    total = Math.max(1, intro.offsetHeight - h);
    peek = parseFloat(getComputedStyle(hero).bottom) || 72;
  };
  // Only transforms and opacity change per frame; the rounded corners switch once, by class.
  const drawIntro = () => {
    if (!pinned) return;
    introP = clamp((window.scrollY - introTop) / total);
    const a = easeInOut(clamp(introP / 0.45));
    const b = ease(clamp((introP - 0.4) / 0.4));
    fill.style.transform = `translate3d(0, ${(1 - a) * (h - peek)}px, 0)`;
    fill.classList.toggle("full", a > 0.97);
    hero.style.transform = `translate3d(0, ${-a * (h - peek)}px, 0) scale(${1 - a * 0.05})`;
    hero.style.opacity = String(clamp((1 - a) * 2.2));
    heroShot.style.transform = `translate3d(${-(1 - b) * w * 0.85}px, 0, 0) scale(${0.92 + b * 0.08})`;
    heroShot.style.opacity = String(clamp(b * 1.4));
  };
  window.addEventListener("resize", () => {
    measure();
    drawIntro();
  });
  measure();
  drawIntro();

  // Toolbar, by where you are going down: gone by the time the features section reaches the
  // top, flat from halfway there. Measured on load and resize, never while scrolling.
  const features = document.getElementById("features");
  let hideAt = 1;
  const measureBar = () => {
    hideAt = Math.max(1, features.getBoundingClientRect().top + window.scrollY - 120);
  };
  measureBar();
  window.addEventListener("resize", measureBar);
  window.addEventListener("load", measureBar);
  let last = window.scrollY, ticking = false;
  const onScroll = () => {
    const y = Math.max(0, window.scrollY);
    const open = bar.classList.contains("open");
    if (y < 12 || y < last - 3) {
      bar.classList.remove("flat", "away");
    } else if (!open && y > last) {
      bar.classList.toggle("flat", y >= hideAt / 2);
      bar.classList.toggle("away", y >= hideAt);
    }
    last = y;
    drawIntro();
    if (pinned) setDownload(introP > 0.3);
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  menu.addEventListener("click", () => {
    const open = bar.classList.toggle("open");
    menu.setAttribute("aria-expanded", String(open));
    if (open) bar.classList.remove("away");
  });
  document.querySelectorAll(".sheet a").forEach(a => a.addEventListener("click", () => {
    bar.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }));

  // Flashcards: the picture or box flips over as it grows from its place to the middle of the
  // screen; the back shows it big. X, Esc or a click outside flips it back.
  const lb = document.getElementById("lb");
  const card = document.getElementById("lb-card");
  const lbX = document.getElementById("lb-x");
  const BOXES = ".stat, .card, .col, .step-text, .panel";
  let from = null, flip = null;
  const face = (src, back) => {
    const f = document.createElement("div");
    f.className = back ? "lb-face lb-back" : "lb-face";
    if (src.tagName === "IMG") {
      const img = document.createElement("img");
      img.src = src.currentSrc || src.src;
      img.alt = back ? src.alt : "";
      f.append(img);
    } else {
      const c = src.cloneNode(true);
      c.classList.remove("reveal", "in", "tilt", "floaty", "live");
      c.removeAttribute("style");
      c.removeAttribute("id");
      f.append(c);
      // Boxes drawn as just a line and text get a card behind them on the way.
      if (src.matches(".col, .step-text")) f.classList.add("plain");
    }
    return f;
  };
  const openCard = src => {
    if (from) return;
    from = src;
    const plain = src.matches(".col, .step-text");
    const r = src.getBoundingClientRect();
    const pad = plain ? 24 : 0;
    const box = { left: r.left - pad, top: r.top - pad, width: r.width + 2 * pad, height: r.height + 2 * pad };
    const vw = root.clientWidth, vh = window.innerHeight;
    const padX = Math.min(56, vw * 0.04), padY = vw < 600 ? 72 : 80;
    let k = Math.min((vw - 2 * padX) / box.width, (vh - 2 * padY) / box.height);
    if (src.tagName !== "IMG") k = Math.min(k, 2.2);
    const dx = vw / 2 - (box.left + box.width / 2), dy = vh / 2 - (box.top + box.height / 2);
    card.replaceChildren(face(src, false), face(src, true));
    card.classList.toggle("is-img", src.tagName === "IMG");
    card.style.setProperty("--pad", `${pad}px`);
    Object.assign(card.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    document.body.style.paddingRight = `${window.innerWidth - vw}px`;
    root.style.overflow = "hidden";
    src.style.visibility = "hidden";
    lb.hidden = false;
    flip = card.animate([
      { transform: "perspective(1800px) translate3d(0, 0, 0) scale(1) rotateY(0deg)" },
      { transform: `perspective(1800px) translate3d(${dx * 0.5}px, ${dy * 0.5}px, 160px) scale(${(1 + k) / 2}) rotateY(100deg)`, offset: 0.5 },
      { transform: `perspective(1800px) translate3d(${dx}px, ${dy}px, 0) scale(${k}) rotateY(180deg)` },
    ], { duration: calm ? 0 : 760, easing: "cubic-bezier(.3, .7, .25, 1)", fill: "forwards" });
    requestAnimationFrame(() => lb.classList.add("open"));
    lbX.focus({ preventScroll: true });
  };
  const closeCard = () => {
    if (!from || !flip || !lb.classList.contains("open")) return;
    const src = from;
    lb.classList.remove("open");
    flip.reverse();
    flip.onfinish = () => {
      flip.cancel();
      flip = null;
      lb.hidden = true;
      card.replaceChildren();
      src.style.visibility = "";
      root.style.overflow = "";
      document.body.style.paddingRight = "";
      from = null;
    };
  };
  document.querySelectorAll(".shot img").forEach(img => img.addEventListener("click", () => openCard(img)));
  document.querySelectorAll(BOXES).forEach(b => {
    b.classList.add("flippable");
    b.addEventListener("click", e => {
      if (e.target.closest("a, button, summary")) return;
      openCard(b);
    });
  });
  lb.addEventListener("click", closeCard);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeCard();
  });

  if (!("IntersectionObserver" in window)) {
    root.classList.add("no-js");
    return;
  }

  if (!pinned) {
    new IntersectionObserver(([e]) => setDownload(!e.isIntersecting)).observe(document.getElementById("hero-cta"));
  }

  const links = [...document.querySelectorAll(".links a")];
  const sections = links.map(a => document.querySelector(a.getAttribute("href")));
  const spy = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const i = sections.indexOf(e.target);
      links.forEach((a, j) => a.classList.toggle("on", j === i));
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(s => spy.observe(s));
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) links.forEach(a => a.classList.remove("on"));
  }, { rootMargin: "-45% 0px -50% 0px" }).observe(document.getElementById("numbers"));

  const reveal = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      el.classList.add("in");
      reveal.unobserve(el);
      // Once in, hand the element back its own transitions (hover, tilt).
      el.addEventListener("transitionend", function done(ev) {
        if (ev.target !== el || ev.propertyName !== "transform") return;
        el.removeEventListener("transitionend", done);
        el.classList.remove("reveal", "in");
        el.style.removeProperty("--i");
      });
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach(el => {
    const kin = [...el.parentElement.children].filter(c => c.classList.contains("reveal"));
    if (kin.length > 1) el.style.setProperty("--i", String(kin.indexOf(el) % 4));
    reveal.observe(el);
  });

  if (calm) return;

  // Floating: a slow bob on the GPU, running only while the element is on screen. Each one
  // starts at a different point so they don't move in step.
  const floaters = [...document.querySelectorAll(`${BOXES}, .shot`)];
  floaters.forEach((el, i) => {
    el.classList.add("floaty", "tilt");
    el.style.setProperty("--fd", `${-((i * 1.7) % 7)}s`);
    el.dataset.depth = String(0.6 + ((i * 0.37) % 0.7));
  });
  const onScreen = new Set();
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      e.target.classList.toggle("live", e.isIntersecting);
      if (e.isIntersecting) onScreen.add(e.target);
      else onScreen.delete(e.target);
    }
  });
  floaters.forEach(el => seen.observe(el));

  // Mouse: what's on screen leans toward the pointer and drifts a few pixels with it. One
  // value for the whole page (no per-element measuring), scaled by each element's depth.
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let nx = 0, ny = 0, queued = false;
  const lean = () => {
    queued = false;
    for (const el of onScreen) {
      if (el.classList.contains("reveal") || el === from) continue;
      const d = Number(el.dataset.depth) || 1;
      const m = Math.hypot(nx, ny);
      el.style.rotate = m < 0.01 ? "none" : `${-ny} ${nx} 0 ${m * 3.2 * d}deg`;
      // The intro's screenshot is moved by the scroll; it only leans.
      if (el !== heroShot) el.style.transform = `translate3d(${nx * 9 * d}px, ${ny * 7 * d}px, 0)`;
    }
  };
  document.addEventListener("mousemove", e => {
    nx = (e.clientX / window.innerWidth) * 2 - 1;
    ny = (e.clientY / window.innerHeight) * 2 - 1;
    if (!queued) {
      queued = true;
      requestAnimationFrame(lean);
    }
  }, { passive: true });
  document.addEventListener("mouseleave", () => {
    nx = 0;
    ny = 0;
    requestAnimationFrame(lean);
  });
  // Newly revealed elements pick up the current lean.
  window.addEventListener("scroll", () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(lean);
    }
  }, { passive: true });
})();
