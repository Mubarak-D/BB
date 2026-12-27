const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const out = "cubic-bezier(.16, 1, .3, 1)";
const wa = (text) => `https://wa.me/94773951612?text=${encodeURIComponent(text)}`;
const swap = (change) => {
  if (calm || !document.startViewTransition) {
    change();
    return null;
  }
  const t = document.startViewTransition(change);
  // a second click skips the first transition; its change still applies, so only real failures are worth a log
  t.ready.catch((e) => e.name === "AbortError" || console.error(e));
  return t;
};
const settled = (t) => (t ? t.finished : Promise.resolve());

const looks = [...document.querySelectorAll(".look")];
const byNo = (no) => looks.find((l) => l.dataset.no === no);
const imgOf = (l) => l.querySelector(".look__img img");

// hero: the next piece is drawn across the last one like a dupatta; the caption opens whichever is showing
const slides = [...document.querySelectorAll(".show__slide")];
const foot = document.querySelector("[data-show-foot]");
const cap = document.querySelector("[data-show-cap]");
const dots = document.querySelector("[data-dots]");
const pause = document.querySelector("[data-pause]");
dots.innerHTML = slides.map((s, i) => `<button type="button" aria-label="Show No. ${s.dataset.no}"${i ? "" : ' class="on" aria-current="true"'}><img src="${s.querySelector("img").getAttribute("src")}" alt=""><i></i></button>`).join("");
let shown = 0;
let draw = [];

const show = (next) => {
  if (next === shown) return;
  draw.forEach((a) => a.finish());
  const back = next < shown && !(shown === slides.length - 1 && next === 0);
  const old = slides[shown];
  const now = slides[next];
  slides.forEach((s) => s.classList.remove("was"));
  old.classList.replace("on", "was");
  now.classList.add("on");
  dots.children[shown].classList.remove("on");
  dots.children[shown].removeAttribute("aria-current");
  dots.children[next].classList.add("on");
  dots.children[next].setAttribute("aria-current", "true");
  shown = next;

  const look = byNo(now.dataset.no);
  cap.dataset.open = look.dataset.no;
  cap.textContent = `No. ${look.dataset.no}, ${look.dataset.name}`;
  if (calm) {
    now.animate([{ opacity: 0 }, { opacity: 1 }], 200);
    return;
  }
  const from = back ? -100 : 100;
  const o = { duration: 1100, easing: "cubic-bezier(.76, 0, .24, 1)" };
  // the frame and its photo move by opposite amounts, so only the edge travels and the photo holds still
  draw = [
    now.animate([{ transform: `translateX(${from}%)` }, { transform: "none" }], o),
    now.firstElementChild.animate([{ transform: `translateX(${-from}%)` }, { transform: "none" }], o),
    old.firstElementChild.animate([{ transform: "none" }, { transform: `translateX(${-from * 0.08}%)` }], o),
  ];
  cap.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: out });
};
[...dots.children].forEach((d, i) => d.addEventListener("click", () => show(i)));

// the progress bar is the clock: holding its animation holds the slideshow
const holds = new Set();
const hold = (why, on) => {
  holds[on ? "add" : "delete"](why);
  dots.classList.toggle("held", holds.size > 0);
};
if (calm) pause.hidden = true;
else {
  dots.addEventListener("animationend", () => show((shown + 1) % slides.length));
  pause.addEventListener("click", () => {
    hold("user", !holds.has("user"));
    pause.textContent = holds.has("user") ? "Play" : "Pause";
  });
  cap.addEventListener("pointerenter", () => hold("hover", true));
  cap.addEventListener("pointerleave", () => hold("hover", false));
  // a mouse click leaves focus behind, which shouldn't stop the show; keyboard focus should
  foot.addEventListener("focusin", (e) => hold("focus", e.target !== pause && e.target.matches(":focus-visible")));
  foot.addEventListener("focusout", () => hold("focus", false));
  document.addEventListener("visibilitychange", () => hold("tab", document.hidden));
  new IntersectionObserver(([e]) => hold("away", !e.isIntersecting)).observe(document.querySelector(".hero"));
}

const h1 = document.querySelector(".hero h1");
if (!calm) {
  h1.innerHTML = h1.textContent.split(" ").map((w) => `<span class="w"><span>${w}</span></span>`).join(" ");
  h1.querySelectorAll(".w > span").forEach((w, i) =>
    w.animate([{ transform: "translateY(110%)" }, { transform: "none" }], { duration: 1000, delay: 150 + i * 90, easing: out, fill: "backwards" })
  );
}

// the nav goes dark and clear while it floats over the photo, light once the page scrolls past it
const bar = document.querySelector(".bar");
const darkGrounds = new Set();
let barWatch;
const watchBar = () => {
  barWatch?.disconnect();
  darkGrounds.clear();
  const line = bar.getBoundingClientRect().top + bar.offsetHeight / 2;
  barWatch = new IntersectionObserver((entries) => {
    entries.forEach((e) => darkGrounds[e.isIntersecting ? "add" : "delete"](e.target));
    bar.classList.toggle("on-photo", darkGrounds.size > 0);
  }, { rootMargin: `${-line}px 0px ${line + 1 - innerHeight}px 0px` });
  document.querySelectorAll(".hero, .bridal__photo, .nuura, .foot").forEach((ground) => barWatch.observe(ground));
};

// Only Chromium runs an SVG filter on a backdrop; Safari and Firefox keep the plain glass from the stylesheet.
const bendsGlass = Boolean(navigator.userAgentData?.brands.some((b) => b.brand === "Chromium"));
const RIM = 20;
const bendGlass = () => {
  const w = bar.offsetWidth, h = bar.offsetHeight, r = h / 2;
  const map = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = map.getContext("2d");
  const px = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - Math.min(Math.max(x + 0.5, r), w - r), dy = y + 0.5 - r;
      const reach = Math.hypot(dx, dy) || 1;
      const bend = Math.max(0, 1 - (r - reach) / RIM) ** 2;
      const at = (y * w + x) * 4;
      px.data[at] = 128 - (dx / reach) * bend * 127;
      px.data[at + 1] = 128 - (dy / reach) * bend * 127;
      px.data[at + 2] = 128;
      px.data[at + 3] = 255;
    }
  }
  ctx.putImageData(px, 0, 0);
  const lens = document.querySelector("[data-lens]");
  lens.setAttribute("href", map.toDataURL());
  lens.setAttribute("width", w);
  lens.setAttribute("height", h);
  document.documentElement.style.setProperty("--glass", "url(#glass) blur(1.5px) saturate(1.7)");
};
new ResizeObserver(() => {
  watchBar();
  if (bendsGlass) bendGlass();
}).observe(bar);
addEventListener("resize", watchBar);

const [hour, minute] = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format().split(":").map(Number);
const isOpen = hour >= 10 && hour < 20;
document.querySelector("[data-now]").textContent = isOpen ? "Open now, closes at 8pm" : `Closed now, opens 10am ${hour < 10 ? "today" : "tomorrow"}`;
// one thread for every quarter hour the showroom is open
const quarter = isOpen ? (hour - 10) * 4 + Math.floor(minute / 15) : -1;
document.querySelector("[data-fringe]").innerHTML = Array.from({ length: 40 }, (_, i) => `<i style="--drop:${(i * 17) % 23}"${i === quarter ? ' class="now"' : i < quarter ? ' class="past"' : ""}></i>`).join("");

const sheet = document.querySelector("[data-sheet]");
const sheetImg = sheet.querySelector("img");
const sheetKeep = sheet.querySelector("[data-s-keep]");
const sheetKept = sheet.querySelector("[data-s-kept]");
let current = null;
let origin = null; // the photo the sheet grew out of, and so the one it shrinks back into
let named = null;
let morphRun = null;

const morph = (from, to, change) => {
  // an interrupted run leaves its name behind, and two elements sharing one name cancels the transition
  if (named) named.style.viewTransitionName = "";
  from.style.viewTransitionName = "look";
  named = from;
  const t = swap(() => {
    from.style.viewTransitionName = "";
    change();
    to.style.viewTransitionName = "look";
    named = to;
  });
  morphRun = t;
  settled(t).then(() => {
    if (morphRun === t) to.style.viewTransitionName = "";
  });
};

const fillSheet = (look) => {
  current = look;
  sheet.style.setProperty("--tone", look.dataset.tone);
  sheetImg.src = imgOf(look).src;
  sheetImg.alt = look.dataset.name;
  sheet.querySelector("[data-s-no]").textContent = `No. ${look.dataset.no}`;
  sheet.querySelector("[data-s-name]").textContent = look.dataset.name;
  sheet.querySelector("[data-s-kind]").textContent = look.dataset.kind;
  sheet.querySelector("[data-s-ask]").href = wa(`Hi Bollywood Boutique, I saw No. ${look.dataset.no}, ${look.dataset.name} on your website. Could you send me the price and sizes?`);
  syncKeep(look);
};

const openLook = (look, img, opener) => {
  origin = { img, opener };
  hold("sheet", true);
  morph(img, sheetImg, () => {
    fillSheet(look);
    if (!sheet.open) sheet.showModal();
  });
};

const closeSheet = () => {
  if (!sheet.open) return;
  morph(sheetImg, origin.img, () => {
    sheet.close();
    origin.opener.focus({ preventScroll: true });
    origin.opener.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
};

const step = (by) => {
  const visible = looks.filter((l) => !l.hidden);
  const list = visible.includes(current) ? visible : looks;
  const look = list[(list.indexOf(current) + by + list.length) % list.length];
  fillSheet(look);
  if (!look.hidden) origin = { img: imgOf(look), opener: look.querySelector(".look__img") };
  if (!calm) sheetImg.animate([{ opacity: 0, transform: `translateX(${by * 6}%)` }, { opacity: 1, transform: "none" }], { duration: 450, easing: out });
};

looks.forEach((l) => l.querySelector(".look__img").addEventListener("click", (e) => openLook(l, imgOf(l), e.currentTarget)));
document.querySelectorAll("[data-closer]").forEach((b) => b.addEventListener("click", () => openLook(byNo(b.dataset.closer), b.querySelector("img"), b)));
cap.addEventListener("click", () => openLook(byNo(cap.dataset.open), slides[shown].querySelector("img"), cap));
sheet.querySelector("[data-close]").addEventListener("click", closeSheet);
sheet.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => step(Number(b.dataset.step))));
sheet.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
});
sheet.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(); });
sheet.addEventListener("close", () => hold("sheet", false));
sheet.addEventListener("click", (e) => e.target === sheet && closeSheet());

// scroll reveals wait on their first frame from load, so nothing shows, vanishes and then animates in
const held = new Map();
const wait = (el, frames, duration, delay = 0) => {
  const a = el.animate(frames, { duration, delay, easing: out, fill: "backwards" });
  a.pause();
  return a;
};
if (!calm) {
  const rise = [{ opacity: 0, transform: "translateY(32px)" }, { opacity: 1, transform: "none" }];
  const lineUp = [{ transform: "translateY(110%)" }, { transform: "none" }];
  const reveal = (sel, make) => document.querySelectorAll(sel).forEach((el) => held.set(el, make(el)));
  reveal(".hero__copy > p, .hero__cta", (el) => [wait(el, rise, 900, 300)]);
  reveal(".look", (el) => [
    wait(el.querySelector(".look__img"), [{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0)" }], 1000),
    wait(el.querySelector(".look__img img"), [{ transform: "scale(1.25)" }, { transform: "none" }], 1400),
    wait(el.querySelector(".look__cap"), rise, 1000, 300),
  ]);
  reveal(".occasion", (el) => [
    wait(el.firstElementChild, [{ clipPath: "inset(0 100% 0 0 round 6px)" }, { clipPath: "inset(0 round 6px)" }], 900),
    wait(el.lastElementChild, rise, 900, 200),
  ]);
  reveal(".collection__head", (el) => [...el.children].map((c, i) => wait(c, rise, 900, i * 80)));
  // starts part open: the observer never fires for a fully clipped element
  reveal(".ask", (el) => [wait(el, [{ clipPath: "inset(70% 0 0 0 round 6px)" }, { clipPath: "inset(0 round 6px)" }], 1000)]);
  reveal(".closer h2", (el) => [wait(el, rise, 1100)]);
  reveal(".closer__item", (el) => [wait(el.querySelector(".closer__img"), [{ clipPath: "inset(50% 0 round 6px)" }, { clipPath: "inset(0 round 6px)" }], 1200)]);
  reveal(".foot__word", (el) => [...el.querySelectorAll(".line > span")].map((l, i) => wait(l, lineUp, 1100, i * 120)));
  reveal(".bridal__copy", (el) => [...el.children].map((c, i) => wait(c, rise, 900, i * 80)));
  reveal(".nuura__copy", (el) => [...el.children].map((c, i) => wait(c, rise, 900, i * 80)));
  reveal(".visit h2, .visit__place, .visit__lines, .foot__links li", (el) => [wait(el, rise, 900)]);
  reveal(".day__fringe", (el) => [...el.children].map((thread, i) => wait(thread, [{ transform: "scaleY(0)" }, { transform: "none" }], 900, i * 18)));

  const io = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach(({ target }, n) => {
      io.unobserve(target);
      held.get(target)?.forEach((a) => {
        a.effect.updateTiming({ delay: a.effect.getTiming().delay + Math.min(n * 80, 400) });
        a.play();
      });
      held.delete(target);
    });
  }, { threshold: 0.12 });
  held.forEach((_, el) => io.observe(el));
}

const grid = document.querySelector(".grid");
const chipRow = document.querySelector("[data-chips]");
const chips = [...chipRow.children];
const shownNote = document.querySelector("[data-shown]");
const matches = (l, want) => want === "all" || l.dataset.type.split(" ").includes(want);
let filterRun = null;

chips.forEach((chip) => {
  const want = chip.dataset.filter;
  const total = looks.filter((l) => matches(l, want)).length;
  chip.insertAdjacentHTML("beforeend", ` <span>${total}</span>`);
  chip.addEventListener("click", () => {
    chips.forEach((c) => c.setAttribute("aria-pressed", c === chip));
    chipRow.scrollTo({ left: chip.offsetLeft - (chipRow.clientWidth - chip.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
    // cards still waiting for their scroll reveal would slide around as blanks
    looks.forEach((l) => {
      held.get(l)?.forEach((a) => a.cancel());
      held.delete(l);
      l.style.viewTransitionName = `card-${l.dataset.no}`;
    });
    document.documentElement.classList.add("filtering");
    const t = swap(() => {
      grid.dataset.view = want;
      looks.forEach((l) => (l.hidden = !matches(l, want)));
      // a shorter grid can end up above the pinned chips, leaving nothing on screen
      if (grid.getBoundingClientRect().top < chipRow.getBoundingClientRect().bottom) grid.scrollIntoView({ behavior: "instant" });
    });
    shownNote.textContent = `${total} ${total === 1 ? "piece" : "pieces"} shown`;
    filterRun = t;
    settled(t).then(() => {
      if (filterRun !== t) return;
      document.documentElement.classList.remove("filtering");
      looks.forEach((l) => (l.style.viewTransitionName = ""));
    });
  });
});

document.querySelectorAll("[data-go]").forEach((tile) =>
  tile.addEventListener("click", () => {
    chips.find((c) => c.dataset.filter === tile.dataset.go).click();
    grid.scrollIntoView({ block: "start" });
  })
);

const tray = document.querySelector("[data-tray]");
const pile = tray.querySelector("[data-pile]");
const count = tray.querySelector("[data-count]");
const send = tray.querySelector("[data-send]");
const keptNote = document.querySelector("[data-kept-note]");
let kept = [];

const STORE = "bollywood-kept";
const savedKept = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    return Array.isArray(saved) ? [...new Set(saved.map(byNo).filter(Boolean))] : [];
  } catch (e) {
    console.warn("could not read kept pieces:", e.message);
    return [];
  }
};
const saveKept = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(kept.map((l) => l.dataset.no)));
  } catch (e) {
    console.warn("kept pieces will not survive a reload:", e.message);
  }
};

const syncKeep = (look) => {
  const on = kept.includes(look);
  const btn = look.querySelector(".keep");
  btn.setAttribute("aria-pressed", on);
  btn.textContent = on ? "Kept" : "Keep";
  if (current === look) {
    sheetKeep.setAttribute("aria-pressed", on);
    sheetKeep.textContent = on ? "Kept" : "Keep this one";
  }
  sheetKept.textContent = kept.length ? `${kept.length} kept so far` : "";
};

const fillPile = () =>
  pile.replaceChildren(
    ...kept.slice(-4).map((l) => {
      const thumb = new Image();
      thumb.src = imgOf(l).src;
      thumb.alt = "";
      return thumb;
    })
  );

const syncTray = () => {
  tray.hidden = kept.length === 0;
  send.href = wa(`Hi Bollywood Boutique, I saw these on your website. Could you send me prices and sizes?\n\n${kept.map((l) => `- No. ${l.dataset.no}, ${l.dataset.name}`).join("\n")}`);
  fillPile();
};

const landed = () => {
  pile.querySelector(".waiting")?.classList.remove("waiting");
  count.textContent = kept.length;
  count.animate([{ transform: "translateY(-70%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: out });
  tray.animate([{ transform: "none" }, { transform: "scale(1.06)" }, { transform: "none" }], { duration: 260, easing: out });
};

// the shop folds a piece and sets it aside; keeping one does the same, then adds it to the pile
const foldAway = (look, slot) => {
  const a = (sheet.open ? sheetImg : imgOf(look)).getBoundingClientRect();
  const b = slot.getBoundingClientRect();
  const x = a.left + a.width / 2;
  const y = Math.min(Math.max(a.top + a.height / 2, 90), innerHeight - 90);
  const fold = document.createElement("div");
  fold.className = "fold";
  fold.style.left = `${x - 60}px`;
  fold.style.top = `${y - 75}px`;
  fold.innerHTML = `<div><img src="${imgOf(look).src}" alt=""></div><div><img src="${imgOf(look).src}" alt=""></div>`;
  (sheet.open ? sheet : document.body).append(fold);
  fold.lastElementChild.animate([{ transform: "none" }, { transform: "rotateX(180deg)" }], { duration: 260, delay: 90, easing: "cubic-bezier(.6, 0, .3, 1)", fill: "both" });
  // folded, only the top half is left, so aim its middle at the slot
  const dx = b.left + b.width / 2 - x;
  const dy = b.top + b.height / 2 - y;
  const s = 0.3;
  return fold.animate(
    [{ transform: "none" }, { transform: `translate(${dx * 0.45}px, ${dy * 0.3 - 50}px) rotate(-6deg) scale(.8)`, offset: 0.45 }, { transform: `translate(${dx}px, ${dy + 37.5 * s}px) scale(${s})` }],
    { duration: 520, delay: 350, easing: "cubic-bezier(.5, 0, .2, 1)", fill: "forwards" }
  ).finished.then(() => fold.remove());
};

const toggleKeep = (look) => {
  const adding = !kept.includes(look);
  kept = adding ? [...kept, look] : kept.filter((l) => l !== look);
  saveKept();
  syncKeep(look);
  const wasHidden = tray.hidden;
  syncTray();
  keptNote.textContent = `${kept.length} kept`;
  if (!adding || calm) {
    count.textContent = kept.length;
    return;
  }
  pile.lastElementChild.classList.add("waiting");
  // measured before the tray slides up, otherwise the target is still below the screen
  const flight = foldAway(look, sheet.open ? sheetKept : pile.offsetWidth ? pile.lastElementChild : count);
  if (wasHidden) {
    count.textContent = kept.length;
    tray.animate([{ transform: "translateY(160%)" }, { transform: "none" }], { duration: 550, easing: out });
  }
  flight.then(landed);
};
looks.forEach((l) => l.querySelector(".keep").addEventListener("click", () => toggleKeep(l)));
sheetKeep.addEventListener("click", () => toggleKeep(current));
tray.querySelector("[data-clear]").addEventListener("click", () => {
  const cleared = kept;
  kept = [];
  saveKept();
  cleared.forEach(syncKeep);
  syncTray();
  keptNote.textContent = "0 kept";
  chips.find((c) => c.getAttribute("aria-pressed") === "true").focus({ preventScroll: true });
});

kept = savedKept();
kept.forEach(syncKeep);
count.textContent = kept.length;
syncTray();

const functions = [...document.querySelectorAll("[data-functions] button")];
const bridalAsk = document.querySelector("[data-bridal-ask]");
const bridalPlain = bridalAsk.href;
functions.forEach((f) =>
  f.addEventListener("click", () => {
    f.setAttribute("aria-pressed", f.getAttribute("aria-pressed") !== "true");
    const picked = functions.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent);
    bridalAsk.href = picked.length
      ? `https://wa.me/94773951612?text=${encodeURIComponent(`Hi Bollywood Boutique, I'm getting married and need outfits for: ${picked.join(", ")}. My date is: `)}`
      : bridalPlain;
  })
);

const nuura = document.querySelector("[data-nuura]");
nuura.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const box = nuura.getBoundingClientRect();
  nuura.classList.add("follow");
  nuura.style.setProperty("--lx", `${((e.clientX - box.left) / box.width) * 100}%`);
  nuura.style.setProperty("--ly", `${((e.clientY - box.top) / box.height) * 100}%`);
});
nuura.addEventListener("pointerleave", () => {
  nuura.classList.remove("follow");
  nuura.style.removeProperty("--lx");
  nuura.style.removeProperty("--ly");
});
