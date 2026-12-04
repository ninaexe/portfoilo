/* ============================================================
   NINA.EXE — boot sequence, rendering, interactions
   ============================================================ */
(function () {
  const D = window.NINA;
  const $ = (s) => document.querySelector(s);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  /* ---------------- render content ---------------- */
  const SECTIONS = ["projects", "about", "skills", "certifications", "contact"];
  SECTIONS.forEach((s, i) => {
    const li = el("li");
    const a = el("a");
    a.href = "#" + s;
    a.dataset.section = s;
    a.innerHTML = `<span class="nav-num">[0${i + 1}]</span> ${s}`;
    li.append(a);
    $("#nav-links").append(li);
  });

  $("#hero-role").textContent = "> " + D.role;
  $("#hero-description").textContent = D.description;
  D.interests.forEach((t) => $("#hero-interests").append(el("li", null, t)));

  if (D.portrait) {
    const wrap = el("div", "portrait-img");
    wrap.style.setProperty("--img", `url("${D.portrait}")`);
    const img = el("img");
    img.src = D.portrait;
    img.alt = "Portrait of " + D.name;
    wrap.append(img);
    $(".hero-sigil").replaceWith(wrap);
  }

  D.projects.forEach((p, i) => {
    const card = el("article", "project-card reveal");
    card.style.setProperty("--i", i);
    const preview = el("div", "project-preview");
    if (p.image) {
      const img = el("img");
      img.src = p.image; img.alt = p.title; img.loading = "lazy";
      preview.append(img);
    } else {
      preview.innerHTML = `<span class="preview-num">${String(i + 1).padStart(2, "0")}</span><span class="preview-label">no_signal.png</span>`;
    }
    const copy = el("div", "project-copy");
    copy.append(el("p", "project-category", p.category));
    const h = el("h3", "glitch-hover", p.title);
    h.dataset.text = p.title;
    copy.append(h, el("p", null, p.description));
    const tags = el("ul", "tags");
    p.technologies.forEach((t) => tags.append(el("li", null, t)));
    copy.append(tags);
    const links = el("div", "project-links");
    if (p.github) links.append(Object.assign(el("a", "project-link", "[ source ↗ ]"), { href: p.github, target: "_blank", rel: "noopener" }));
    if (p.demo) links.append(Object.assign(el("a", "project-link", "[ live ↗ ]"), { href: p.demo, target: "_blank", rel: "noopener" }));
    copy.append(links);
    card.append(preview, copy);
    $("#project-grid").append(card);
  });

  D.about.forEach((t) => $("#about-copy").append(el("p", null, t)));
  const term = $("#about-terminal");
  const keyW = Math.max(...Object.keys(D.stats).map((k) => k.length));
  term.innerHTML =
    `<span class="t-prompt">nina@exe:~$</span> cat profile.cfg\n\n` +
    Object.entries(D.stats)
      .map(([k, v]) => `<span class="t-key">${k.padEnd(keyW)}</span> <span class="t-dim">::</span> ${escapeHtml(v)}`)
      .join("\n") +
    `\n\n<span class="t-prompt">nina@exe:~$</span> <span class="cursor">_</span>`;

  D.skills.forEach((g, i) => {
    const box = el("div", "skill-group reveal");
    box.style.setProperty("--i", i);
    box.append(el("h3", null, g.title));
    const ul = el("ul");
    g.items.forEach((s) => ul.append(el("li", null, s)));
    box.append(ul);
    $("#skills-grid").append(box);
  });

  const STATUS = { completed: "✓ completed", "in-progress": "◐ in progress", planned: "○ planned" };
  D.certifications.forEach((c, i) => {
    const li = el("li", "certification-record reveal");
    li.style.setProperty("--i", i);
    li.innerHTML = `
      <span class="certification-index">${String(i + 1).padStart(2, "0")}</span>
      <div class="certification-identity">
        <h3 class="certification-title"></h3>
        <p class="certification-issuer"></p>
      </div>
      <span class="certification-status status-${c.status}">${STATUS[c.status] || c.status}${c.year ? " · " + c.year : ""}</span>`;
    li.querySelector(".certification-title").textContent = c.title;
    li.querySelector(".certification-issuer").textContent = `${c.issuer} // ${c.category}`;
    if (c.url) {
      const a = Object.assign(el("a", "certification-credential", "[ credential ↗ ]"), { href: c.url, target: "_blank", rel: "noopener" });
      li.querySelector(".certification-identity").append(a);
    }
    $("#cert-log").append(li);
  });

  D.contact.forEach((c) => {
    const li = el("li");
    const a = el("a");
    a.href = c.href;
    if (!c.href.startsWith("mailto:")) { a.target = "_blank"; a.rel = "noopener"; }
    a.innerHTML = `<span class="contact-arrow">&gt;</span> <span class="contact-label"></span> <span class="contact-go">↗</span>`;
    a.querySelector(".contact-label").textContent = c.label;
    li.append(a);
    $("#contact-links").append(li);
  });

  $("#year").textContent = new Date().getFullYear();

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  /* ---------------- loader (game-style boot) ---------------- */
  const loader = $("#loader");
  const ASSETS = [
    "assets/circuits.pcb", "assets/topography.map", "sprites/sigil_chrome.png",
    "shaders/red_glow.frag", "shaders/glitch.frag", "levels/projects.lvl",
    "levels/about.lvl", "levels/skills.lvl", "audio/silence.ogg", "save/nina.sav",
  ];
  const TIPS = [
    "TIP: every bug is just an undocumented mechanic.",
    "TIP: move your cursor over the background. it notices you.",
    "TIP: press ESC to skip cutscenes.",
    "TIP: save often.",
    "TIP: the red wire is always the right one.",
  ];
  const PINS_PER_SIDE = 4;
  let pins = [];
  let phase = "loading"; // loading -> ready -> done
  let loaderTimers = [];
  const ltimer = (fn, ms) => loaderTimers.push(setTimeout(fn, ms));

  function buildPins() {
    const wrap = $("#chip-pins");
    ["top", "right", "bottom", "left"].forEach((side) => {
      for (let i = 0; i < PINS_PER_SIDE; i++) {
        const p = el("span", `pin pin-${side}`);
        p.style.setProperty("--k", (i + 1) / (PINS_PER_SIDE + 1));
        wrap.append(p);
        pins.push({ el: p, side, k: (i + 1) / (PINS_PER_SIDE + 1) });
      }
    });
    // light pins in a spiral order rather than side by side
    pins = pins
      .map((p, i) => ({ ...p, order: (i % PINS_PER_SIDE) * 4 + Math.floor(i / PINS_PER_SIDE) }))
      .sort((a, b) => a.order - b.order);
  }

  function buildTraces() {
    const svg = $("#loader-traces");
    const W = window.innerWidth, H = window.innerHeight;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = "";
    const r = $("#chip").getBoundingClientRect();
    const NSV = "http://www.w3.org/2000/svg";
    const traces = [];
    pins.forEach((p, idx) => {
      // pin anchor point on the chip edge
      let x, y, dx, dy;
      if (p.side === "top") { x = r.left + r.width * p.k; y = r.top; dx = 0; dy = -1; }
      if (p.side === "bottom") { x = r.left + r.width * p.k; y = r.bottom; dx = 0; dy = 1; }
      if (p.side === "left") { x = r.left; y = r.top + r.height * p.k; dx = -1; dy = 0; }
      if (p.side === "right") { x = r.right; y = r.top + r.height * p.k; dx = 1; dy = 0; }
      // out from the pin, a 45° bend, then straight to the screen edge
      const out = 24 + (idx % 3) * 18;
      const bend = 40 + (idx % 4) * 26;
      const spread = (p.k - 0.5) * 2; // -1..1
      const pts = [[x, y]];
      let cx = x + dx * out, cy = y + dy * out;
      pts.push([cx, cy]);
      if (dx === 0) { cx += Math.sign(spread || 1) * bend * Math.abs(spread) * 1.6; cy += dy * bend * Math.abs(spread) * 1.6; }
      else { cy += Math.sign(spread || 1) * bend * Math.abs(spread) * 1.6; cx += dx * bend * Math.abs(spread) * 1.6; }
      pts.push([cx, cy]);
      if (dx === 0) pts.push([cx, dy < 0 ? -10 : H + 10]);
      else pts.push([dx < 0 ? -10 : W + 10, cy]);
      // draw from the screen edge toward the chip
      const d = pts.reverse().map((q, i) => (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1)).join(" ");
      const path = document.createElementNS(NSV, "path");
      path.setAttribute("d", d);
      svg.append(path);
      const len = path.getTotalLength();
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      traces.push({ path, len, pin: p });
    });
    return traces;
  }

  function runLoader() {
    buildPins();
    const traces = buildTraces();
    let pct = 0, assetI = 0, tipI = Math.floor(Math.random() * TIPS.length);
    $("#loader-tip").textContent = TIPS[tipI];
    if (window.matchMedia("(pointer: coarse)").matches) loader.querySelector(".press-start").textContent = "[ tap to start ]";

    const tick = () => {
      if (phase !== "loading") return;
      pct = Math.min(100, pct + (Math.random() < 0.15 ? 0 : 1 + Math.random() * 5.5));
      $("#loader-pct").textContent = String(Math.floor(pct)).padStart(3, "0");
      const lit = Math.floor((pct / 100) * pins.length);
      pins.forEach((p, i) => {
        if (i < lit && !p.on) {
          p.on = true;
          p.el.classList.add("is-on");
          const t = traces.find((tr) => tr.pin === p);
          if (t) t.path.classList.add("is-on");
        }
      });
      if (Math.random() < 0.35) $("#loader-asset").textContent = "> loading " + ASSETS[assetI++ % ASSETS.length];
      if (pct >= 100) return ltimer(ready, 450);
      ltimer(tick, 55 + Math.random() * 70);
    };
    ltimer(tick, 500);
    ltimer(function rotateTip() {
      if (phase !== "loading") return;
      tipI = (tipI + 1) % TIPS.length;
      const tip = $("#loader-tip");
      tip.classList.add("is-swapping");
      setTimeout(() => { tip.textContent = TIPS[tipI]; tip.classList.remove("is-swapping"); }, 250);
      ltimer(rotateTip, 1800);
    }, 1800);
  }

  function ready() {
    if (phase !== "loading") return;
    phase = "ready";
    $("#loader-asset").textContent = "> all assets loaded. ready.";
    loader.classList.add("is-ready");
    const title = loader.querySelector(".loader-title");
    title.classList.add("glitching");
    setTimeout(() => title.classList.remove("glitching"), 700);
  }

  function startGame() {
    if (phase === "done") return;
    phase = "done";
    loaderTimers.forEach(clearTimeout);
    loader.classList.add("is-starting");
    document.body.classList.remove("is-booting");
    setTimeout(() => loader.remove(), 900);
  }

  $("#loader-skip").addEventListener("click", (e) => { e.stopPropagation(); startGame(); });
  loader.addEventListener("click", () => phase === "ready" && startGame());
  window.addEventListener("keydown", (e) => {
    if (phase === "done") return;
    if (e.key === "Escape" || phase === "ready") startGame();
  });

  const skipIntro = reduceMotion || new URLSearchParams(location.search).has("skip");
  if (skipIntro) {
    loader.remove();
    phase = "done";
    document.body.classList.remove("is-booting");
  } else {
    runLoader();
  }

  /* ---------------- scroll reveal + active nav ---------------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("is-visible"), io.unobserve(e.target))),
    { rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".reveal, .content-section").forEach((n) => io.observe(n));

  const navLinks = document.querySelectorAll(".site-nav-links a");
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.section === e.target.id));
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  SECTIONS.forEach((s) => spy.observe(document.getElementById(s)));

  window.addEventListener("scroll", () => {
    $("#navbar").classList.toggle("is-scrolled", window.scrollY > 20);
  }, { passive: true });

  /* ---------------- random glitch bursts ---------------- */
  if (!reduceMotion) {
    const glitchables = () => document.querySelectorAll(".hero-title, .section-heading");
    setInterval(() => {
      const list = [...glitchables()].filter((n) => {
        const r = n.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      });
      if (!list.length) return;
      const n = list[Math.floor(Math.random() * list.length)];
      n.classList.add("glitching");
      setTimeout(() => n.classList.remove("glitching"), 450 + Math.random() * 400);
    }, 2600);
  }
})();
