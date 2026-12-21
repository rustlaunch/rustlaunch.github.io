// Toolbar: a floating pill at the top; flat and edge to edge after a little scrolling down;
// hidden when you keep scrolling down; back as a pill as soon as you scroll up. The Download
// button lights up once the big one in the hero is out of sight; the link for the section on
// screen is marked.
(() => {
  const bar = document.getElementById("bar");
  const menu = document.getElementById("menu");
  const label = document.querySelector("#bar-dl span");
  let last = window.scrollY;
  let ticking = false;

  const HIDE_AFTER = 320;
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

  const hero = document.getElementById("hero-cta");
  new IntersectionObserver(([e]) => {
    const gone = !e.isIntersecting;
    bar.classList.toggle("show-dl", gone);
    label.textContent = gone ? "Download 1.0.0" : "Download";
  }).observe(hero);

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
