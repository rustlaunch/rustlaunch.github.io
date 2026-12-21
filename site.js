// Toolbar: a floating pill at the top; flat and edge to edge after a little scrolling down;
// hidden when you keep scrolling down; back as a pill as soon as you scroll up. The pinned
// intro is drawn from the scroll position. The Download button lights up once the hero's own
// is out of sight; the link for the section on screen is marked.
(() => {
  const bar = document.getElementById("bar");
  const menu = document.getElementById("menu");
  const label = document.querySelector("#bar-dl span");
  const setDownload = on => {
    bar.classList.toggle("show-dl", on);
    label.textContent = on ? "Download 1.0.0" : "Download";
  };
  let last = window.scrollY;
  let ticking = false;

  const HIDE_AFTER = 640;

  // The pinned intro. p runs 0 to 1 over the intro's scroll distance:
  // 0 to 0.45 the orange rises and pushes the headline out, 0.4 to 0.8 the library comes in,
  // then it holds until the page scrolls on.
  const intro = document.getElementById("intro");
  const hero = document.getElementById("hero");
  const fill = document.getElementById("fill");
  const shot = document.getElementById("shot");
  const pinned = document.documentElement.classList.contains("anim");
  const clamp = v => Math.min(1, Math.max(0, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let introP = 0;
  // Measured once and on resize, never while scrolling: reading layout every frame next to
  // the style writes below forced a full layout per frame.
  let introTop = 0, total = 1, h = 1, peek = 72;
  const measure = () => {
    if (!pinned) return;
    h = fill.parentElement.clientHeight || window.innerHeight;
    introTop = intro.getBoundingClientRect().top + window.scrollY;
    total = Math.max(1, intro.offsetHeight - h);
    peek = parseFloat(getComputedStyle(hero).bottom) || 72;
  };
  // Only transforms and opacity change per frame, so the compositor does the work; the
  // rounded corners switch once, by class, instead of being repainted every frame.
  const drawIntro = () => {
    if (!pinned) return;
    introP = clamp((window.scrollY - introTop) / total);
    const a = easeInOut(clamp(introP / 0.45));
    const b = ease(clamp((introP - 0.4) / 0.4));
    fill.style.transform = `translate3d(0, ${(1 - a) * (h - peek)}px, 0)`;
    fill.classList.toggle("full", a > 0.97);
    // The orange's top edge pushes the headline up with it; it fades only near the top.
    hero.style.transform = `translate3d(0, ${-a * (h - peek)}px, 0) scale(${1 - a * 0.05})`;
    hero.style.opacity = String(clamp((1 - a) * 2.2));
    shot.style.transform = `translate3d(0, ${(1 - b) * h * 0.55}px, 0) scale(${0.9 + b * 0.1})`;
    shot.style.opacity = String(clamp(b * 1.6));
  };
  window.addEventListener("resize", () => {
    measure();
    drawIntro();
  });
  measure();
  drawIntro();
  const onScroll = () => {
    const y = Math.max(0, window.scrollY);
    const open = bar.classList.contains("open");
    if (y < 12) {
      bar.classList.remove("flat", "away");
    } else if (!open && y > last + 3) {
      bar.classList.add("flat");
      bar.classList.toggle("away", y > HIDE_AFTER);
    } else if (y < last - 3) {
      bar.classList.remove("flat", "away");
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

  // Photo viewer: the picture grows from its place on the page to fill the screen.
  const lb = document.getElementById("lb");
  const lbImg = document.getElementById("lb-img");
  const lbX = document.getElementById("lb-x");
  let lbFrom = null;
  const fromTransform = (r, t) => `translate3d(${r.left - t.left}px, ${r.top - t.top}px, 0) scale(${r.width / t.width})`;
  const openShot = img => {
    if (lbFrom) return;
    lbFrom = img;
    const r = img.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const padX = Math.min(56, vw * 0.04), padY = vw < 600 ? 72 : 80;
    const k = Math.min((vw - 2 * padX) / r.width, (vh - 2 * padY) / r.height);
    const t = { width: r.width * k, height: r.height * k };
    t.left = (vw - t.width) / 2;
    t.top = (vh - t.height) / 2;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    Object.assign(lbImg.style, { left: `${t.left}px`, top: `${t.top}px`, width: `${t.width}px`, height: `${t.height}px`, transition: "none", transform: fromTransform(r, t) });
    lbImg.dataset.t = JSON.stringify(t);
    // Keep the page from shifting when its scrollbar goes away.
    document.body.style.paddingRight = `${window.innerWidth - vw}px`;
    document.documentElement.style.overflow = "hidden";
    img.style.visibility = "hidden";
    lb.hidden = false;
    void lbImg.offsetWidth;
    lbImg.style.transition = "";
    lbImg.style.transform = "none";
    lb.classList.add("open");
    lbX.focus({ preventScroll: true });
  };
  const closeShot = () => {
    if (!lbFrom || !lb.classList.contains("open")) return;
    const img = lbFrom;
    lb.classList.remove("open");
    lbImg.style.transform = fromTransform(img.getBoundingClientRect(), JSON.parse(lbImg.dataset.t));
    const done = () => {
      lb.hidden = true;
      img.style.visibility = "";
      document.documentElement.style.overflow = "";
      document.body.style.paddingRight = "";
      lbFrom = null;
    };
    lbImg.addEventListener("transitionend", function end(e) {
      if (e.propertyName !== "transform") return;
      lbImg.removeEventListener("transitionend", end);
      done();
    });
    // Without animations no transitionend comes.
    if (getComputedStyle(lbImg).transitionDuration === "0s") done();
  };
  document.querySelectorAll(".shot img").forEach(img => img.addEventListener("click", () => openShot(img)));
  lb.addEventListener("click", closeShot);
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeShot();
  });

  if (!("IntersectionObserver" in window)) {
    document.documentElement.classList.add("no-js");
    return;
  }

  // Without the pinned intro, the hero button leaving the screen decides it instead.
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
  // Above the first linked section nothing is marked.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) links.forEach(a => a.classList.remove("on"));
  }, { rootMargin: "-45% 0px -50% 0px" }).observe(document.getElementById("numbers"));

  const reveal = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) {
        const el = e.target;
        el.classList.add("in");
        reveal.unobserve(el);
        // Once in, hand the element back its own hover transitions.
        el.addEventListener("transitionend", function done(ev) {
          if (ev.target !== el || ev.propertyName !== "transform") return;
          el.removeEventListener("transitionend", done);
          el.classList.remove("reveal", "in");
          el.style.removeProperty("--i");
        });
      }
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach(el => {
    // Siblings in a grid (stats, cards, columns, questions) come in one after another.
    const kin = [...el.parentElement.children].filter(c => c.classList.contains("reveal"));
    if (kin.length > 1) el.style.setProperty("--i", String(kin.indexOf(el) % 4));
    reveal.observe(el);
  });
})();
