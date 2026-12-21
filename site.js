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
  const drawIntro = () => {
    if (!pinned) return;
    const h = fill.parentElement.clientHeight || window.innerHeight;
    const total = intro.offsetHeight - h;
    introP = clamp(-intro.getBoundingClientRect().top / total);
    const peek = parseFloat(getComputedStyle(hero).bottom) || 72;
    const a = easeInOut(clamp(introP / 0.45));
    const b = ease(clamp((introP - 0.4) / 0.4));
    const rise = (1 - a) * (h - peek);
    fill.style.transform = `translate3d(0, ${rise}px, 0)`;
    fill.style.borderRadius = `${28 * (1 - a)}px ${28 * (1 - a)}px 0 0`;
    // The orange's top edge pushes the headline up with it; it fades only near the top.
    hero.style.transform = `translate3d(0, ${-a * (h - peek)}px, 0) scale(${1 - a * 0.05})`;
    hero.style.opacity = String(clamp((1 - a) * 2.2));
    shot.style.transform = `translate3d(0, ${(1 - b) * h * 0.55}px, 0) scale(${0.9 + b * 0.1})`;
    shot.style.opacity = String(clamp(b * 1.6));
  };
  window.addEventListener("resize", drawIntro);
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
        e.target.classList.add("in");
        reveal.unobserve(e.target);
      }
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach(el => reveal.observe(el));
})();
