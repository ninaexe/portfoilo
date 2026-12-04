/* ============================================================
   Background: topographic contour lines (canvas, marching squares)
   + procedural circuit traces with travelling light pulses (SVG).
   ============================================================ */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- seeded random + perlin noise ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seed = Math.floor(Math.random() * 1e9);
  const rand = mulberry32(seed);

  const perm = new Uint8Array(512);
  (function () {
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  function grad(h, x, y) {
    switch (h & 7) {
      case 0: return x + y; case 1: return -x + y; case 2: return x - y; case 3: return -x - y;
      case 4: return x; case 5: return -x; case 6: return y; default: return -y;
    }
  }
  function noise(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const a = perm[X] + Y, b = perm[X + 1] + Y;
    return lerp(
      lerp(grad(perm[a], x, y), grad(perm[b], x - 1, y), u),
      lerp(grad(perm[a + 1], x, y - 1), grad(perm[b + 1], x - 1, y - 1), u),
      v
    );
  }
  function fbm(x, y) {
    let v = 0, amp = 0.6, f = 1;
    for (let i = 0; i < 3; i++) { v += amp * noise(x * f, y * f); f *= 2.1; amp *= 0.45; }
    return v;
  }

  /* ---------- topographic map ---------- */
  const dim = document.getElementById("topo-dim");
  const lit = document.getElementById("topo-lit");

  function drawTopo() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    [dim, lit].forEach((c) => {
      c.width = w * dpr; c.height = h * dpr;
      c.style.width = w + "px"; c.style.height = h + "px";
    });
    const ctx = dim.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const step = w < 700 ? 7 : 9;
    const cols = Math.ceil(w / step) + 2, rows = Math.ceil(h / step) + 2;
    const scale = 1 / 340;
    const field = new Float32Array(cols * rows);
    let min = Infinity, max = -Infinity;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const v = fbm(i * step * scale + 11.3, j * step * scale + 4.7);
        field[j * cols + i] = v;
        if (v < min) min = v; if (v > max) max = v;
      }
    }

    const levels = 22;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#ff1424");
    g.addColorStop(0.55, "#e0102a");
    g.addColorStop(1, "#ff3d86");
    ctx.strokeStyle = g;
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    for (let l = 1; l < levels; l++) {
      const iso = min + ((max - min) * l) / levels;
      const major = l % 4 === 0;
      ctx.beginPath();
      for (let j = 0; j < rows - 1; j++) {
        for (let i = 0; i < cols - 1; i++) {
          const a = field[j * cols + i], b = field[j * cols + i + 1];
          const c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
          let idx = 0;
          if (a > iso) idx |= 8; if (b > iso) idx |= 4; if (c > iso) idx |= 2; if (d > iso) idx |= 1;
          if (idx === 0 || idx === 15) continue;
          const x = i * step, y = j * step;
          const top = [x + step * ((iso - a) / (b - a)), y];
          const right = [x + step, y + step * ((iso - b) / (c - b))];
          const bottom = [x + step * ((iso - d) / (c - d)), y + step];
          const left = [x, y + step * ((iso - a) / (d - a))];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (idx) {
            case 1: case 14: seg(left, bottom); break;
            case 2: case 13: seg(bottom, right); break;
            case 3: case 12: seg(left, right); break;
            case 4: case 11: seg(top, right); break;
            case 5: seg(left, top); seg(bottom, right); break;
            case 6: case 9: seg(top, bottom); break;
            case 7: case 8: seg(left, top); break;
            case 10: seg(left, bottom); seg(top, right); break;
          }
        }
      }
      ctx.globalAlpha = major ? 0.95 : 0.42;
      ctx.lineWidth = major ? 1.6 : 0.8;
      ctx.shadowColor = "#ff1a2d";
      ctx.shadowBlur = major ? 8 : 0;
      ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;

    const lctx = lit.getContext("2d");
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.clearRect(0, 0, lit.width, lit.height);
    lctx.drawImage(dim, 0, 0);
  }

  /* ---------- circuit traces ---------- */
  const svg = document.getElementById("circuit");
  const NS = "http://www.w3.org/2000/svg";
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

  function drawCircuit() {
    const w = window.innerWidth, h = window.innerHeight;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = "";
    const traces = document.createElementNS(NS, "g");
    traces.setAttribute("class", "traces");
    const pulses = document.createElementNS(NS, "g");
    pulses.setAttribute("class", "pulses");
    svg.append(traces, pulses);

    const small = w < 700;
    // clusters hug the corners/edges, like the reference art
    const clusters = [
      [w * 0.95, h * 0.08], [w * 0.05, h * 0.92], [w * 0.92, h * 0.85], [w * 0.08, h * 0.12], [w * 0.98, h * 0.5],
    ];
    const bundleCount = small ? 9 : 18;
    const paths = [];

    for (let b = 0; b < bundleCount; b++) {
      const [cx, cy] = clusters[b % clusters.length];
      const sx = cx + (rand() - 0.5) * w * 0.25;
      const sy = cy + (rand() - 0.5) * h * 0.25;
      // aim roughly toward the screen center, snapped to 45°
      const ang = Math.atan2(h / 2 - sy, w / 2 - sx) + (rand() - 0.5) * 1.2;
      let dir = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;

      // a sequence of turns shared by every wire in the bundle
      const segs = [];
      const nSeg = 3 + Math.floor(rand() * 4);
      for (let s = 0; s < nSeg; s++) {
        segs.push({ dir, len: 30 + Math.floor(rand() * 7) * 20 });
        dir = (dir + (rand() < 0.5 ? 1 : 7)) % 8;
      }
      const wires = 1 + Math.floor(rand() * (small ? 4 : 7));
      const [pdx, pdy] = DIRS[(segs[0].dir + 2) % 8];
      const pn = Math.hypot(pdx, pdy);
      for (let k = 0; k < wires; k++) {
        let x = sx + (pdx / pn) * k * 9, y = sy + (pdy / pn) * k * 9;
        let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
        const start = [x, y];
        const cut = segs.length - Math.floor(rand() * 2);
        for (let s = 0; s < cut; s++) {
          const [dx, dy] = DIRS[segs[s].dir];
          const n = Math.hypot(dx, dy);
          const len = segs[s].len + (s === cut - 1 ? Math.floor(rand() * 4) * 15 : 0);
          x += (dx / n) * len; y += (dy / n) * len;
          d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", d);
        traces.append(p);
        paths.push(p);
        [[x, y], start].forEach(([px, py], i) => {
          if (i === 1 && rand() < 0.5) return;
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("cx", px.toFixed(1)); c.setAttribute("cy", py.toFixed(1));
          c.setAttribute("r", rand() < 0.3 ? 3.2 : 2.2);
          c.setAttribute("class", rand() < 0.35 ? "pad pad-hollow" : "pad");
          traces.append(c);
        });
      }
    }

    // a few glowing square chips
    for (let i = 0; i < (small ? 4 : 8); i++) {
      const p = paths[Math.floor(rand() * paths.length)];
      const pt = p.getPointAtLength(p.getTotalLength() * rand());
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("x", (pt.x - 5).toFixed(1)); r.setAttribute("y", (pt.y - 5).toFixed(1));
      r.setAttribute("width", 10); r.setAttribute("height", 10);
      r.setAttribute("class", "pcb-chip");
      r.style.animationDelay = (rand() * 4).toFixed(2) + "s";
      pulses.append(r);
    }

    if (reduceMotion) return;
    // travelling light pulses
    paths.forEach((p) => {
      if (rand() > 0.38) return;
      const len = p.getTotalLength();
      const q = p.cloneNode();
      q.setAttribute("class", "pulse");
      const dash = 18 + rand() * 30;
      q.style.strokeDasharray = `${dash} ${len + dash}`;
      pulses.append(q);
      q.animate(
        [{ strokeDashoffset: len + dash }, { strokeDashoffset: -dash }],
        { duration: 1800 + len * 9 + rand() * 2000, delay: rand() * 5000, iterations: Infinity, easing: "ease-in-out" }
      );
    });
  }

  /* ---------- cursor spotlight ---------- */
  const root = document.documentElement;
  window.addEventListener("pointermove", (e) => {
    root.style.setProperty("--mx", e.clientX + "px");
    root.style.setProperty("--my", e.clientY + "px");
  }, { passive: true });

  let timer, lastW = window.innerWidth;
  function render() { drawTopo(); drawCircuit(); }
  render();
  window.addEventListener("resize", () => {
    // ignore mobile URL-bar height jitter
    if (Math.abs(window.innerWidth - lastW) < 2 && window.innerWidth < 700) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(render, 200);
  });
})();
