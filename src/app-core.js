(function () {
  "use strict";

  const DATA = window.__STATES_51__ || [];
  const BY_NAME = Object.fromEntries(DATA.map(d => [d.s, d]));
  const BY_CODE = Object.fromEntries(DATA.map(d => [d.c, d]));
  const YEARS = ["2020–21", "2021–22", "2022–23", "2023–24", "2024–25", "2025–26"];
  const Q1_AVG = [
    { y: "2020–21", t4: 10639, t2: 4563, gap: 6076 },
    { y: "2021–22", t4: 10826, t2: 4630, gap: 6196 },
    { y: "2022–23", t4: 11096, t2: 4717, gap: 6379 },
    { y: "2023–24", t4: 11409, t2: 4837, gap: 6572 },
    { y: "2024–25", t4: 11723, t2: 4963, gap: 6760 },
    { y: "2025–26", t4: 12100, t2: 5140, gap: 6960 }
  ];

  const fmt$ = n => (n == null ? "—" : (n < 0 ? "−$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US"));
  const fmtPct = (n, d = 2) => (n == null ? "—" : n.toFixed(d) + "%");
  const fmtPP = (n, d = 2) => (n == null ? "—" : (n > 0 ? "+" : "") + n.toFixed(d) + " pp");
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Shared helpers exposed for app-atlas-qlab.js
  window.__A03__ = { DATA, BY_NAME, BY_CODE, YEARS, Q1_AVG, fmt$, fmtPct, fmtPP, clamp, reduceMotion };

  /* ================= Floating Hover HUD ================= */
  const hud = document.getElementById("hudTip");
  let hudVisible = false;
  function showHUD(html, e) {
    hud.innerHTML = html;
    hud.classList.add("show");
    hudVisible = true;
    moveHUD(e);
  }
  function moveHUD(e) {
    if (!hudVisible || !e) return;
    const pad = 16;
    const w = hud.offsetWidth || 250;
    const h = hud.offsetHeight || 130;
    let x = e.clientX + 18;
    let y = e.clientY - 12;
    if (x + w + pad > window.innerWidth) x = e.clientX - w - 18;
    if (y + h + pad > window.innerHeight) y = window.innerHeight - h - pad;
    if (y < pad) y = pad;
    hud.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }
  function hideHUD() {
    hud.classList.remove("show");
    hudVisible = false;
  }
  window.__A03__.showHUD = showHUD;
  window.__A03__.moveHUD = moveHUD;
  window.__A03__.hideHUD = hideHUD;

  /* ================= Theme Switch (Archival Paper ↔ Pressroom Ink) ================= */
  const themeBtn = document.getElementById("themeToggle");
  const themeLabel = document.getElementById("themeLabel");
  const themeIcon = document.getElementById("themeIcon");
  const railThemeIcon = document.getElementById("railThemeIcon");
  const railThemeLabel = document.getElementById("railThemeLabel");
  function applyTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    themeLabel.textContent = mode === "dark" ? "Light Mode" : "Dark Mode";
    themeIcon.textContent = mode === "dark" ? "☀" : "☾";
    if (railThemeIcon) railThemeIcon.textContent = mode === "dark" ? "☀" : "☾";
    if (railThemeLabel) railThemeLabel.textContent = mode === "dark" ? "Light Mode" : "Dark Mode";
    try { localStorage.setItem("a03-theme", mode); } catch (_) {}
    if (window.__A03__.onThemeChange) window.__A03__.onThemeChange(mode);
  }
  const savedTheme = (() => { try { return localStorage.getItem("a03-theme"); } catch (_) { return null; } })();
  applyTheme(savedTheme || "light");
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
  });
  document.getElementById("railTheme").addEventListener("click", () => themeBtn.click());

  /* ================= Editorial Telemetry Cursor + Tactile Specular + Magnetic ================= */
  const ring = document.getElementById("cursorRing");
  const tag = document.getElementById("cursorTag");
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (hasFinePointer && !reduceMotion) {
    let mx = -100, my = -100, rx = -100, ry = -100;
    let active = false;
    window.addEventListener("pointermove", e => {
      mx = e.clientX;
      my = e.clientY;
      if (!active) {
        rx = mx; ry = my; active = true;
        ring.classList.add("active");
      }
      // Check hover target for contextual cursor mode
      const el = e.target.closest("[data-cursor], a, button, .svg-dot, .svg-bar, .st-tile");
      if (el) {
        const label = el.getAttribute("data-cursor");
        if (label) {
          tag.textContent = label;
          tag.classList.add("show");
        } else {
          tag.classList.remove("show");
        }
        if (el.matches(".svg-dot, .svg-bar, canvas")) {
          ring.classList.add("hover-data");
          ring.classList.remove("hover-link");
        } else {
          ring.classList.add("hover-link");
          ring.classList.remove("hover-data");
        }
      } else {
        ring.classList.remove("hover-link", "hover-data");
        tag.classList.remove("show");
      }
    }, { passive: true });
    window.addEventListener("pointerdown", () => ring.classList.add("pressed"));
    window.addEventListener("pointerup", () => ring.classList.remove("pressed"));
    document.addEventListener("mouseleave", () => {
      ring.classList.remove("active");
      tag.classList.remove("show");
      active = false;
    });
    (function loopCursor() {
      rx += (mx - rx) * 0.22;
      ry += (my - ry) * 0.22;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      tag.style.transform = `translate3d(${(rx + 22).toFixed(1)}px, ${(ry + 18).toFixed(1)}px, 0)`;
      requestAnimationFrame(loopCursor);
    })();
  }

  // Tactile specular spotlight on all .tactile surfaces + magnetic pull on .magnetic buttons
  document.addEventListener("pointermove", e => {
    const card = e.target.closest(".tactile");
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    }
  }, { passive: true });

  if (hasFinePointer && !reduceMotion) {
    document.querySelectorAll(".magnetic").forEach(btn => {
      btn.addEventListener("pointermove", e => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });

    // Gentle 3D micro-tilt on editorial cards
    document.querySelectorAll(".tilt-card").forEach(card => {
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(700px) rotateX(${(-py * 4.5).toFixed(2)}deg) rotateY(${(px * 4.5).toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });

    // Crisp letterpress ink-ripple on interactive clicks
    document.addEventListener("pointerdown", e => {
      if (!e.target.closest("button, .st-tile, .kpi-card, .erd-node, .q-tab")) return;
      const wave = document.createElement("span");
      wave.className = "ink-ripple";
      wave.style.left = e.clientX + "px";
      wave.style.top = e.clientY + "px";
      document.body.appendChild(wave);
      setTimeout(() => wave.remove(), 580);
    }, { passive: true });
  }

  /* ================= Reading Wire + Scrollspy + Reveal + Count-Up ================= */
  const wire = document.getElementById("readWire");
  const sideRail = document.getElementById("sideRail");
  const masthead = document.querySelector(".masthead");
  function syncSideRail() {
    if (!sideRail || !masthead) return;
    sideRail.classList.toggle("show", window.scrollY > masthead.offsetHeight + 28);
  }
  window.addEventListener("scroll", () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const pct = h > 0 ? clamp(window.scrollY / h * 100, 0, 100) : 0;
    wire.style.width = pct.toFixed(2) + "%";
    syncSideRail();
  }, { passive: true });
  window.addEventListener("resize", syncSideRail);
  syncSideRail();

  const navLinks = [...document.querySelectorAll(".nav a, .rail-nav a")];
  const navMap = {};
  navLinks.forEach(a => {
    const id = a.getAttribute("href").slice(1);
    (navMap[id] ||= []).push(a);
  });
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          navLinks.forEach(a => a.classList.remove("active"));
          (navMap[en.target.id] || []).forEach(a => a.classList.add("active"));
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    ["overview", "story", "atlas", "findings", "explorer", "spotlight", "calculator", "method", "files"].forEach(id => {
      const el = document.getElementById(id);
      if (el) spy.observe(el);
    });

    const revIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          revIO.unobserve(en.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "140px 0px" });
    document.querySelectorAll(".reveal").forEach(el => revIO.observe(el));
    const revealVisible = () => {
      const lim = window.innerHeight + 160;
      document.querySelectorAll(".reveal:not(.in)").forEach(el => {
        if (el.getBoundingClientRect().top < lim) { el.classList.add("in"); revIO.unobserve(el); }
      });
    };
    window.addEventListener("hashchange", () => setTimeout(revealVisible, 60));
    window.addEventListener("scroll", revealVisible, { passive: true });
    setTimeout(revealVisible, 80);

    const cntIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target;
        const to = parseFloat(el.dataset.to);
        const dec = parseInt(el.dataset.dec || "0", 10);
        const pre = el.dataset.pre || "";
        const render = v => pre + v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
        if (reduceMotion) { el.textContent = render(to); }
        else {
          const t0 = performance.now(), dur = 1150;
          (function step(now) {
            const p = clamp((now - t0) / dur, 0, 1);
            const ease = 1 - Math.pow(1 - p, 3);
            el.textContent = render(to * ease);
            if (p < 1) requestAnimationFrame(step);
          })(t0);
        }
        cntIO.unobserve(el);
      });
    }, { threshold: 0.35 });
    document.querySelectorAll(".count").forEach(el => cntIO.observe(el));
  } else {
    document.querySelectorAll(".reveal").forEach(el => el.classList.add("in"));
  }

  /* ================= Hero Live 51-State Physics Canvas ================= */
  const canvas = document.getElementById("heroCanvas");
  const ctx = canvas.getContext("2d");
  let heroMode = "burden";
  let hoverNode = null;
  const pointer = { x: -999, y: -999, inside: false };

  // Precompute normalized positions for 3 real data views
  function computeTargets(mode, W, H) {
    const padL = 44, padR = 26, padT = 26, padB = 34;
    const pw = W - padL - padR, ph = H - padT - padB;
    return DATA.map(d => {
      let nx = 0.5, ny = 0.5, col = "navy", rad = 6;
      if (mode === "burden") {
        // X: Median wage (40k..95k), Y: 4-yr tuition (6k..18.5k)
        nx = (d.wmed - 38000) / (95000 - 38000);
        ny = 1 - (d.t4 - 5500) / (19000 - 5500);
        col = d.bm >= 28 ? "vermilion" : d.bm <= 16 ? "viridian" : "navy";
        rad = d.bm >= 31 || d.bm <= 13.5 ? 7.5 : 5.4;
      } else if (mode === "race") {
        // X: Wage growth (15..35%), Y: Tuition growth (-6..44%)
        nx = (d.wg - 14) / (35 - 14);
        ny = 1 - (d.tg - (-6)) / (44 - (-6));
        col = d.gap > 0 ? "vermilion" : "viridian";
        rad = d.gap > 0 ? 8 : 5.2;
      } else {
        // X: 2-yr tuition (1k..9.5k), Y: 4-yr tuition (6k..18.5k)
        const t2v = d.t2 != null ? d.t2 : 5117;
        nx = (t2v - 1000) / (9500 - 1000);
        ny = 1 - (d.t4 - 5500) / (19000 - 5500);
        col = d.sav == null ? "faint" : d.sav >= 9500 ? "viridian" : d.sav <= 4000 ? "ochre" : "navy";
        rad = d.sav >= 11000 ? 7.8 : 5.4;
      }
      return {
        tx: padL + clamp(nx, 0.02, 0.98) * pw,
        ty: padT + clamp(ny, 0.04, 0.96) * ph,
        col,
        rad
      };
    });
  }

  let W = 540, H = 318, DPR = Math.min(window.devicePixelRatio || 1, 2);
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(300, Math.round(rect.width));
    H = 318;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    updateTargets();
  }
  const nodes = DATA.map((d, i) => ({ d, x: 260 + Math.cos(i) * 80, y: 160 + Math.sin(i) * 60, vx: 0, vy: 0, tx: 260, ty: 160, r: 5.5, col: "navy" }));
  function updateTargets() {
    const t = computeTargets(heroMode, W, H);
    nodes.forEach((n, i) => { n.tx = t[i].tx; n.ty = t[i].ty; n.col = t[i].col; n.r = t[i].rad; });
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function drawHeroCanvas() {
    const cPaper = cssVar("--paper");
    const cRule = cssVar("--rule");
    const cInk = cssVar("--ink");
    const cMuted = cssVar("--muted");
    const palette = {
      vermilion: cssVar("--vermilion"),
      viridian: cssVar("--viridian"),
      ochre: cssVar("--ochre"),
      navy: cssVar("--navy"),
      faint: cssVar("--faint")
    };

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = cPaper;
    ctx.fillRect(0, 0, W, H);

    // Subtle coordinate grid + axis labels
    const padL = 44, padR = 26, padT = 26, padB = 34;
    ctx.strokeStyle = cRule;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    for (let i = 0; i <= 4; i++) {
      const y = padT + (H - padT - padB) * (i / 4);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Parity line for Growth Race
    if (heroMode === "race") {
      ctx.save();
      ctx.strokeStyle = palette.vermilion;
      ctx.globalAlpha = 0.45;
      ctx.setLineDash([5, 4]);
      const p1x = padL + ((15 - 14) / 21) * (W - padL - padR);
      const p1y = padT + (1 - (15 + 6) / 50) * (H - padT - padB);
      const p2x = padL + ((34 - 14) / 21) * (W - padL - padR);
      const p2y = padT + (1 - (34 + 6) / 50) * (H - padT - padB);
      ctx.beginPath(); ctx.moveTo(p1x, p1y); ctx.lineTo(p2x, p2y); ctx.stroke();
      ctx.fillStyle = palette.vermilion;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText("TUITION = WAGES", p2x - 94, p2y - 6);
      ctx.restore();
    }

    // Axis titles
    ctx.fillStyle = cMuted;
    ctx.font = '600 10px "JetBrains Mono", monospace';
    const axMap = {
      burden: ["← LOWER MEDIAN PAY · HIGHER MEDIAN PAY →", "4-YR TUITION ↑"],
      race: ["← WAGE GROWTH 2020–25 (%) →", "TUITION GROWTH ↑"],
      saving: ["← 2-YEAR TUITION ($) →", "4-YR TUITION ↑"]
    };
    ctx.fillText(axMap[heroMode][0], padL, H - 10);
    ctx.fillText(axMap[heroMode][1], padL, 15);

    // Update physics + find closest hovered node
    let best = null, bestDist = 26;
    nodes.forEach(n => {
      // Spring toward target
      let fx = (n.tx - n.x) * 0.12;
      let fy = (n.ty - n.y) * 0.12;
      if (pointer.inside) {
        const dx = n.x - pointer.x, dy = n.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bestDist) { bestDist = dist; best = n; }
        // Gentle magnetic breathing near mouse (subtle push so dots never overlap cursor)
        if (dist > 14 && dist < 82) {
          const push = (1 - dist / 82) * 1.1;
          fx += (dx / dist) * push;
          fy += (dy / dist) * push;
        }
      }
      n.vx = (n.vx + fx) * 0.72;
      n.vy = (n.vy + fy) * 0.72;
      n.x += n.vx;
      n.y += n.vy;
    });
    hoverNode = best;

    // Draw delicate filaments from cursor to nearby 6 states
    if (pointer.inside) {
      const near = nodes
        .map(n => ({ n, dist: Math.hypot(n.x - pointer.x, n.y - pointer.y) }))
        .filter(o => o.dist < 118)
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6);
      near.forEach(o => {
        ctx.save();
        ctx.strokeStyle = palette[o.n.col] || cInk;
        ctx.globalAlpha = (1 - o.dist / 118) * 0.38;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pointer.x, pointer.y);
        ctx.lineTo(o.n.x, o.n.y);
        ctx.stroke();
        ctx.restore();
      });
    }

    // Optical crosshair inside canvas when hovering
    if (pointer.inside) {
      ctx.save();
      ctx.strokeStyle = palette.vermilion;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padL, pointer.y); ctx.lineTo(W - padR, pointer.y);
      ctx.moveTo(pointer.x, padT); ctx.lineTo(pointer.x, H - padB);
      ctx.stroke();
      ctx.restore();
    }

    // Draw state dots + clean non-overlapping key callout labels
    const LABEL_OFF = {
      PA: [-24, -9], VT: [9, -7], MA: [10, 3], FL: [10, 4], DC: [-24, 4],
      MO: [10, 4], WY: [10, 4], CT: [-24, 4], NJ: [10, -4], MN: [-24, 12], GA: [10, 4],
      MI: [-24, 4], CA: [10, 4], SD: [10, 4]
    };
    const KEY_LABELS = heroMode === "burden" ? ["PA", "DC", "VT", "MA", "FL"]
      : heroMode === "race" ? ["MO", "WY", "CT", "NJ", "MN", "GA"]
      : ["CT", "MI", "CA", "VT", "SD"];

    const activeName = window.__A03__.activeState || "Massachusetts";
    nodes.forEach(n => {
      const isHov = n === hoverNode;
      const isAct = n.d.s === activeName;
      const fill = palette[n.col] || palette.navy;
      ctx.save();
      if (isAct) {
        const pulse = 9 + Math.sin(performance.now() * 0.005) * 4;
        ctx.beginPath();
        ctx.arc(n.x, n.y, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = palette.ochre;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.72;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(n.x, n.y, isHov ? n.r + 3.5 : isAct ? n.r + 2 : n.r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.globalAlpha = isHov || isAct ? 1 : 0.84;
      ctx.fill();
      if (isHov || isAct) {
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = isAct ? palette.ochre : cInk;
        ctx.stroke();
      }
      ctx.restore();

      if (isHov || isAct || KEY_LABELS.includes(n.d.c)) {
        const off = isHov ? [n.r + 6, 4] : (LABEL_OFF[n.d.c] || [n.r + 6, 3.5]);
        ctx.save();
        ctx.font = (isHov || isAct ? '700 11px ' : '600 9.5px ') + '"JetBrains Mono", monospace';
        ctx.lineWidth = 3;
        ctx.strokeStyle = cPaper;
        ctx.strokeText(n.d.c, n.x + off[0], n.y + off[1]);
        ctx.fillStyle = isHov ? cInk : isAct ? palette.ochre : cMuted;
        ctx.fillText(n.d.c, n.x + off[0], n.y + off[1]);
        ctx.restore();
      }
    });

    if (!reduceMotion) requestAnimationFrame(drawHeroCanvas);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  requestAnimationFrame(drawHeroCanvas);

  canvas.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.inside = true;
    if (reduceMotion) drawHeroCanvas();
    if (hoverNode) {
      const d = hoverNode.d;
      showHUD(`
        <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">${d.c}</span></div>
        <div class="ht-row"><span>4-Yr Tuition (2025–26)</span><b>${fmt$(d.t4)}</b></div>
        <div class="ht-row"><span>Local Median Pay</span><b>${fmt$(d.wmed)}</b></div>
        <div class="ht-row"><span>Median-Pay Burden (Q5)</span><b>${fmtPct(d.bm)}</b></div>
        <div class="ht-row"><span>Growth Gap (Q2)</span><b>${fmtPP(d.gap)}</b></div>
        <div class="ht-foot">Click dot to open ${d.s} in the Atlas</div>
      `, e);
    } else {
      hideHUD();
    }
  });
  canvas.addEventListener("pointerleave", () => { pointer.inside = false; hoverNode = null; hideHUD(); });
  canvas.addEventListener("click", () => {
    if (hoverNode && window.__A03__.focusStateInAtlas) {
      window.__A03__.focusStateInAtlas(hoverNode.d.s, true);
    }
  });

  document.querySelectorAll(".stage-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".stage-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      heroMode = btn.dataset.mode;
      updateTargets();
      if (reduceMotion) drawHeroCanvas();
    });
  });

  // KPI cards jump straight to corresponding Q tab
  document.querySelectorAll(".kpi-card[data-jump-q]").forEach(card => {
    card.addEventListener("click", () => {
      const idx = parseInt(card.dataset.jumpQ, 10);
      if (window.__A03__.selectQ) window.__A03__.selectQ(idx);
      document.getElementById("explorer").scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ================= Live State Ticker ================= */
  const TICK_ITEMS = [
    { s: "Pennsylvania", txt: '<b>PA</b> Q5 Peak Burden <span class="up">34.19%</span> ($16,991 / $49,690)' },
    { s: "Washington, DC", txt: '<b>DC</b> Q5 Lowest Burden <span class="ok">9.43%</span> ($8,636 / $91,540)' },
    { s: "Missouri", txt: '<b>MO</b> Q2 Largest Gap <span class="up">+16.90 pp</span> (Tuition +40.9% vs Pay +24.0%)' },
    { s: "Connecticut", txt: '<b>CT</b> Q6 Top 2-Yr Saving <span class="ok">$12,135/yr</span> ($17,353 vs $5,218)' },
    { s: "Vermont", txt: '<b>VT</b> Q7 Largest Shortfall <span class="up">−$3,160</span> (545.2 hrs needed)' },
    { s: "Louisiana", txt: '<b>LA</b> Q3 Peak 2-Yr Volatility <span class="gold">6.28 pp</span>' },
    { s: "New Mexico", txt: '<b>NM</b> Q3 Peak 4-Yr Volatility <span class="gold">4.87 pp</span>' },
    { s: "Florida", txt: '<b>FL</b> Lowest State Burden <span class="ok">13.28%</span> · Lowest 4-Yr Tuition $6,359' },
    { s: "Massachusetts", txt: '<b>MA</b> BU Home State · Burden <span class="gold">24.98%</span> · 2-Yr Saving $8,262' },
    { s: "Michigan", txt: '<b>MI</b> #2 Burden <span class="up">33.85%</span> · #2 Saving <span class="ok">$12,026</span>' }
  ];
  const tickerTrack = document.getElementById("tickerTrack");
  const tickMarkup = TICK_ITEMS.map(it => `<button class="tick-item" type="button" data-state="${it.s}">${it.txt}</button>`).join("");
  tickerTrack.innerHTML = tickMarkup + tickMarkup; // seamless loop
  tickerTrack.addEventListener("click", e => {
    const btn = e.target.closest(".tick-item");
    if (btn && window.__A03__.focusStateInAtlas) {
      window.__A03__.focusStateInAtlas(btn.dataset.state, true);
    }
  });

  /* ================= Findings Micro-Labs ================= */
  // 1) Interactive Year Scrubber + Time-Lapse Play (Q1)
  const scrubber = document.getElementById("yearScrubber");
  const playYearsBtn = document.getElementById("playYearsBtn");
  let yrPlayTimer = null;
  function renderScrubber() {
    const row = Q1_AVG[parseInt(scrubber.value, 10)];
    document.getElementById("scrubYearLbl").textContent = row.y;
    document.getElementById("scrubGapVal").textContent = fmt$(row.gap);
    document.getElementById("scrubVal4").textContent = fmt$(row.t4);
    document.getElementById("scrubVal2").textContent = fmt$(row.t2);
    document.getElementById("scrubBar4").style.width = (row.t4 / 12500 * 100).toFixed(1) + "%";
    document.getElementById("scrubBar2").style.width = (row.t2 / 12500 * 100).toFixed(1) + "%";
  }
  scrubber.addEventListener("input", () => {
    if (yrPlayTimer) { clearInterval(yrPlayTimer); yrPlayTimer = null; playYearsBtn.textContent = "▶ Play"; }
    renderScrubber();
  });
  playYearsBtn.addEventListener("click", () => {
    if (yrPlayTimer) {
      clearInterval(yrPlayTimer); yrPlayTimer = null;
      playYearsBtn.textContent = "▶ Play";
      return;
    }
    scrubber.value = 0;
    renderScrubber();
    playYearsBtn.textContent = "❚❚ Pause";
    yrPlayTimer = setInterval(() => {
      const next = parseInt(scrubber.value, 10) + 1;
      if (next > 5) {
        clearInterval(yrPlayTimer); yrPlayTimer = null;
        playYearsBtn.textContent = "▶ Play";
        return;
      }
      scrubber.value = next;
      renderScrubber();
    }, 650);
  });
  renderScrubber();

  // 2) Five Exceptions Pills (Q2)
  const excStates = DATA.filter(d => d.gap > 0).sort((a, b) => b.gap - a.gap);
  const excPills = document.getElementById("excPills");
  const excDetail = document.getElementById("excDetail");
  excPills.innerHTML = excStates.map(d => `<button class="exc-pill" type="button" data-state="${d.s}">${d.c} ${fmtPP(d.gap)}</button>`).join("");
  excPills.addEventListener("pointerover", e => {
    const b = e.target.closest(".exc-pill");
    if (!b) return;
    const d = BY_NAME[b.dataset.state];
    excDetail.innerHTML = `${d.s}: Tuition <b>+${d.tg.toFixed(2)}%</b> vs Wages <b>+${d.wg.toFixed(2)}%</b> → <b style="color:var(--vermilion)">${fmtPP(d.gap)} gap</b>`;
  });
  excPills.addEventListener("click", e => {
    const b = e.target.closest(".exc-pill");
    if (b && window.__A03__.focusStateInAtlas) window.__A03__.focusStateInAtlas(b.dataset.state, true);
  });

  // 3) 450-Hr Coverage Tier Toggle (Q7)
  document.getElementById("findingWorkSeg").addEventListener("click", e => {
    const b = e.target.closest(".seg-btn");
    if (!b) return;
    document.querySelectorAll("#findingWorkSeg .seg-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    const is2 = b.dataset.tier === "2yr";
    const bar = document.getElementById("findingWorkBar");
    const pct = document.getElementById("findingWorkPct");
    const note = document.getElementById("findingWorkNote");
    if (is2) {
      pct.textContent = "100%";
      pct.style.color = "var(--viridian)";
      bar.style.width = "100%";
      bar.style.background = "var(--viridian)";
      note.innerHTML = "All <b>49 of 49</b> states with two-year data are fully covered (max needed: South Dakota at 276.5 hrs).";
    } else {
      pct.textContent = "76.5%";
      pct.style.color = "var(--ochre)";
      bar.style.width = "76.5%";
      bar.style.background = "var(--ochre)";
      note.innerHTML = "<b>12 places fall short</b> — Vermont worst at <b>−$3,160</b> (545.2 hrs), followed by PA (−$2,771), MI (−$2,634), NH (−$2,516).";
    }
  });

  /* ================= Spotlight Case-File Carousel ================= */
  const SPOTS = [
    {
      s: "Pennsylvania", num: "34.19%", cap: "Q5 · Peak Median-Pay Burden",
      title: "Pennsylvania — The heaviest tuition burden in America",
      desc: "One year of published public four-year tuition ($16,991) consumes 34.19% of local median annual pay ($49,690) — over 3.6× higher than DC’s share. Even though wages outgrew tuition here, the starting cost level remains steep.",
      facts: ["4-Yr: $16,991", "Median Pay: $49,690", "2-Yr Saving: $10,692", "450-Hr Gap: −$2,771"],
      color: "vermilion"
    },
    {
      s: "Washington, DC", num: "9.43%", cap: "Q5 · Lowest Median-Pay Burden",
      title: "Washington, DC — Where high local pay wins outright",
      desc: "DC pairs the nation’s highest median wage ($91,540) with moderate public four-year tuition ($8,636) for the lightest burden in the country at 9.43%. Among the 50 states, Florida is lowest at 13.28%.",
      facts: ["4-Yr: $8,636", "Median Pay: $91,540", "Mean Hourly: $53.37", "450-Hr Hours Needed: 161.8"],
      color: "viridian"
    },
    {
      s: "Missouri", num: "+16.90 pp", cap: "Q2 · Largest Tuition vs Wage Gap",
      title: "Missouri — The clearest exception to the national headline",
      desc: "Across 46 of 51 places, local wages outpaced tuition. Missouri shattered the trend: four-year tuition surged +40.87% while annual mean wages rose +23.97% — a +16.90 percentage point gap, more than double #2 Wyoming (+8.09 pp).",
      facts: ["Tuition Growth: +40.87%", "Wage Growth: +23.97%", "4-Yr (2025–26): $13,146", "Rank: #1 of 5 Exceptions"],
      color: "vermilion"
    },
    {
      s: "Connecticut", num: "$12,135", cap: "Q6 · Largest In-State 2-Yr Saving",
      title: "Connecticut — Where the two-year starting path pays off most",
      desc: "Choosing a public two-year college ($5,218) instead of a four-year campus ($17,353) within Connecticut saves $12,135 in year one — nearly double the national median saving of $6,828, while tuition also beat local wage growth (+3.73 pp).",
      facts: ["4-Yr: $17,353", "2-Yr: $5,218", "Gap vs Median: +$5,307", "Q2 Growth Gap: +3.73 pp"],
      color: "viridian"
    },
    {
      s: "Vermont", num: "−$3,160", cap: "Q7 · Deepest 450-Hr Work Shortfall",
      title: "Vermont — Where a 450-hour campus job still isn’t enough",
      desc: "At $18,100, Vermont has the highest public four-year tuition in the U.S. Even working 15 hours/week for 30 weeks at the state’s $33.20 average hourly pay ($14,940 gross), a student remains $3,160 short — needing 545.2 hours.",
      facts: ["4-Yr: $18,100 (#1 US)", "450-Hr Budget: $14,940", "Hours Needed: 545.2", "2-Yr Tuition: $8,900 (Covered)"],
      color: "ochre"
    }
  ];

  const spotPills = document.getElementById("spotPills");
  const spotCard = document.getElementById("spotCard");
  let curSpot = 0, spotTimer = null;

  spotPills.innerHTML = SPOTS.map((sp, i) => `<button class="pill-btn${i === 0 ? " active" : ""}" data-spot="${i}" type="button">${sp.s}</button>`).join("");
  function renderSpot(idx) {
    curSpot = (idx + SPOTS.length) % SPOTS.length;
    spotPills.querySelectorAll(".pill-btn").forEach((b, j) => b.classList.toggle("active", j === curSpot));
    const sp = SPOTS[curSpot];
    const d = BY_NAME[sp.s];
    // Mini 6-year sparkline SVG for this state
    const maxV = Math.max(...d.t4h) * 1.05;
    const minV = Math.min(...d.t4h) * 0.9;
    const pts = d.t4h.map((v, k) => `${(12 + k * 42).toFixed(1)},${(56 - ((v - minV) / (maxV - minV || 1)) * 42).toFixed(1)}`).join(" ");
    spotCard.innerHTML = `
      <div class="spot-vis">
        <div class="spot-big" style="color:var(--${sp.color})">${sp.num}</div>
        <div class="spot-cap">${sp.cap}</div>
        <svg viewBox="0 0 236 68" style="width:100%;margin-top:14px" aria-label="${sp.s} 6-year 4-year tuition trend">
          <polyline fill="none" stroke="var(--${sp.color})" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
          ${d.t4h.map((v, k) => `<circle cx="${(12 + k * 42).toFixed(1)}" cy="${(56 - ((v - minV) / (maxV - minV || 1)) * 42).toFixed(1)}" r="${k === 5 ? 4.5 : 2.5}" fill="var(--${sp.color})" />`).join("")}
          <text x="12" y="66" class="svg-axis">2020 (${fmt$(d.t4h[0])})</text>
          <text x="224" y="66" class="svg-axis" text-anchor="end">2025 (${fmt$(d.t4h[5])})</text>
        </svg>
      </div>
      <div class="spot-txt">
        <h3>${sp.title}</h3>
        <p>${sp.desc}</p>
        <div class="spot-facts">${sp.facts.map(f => `<span class="spot-fact">${f}</span>`).join("")}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn-primary" type="button" id="spotOpenAtlas">Inspect ${sp.s} in Atlas →</button>
          <button class="btn-ghost" type="button" id="spotLoadSim">Load in Simulator</button>
        </div>
      </div>
      <div class="spot-prog" id="spotProg"></div>
    `;
    document.getElementById("spotOpenAtlas").addEventListener("click", () => window.__A03__.focusStateInAtlas(sp.s, true));
    document.getElementById("spotLoadSim").addEventListener("click", () => {
      loadSimState(sp.s, "4yr");
      document.getElementById("calculator").scrollIntoView({ behavior: "smooth" });
    });
    if (!reduceMotion) {
      const prog = document.getElementById("spotProg");
      prog.style.transition = "none"; prog.style.width = "0%";
      requestAnimationFrame(() => { prog.style.transition = "width 7s linear"; prog.style.width = "100%"; });
    }
  }
  function startSpot() {
    clearInterval(spotTimer);
    if (!reduceMotion) spotTimer = setInterval(() => renderSpot(curSpot + 1), 7000);
  }
  spotPills.addEventListener("click", e => {
    const b = e.target.closest(".pill-btn");
    if (b) { renderSpot(parseInt(b.dataset.spot, 10)); startSpot(); }
  });
  document.getElementById("spotPrev").addEventListener("click", () => { renderSpot(curSpot - 1); startSpot(); });
  document.getElementById("spotNext").addEventListener("click", () => { renderSpot(curSpot + 1); startSpot(); });
  const spotSec = document.getElementById("spotlight");
  spotSec.addEventListener("pointerenter", () => clearInterval(spotTimer));
  spotSec.addEventListener("pointerleave", startSpot);
  renderSpot(0);
  startSpot();

  /* ================= Interactive Simulator (Q5 51-State Rank + Q7 Work Planner) ================= */
  const simSelect = document.getElementById("simStateSelect");
  simSelect.innerHTML = DATA.map(d => `<option value="${d.s}">${d.s} (${d.c})</option>`).join("");
  simSelect.value = "Massachusetts";
  let simTier = "4yr";

  const rTuition = document.getElementById("rTuition");
  const rPay = document.getElementById("rPay");
  const rAid = document.getElementById("rAid");
  const rHrs = document.getElementById("rHrs");
  const rWks = document.getElementById("rWks");
  const rTax = document.getElementById("rTax");
  const nWage = document.getElementById("nWage");
  const nGoal = document.getElementById("nGoal");
  const sortedBurden = [...DATA].sort((a, b) => a.bm - b.bm);

  function loadSimState(stateName, tier, fromGlobal) {
    const d = BY_NAME[stateName];
    if (!d) return;
    simSelect.value = d.s;
    simTier = tier || simTier;
    document.querySelectorAll("#simTierSeg .seg-btn").forEach(b => b.classList.toggle("active", b.dataset.tier === simTier));
    document.querySelectorAll(".preset-bar .pill-btn").forEach(b => b.classList.toggle("active", b.dataset.preset === d.s));
    const tVal = (simTier === "2yr" && d.t2 != null) ? d.t2 : d.t4;
    rTuition.value = tVal;
    rPay.value = d.wmed;
    nWage.value = d.hr.toFixed(2);
    nGoal.value = tVal;
    updateSimulator();
    if (window.__A03__.renderPathway) window.__A03__.renderPathway(d.s);
    if (!fromGlobal && window.__A03__.setActiveState) window.__A03__.setActiveState(d.s, { source: "sim" });
  }
  window.__A03__.loadSimState = loadSimState;

  function updateSimulator() {
    const t = +rTuition.value;
    const p = +rPay.value;
    const aid = rAid ? +rAid.value : 0;
    const netT = Math.max(0, t - aid);
    document.getElementById("oTuition").textContent = fmt$(t);
    document.getElementById("oPay").textContent = fmt$(p);
    if (document.getElementById("oAid")) document.getElementById("oAid").textContent = aid > 0 ? "−" + fmt$(aid) : "$0";
    const burden = (netT / p) * 100;
    const burden2 = Math.round(burden * 100) / 100;
    document.getElementById("burdenNum").textContent = burden.toFixed(2) + "%";

    // Rank against all 51 places (1 = heaviest burden, 51 = lightest)
    const heavier = DATA.filter(d => d.bm > burden2).length;
    const rank = Math.min(heavier + 1, 51);
    const rankEl = document.getElementById("burdenRank");
    rankEl.textContent = `Heaviest Rank #${rank} of 51`;
    rankEl.style.color = burden >= 28 ? "var(--vermilion)" : burden <= 16 ? "var(--viridian)" : "var(--ink)";

    // Draw live 51-state rank dot strip
    const minB = 0, maxB = 38;
    const xOf = v => clamp(((v - minB) / (maxB - minB)) * 100, 1, 99);
    const ux = xOf(burden);
    document.getElementById("burdenStrip").innerHTML = `
      <svg viewBox="0 0 360 34">
        <line x1="6" y1="16" x2="354" y2="16" stroke="var(--rule-strong)" stroke-width="1.5" />
        ${sortedBurden.map(d => `<circle cx="${(6 + xOf(d.bm) * 3.48).toFixed(1)}" cy="16" r="3" fill="${d.bm >= 31 ? "var(--vermilion)" : d.bm <= 14 ? "var(--viridian)" : "var(--faint)"}" opacity="0.65"><title>${d.s}: ${d.bm}%</title></circle>`).join("")}
        <line x1="${(6 + ux * 3.48).toFixed(1)}" y1="4" x2="${(6 + ux * 3.48).toFixed(1)}" y2="28" stroke="var(--ink)" stroke-width="2.5" />
        <circle cx="${(6 + ux * 3.48).toFixed(1)}" cy="16" r="6" fill="var(--vermilion)" stroke="var(--surface)" stroke-width="2" />
        <text x="${(6 + xOf(9.43) * 3.48).toFixed(1)}" y="33" class="svg-axis" text-anchor="middle">DC 9.4%</text>
        <text x="${(6 + xOf(34.19) * 3.48).toFixed(1)}" y="33" class="svg-axis" text-anchor="middle">PA 34.2%</text>
      </svg>
    `;
    const nearest = [...DATA].sort((a, b) => Math.abs(a.bm - burden) - Math.abs(b.bm - burden))[0];
    document.getElementById("burdenText").innerHTML =
      (aid > 0 ? `Net tuition after ${fmt$(aid)} grant aid: <b>${fmt$(netT)}</b>. ` : "") +
      `Closest 2025–26 sticker match: <b>${nearest.s}</b> (${nearest.bm.toFixed(2)}%). ` +
      (burden > 34.19 ? "Exceeds Pennsylvania — heavier than every place in the study." :
        burden < 9.43 ? "Lighter than Washington, DC — the lowest burden in the study." :
          `Sits ${(34.19 - burden).toFixed(1)} pp below Pennsylvania and ${(burden - 9.43).toFixed(1)} pp above DC.`);

    // Q7 Work Planner (supports optional tax withholding)
    const h = +rHrs.value, w = +rWks.value;
    const tax = rTax ? +rTax.value : 0;
    const wage = Math.max(1, parseFloat(nWage.value) || 0);
    const goal = Math.max(1, (parseFloat(nGoal.value) || 0) - aid);
    document.getElementById("oHrs").textContent = h + " hrs";
    document.getElementById("oWks").textContent = w + " wks";
    if (document.getElementById("oTax")) document.getElementById("oTax").textContent = tax === 0 ? "0% (Gross)" : tax + "% Tax";
    const effWage = wage * (1 - tax / 100);
    const earned = h * w * effWage;
    const pct = (earned / goal) * 100;
    const diff = earned - goal;
    document.getElementById("earnNum").textContent = fmt$(earned);
    const badge = document.getElementById("earnBadge");
    badge.textContent = goal <= 1 ? "Covered by aid" : `${Math.min(Math.round(pct), 999)}% of ${aid > 0 ? "Net" : "Tuition"}`;
    badge.style.color = diff >= 0 ? "var(--viridian)" : "var(--vermilion)";
    const bar = document.getElementById("earnBar");
    bar.style.width = clamp(pct, 0, 100).toFixed(1) + "%";
    bar.style.background = diff >= 0 ? "var(--viridian)" : "var(--vermilion)";
    const hrsNeeded = goal / Math.max(0.01, effWage);
    const hrsPerWkNeeded = hrsNeeded / w;
    document.getElementById("earnText").innerHTML = diff >= 0
      ? `<b>Covered with ${fmt$(diff)} to spare</b> across ${h * w} ${tax > 0 ? "after-tax" : "gross"} hours (${hrsNeeded.toFixed(0)} hrs required at $${effWage.toFixed(2)}/hr).`
      : `<b>Short by ${fmt$(Math.abs(diff))}</b>. You would need <b>${hrsPerWkNeeded.toFixed(1)} hrs/wk</b> over ${w} weeks (or ${Math.ceil(hrsNeeded - h * w)} extra hours)${tax > 0 ? " after " + tax + "% tax" : " before tax"}.`;
  }

  [rTuition, rPay, rAid, rHrs, rWks, rTax, nWage, nGoal].filter(Boolean).forEach(el => el.addEventListener("input", updateSimulator));
  const resetBtn = document.getElementById("resetSimBaseline");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      if (rAid) rAid.value = 0;
      if (rTax) rTax.value = 0;
      rHrs.value = 15; rWks.value = 30;
      loadSimState(simSelect.value, simTier, true);
    });
  }
  document.querySelectorAll(".preset-bar .pill-btn").forEach(b => b.addEventListener("click", () => loadSimState(b.dataset.preset, simTier)));
  simSelect.addEventListener("change", () => loadSimState(simSelect.value, simTier));
  document.getElementById("simTierSeg").addEventListener("click", e => {
    const b = e.target.closest(".seg-btn");
    if (b) loadSimState(simSelect.value, b.dataset.tier);
  });
  loadSimState("Massachusetts", "4yr", true);

  /* ================= Legacy ERD guard (upgraded in app-story-erd.js) ================= */
  const ERD_STAGES = {
    raw: {
      title: "Raw Input Layer — 10 BigQuery Tables",
      pk: "Source-native rows (uncleaned)",
      note: "4 College Board CP-5 tables (51 rows × 26 cols each) + 6 BLS OEWS Excel imports (223,927 occupation-area rows).",
      cols: ["table_name", "source", "rows", "grain"],
      rows: [
        ["raw_four_c / raw_four_2026", "College Board CP-5", "51 each", "1 row = state, years in columns"],
        ["raw_two_c / raw_two_2026", "College Board CP-5", "51 each", "1 row = state, years in columns"],
        ["raw_oews_2020 … 2025", "BLS OEWS (May)", "223,927 total", "1 row = state × occupation code"]
      ]
    },
    clean: {
      title: "Cleaned Layer — 7 Standardized Tables",
      pk: "tuition_clean: (state, academic_year) · wage_YYYY_clean: (state)",
      note: "Unpivoted tuition across 2020–2025 and filtered BLS OEWS strictly to OCC_CODE = '00-0000' (All Occupations, 51 places/year).",
      cols: ["state", "start_year", "tuition_2yr_current", "tuition_4yr_current", "A_MEAN (2025)", "A_MEDIAN (2025)"],
      rows: [
        ["Massachusetts", "2025", "$7,621", "$15,883", "$85,610", "$63,590"],
        ["Pennsylvania", "2025", "$6,299", "$16,991", "$65,730", "$49,690"],
        ["Missouri", "2025", "$4,822", "$13,146", "$62,160", "$47,800"],
        ["District of Columbia", "2025", "NULL", "$8,636", "$111,010", "$91,540"]
      ]
    },
    joined: {
      title: "Joined Analysis View — ba-777-g3.a03_tuition_wages.tuition_and_wages",
      pk: "(state, academic_year) · 306 rows = 51 places × 6 years",
      note: "1:1 join on LOWER(TRIM(state)) = LOWER(TRIM(AREA_TITLE)) AND start_year = wage_year. Feeds Q1–Q7 directly.",
      cols: ["state", "academic_year", "t4", "t2", "A_MEDIAN", "H_MEAN", "burden_pct"],
      rows: [
        ["Pennsylvania", "2025–26", "$16,991", "$6,299", "$49,690", "$31.60", "34.19%"],
        ["Connecticut", "2025–26", "$17,353", "$5,218", "$59,690", "$37.22", "29.07%"],
        ["Vermont", "2025–26", "$18,100", "$8,900", "$56,390", "$33.20", "32.10%"],
        ["Florida", "2025–26", "$6,359", "$3,237", "$47,880", "$31.09", "13.28%"]
      ]
    },
    tableau: {
      title: "Tableau Hyper Extract — Extract.CollegePanel",
      pk: "(state, start_year, sector) · 600 rows",
      note: "Reshaped into long sector format: 51×6 (306) Four-year + 49×6 (294) Two-year = 600 rows (AK & DC have no public 2-yr price).",
      cols: ["state", "year", "sector", "tuition", "hours", "shortfall", "savings"],
      rows: [
        ["Vermont", "2025–26", "Four-year", "$18,100", "545.2", "$3,160.00", "$9,200"],
        ["Vermont", "2025–26", "Two-year", "$8,900", "268.1", "$0.00", "—"],
        ["Connecticut", "2025–26", "Four-year", "$17,353", "466.2", "$604.00", "$12,135"],
        ["South Dakota", "2025–26", "Four-year", "$9,438", "340.7", "$0.00", "$1,780"]
      ]
    }
  };
  const erdInspector = document.getElementById("erdInspector");
  function renderERD(stageKey) {
    document.querySelectorAll(".erd-node").forEach(n => n.classList.toggle("active", n.dataset.stage === stageKey));
    const st = ERD_STAGES[stageKey];
    erdInspector.innerHTML = `
      <div class="erd-insp-head">
        <div><b style="font-size:14.5px;color:#fff">${st.title}</b><div style="font-size:12px;color:#9ab0c4;margin-top:2px">${st.note}</div></div>
        <span class="mono" style="font-size:11px;padding:4px 8px;border-radius:5px;background:rgba(255,255,255,0.1);color:#f2c464">PK: ${st.pk}</span>
      </div>
      <div style="overflow-x:auto">
        <table class="erd-insp-table">
          <thead><tr>${st.cols.map(c => `<th>${c}</th>`).join("")}</tr></thead>
          <tbody>${st.rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
    `;
  }
  if (document.getElementById("erdFlow")) {
    document.getElementById("erdFlow").addEventListener("click", e => {
      const n = e.target.closest(".erd-node");
      if (n) renderERD(n.dataset.stage);
    });
    renderERD("raw");
  }

  /* ================= ⌘K State Search Command Palette ================= */
  const cmdBackdrop = document.getElementById("cmdBackdrop");
  const cmdInput = document.getElementById("cmdInput");
  const cmdResults = document.getElementById("cmdResults");
  let cmdSel = 0, cmdList = [];

  function openCmd() {
    cmdBackdrop.classList.add("open");
    cmdInput.value = "";
    renderCmdResults("");
    setTimeout(() => cmdInput.focus(), 20);
  }
  function closeCmd() { cmdBackdrop.classList.remove("open"); }
  function renderCmdResults(q) {
    const term = q.trim().toLowerCase();
    cmdList = DATA.filter(d => !term || d.s.toLowerCase().includes(term) || d.c.toLowerCase().includes(term)).slice(0, 12);
    cmdSel = 0;
    cmdResults.innerHTML = cmdList.map((d, i) => `
      <button class="cmd-item${i === 0 ? " sel" : ""}" data-state="${d.s}" type="button">
        <div><b>${d.s}</b> <span style="margin-left:6px">${d.c}</span></div>
        <span>Burden ${d.bm.toFixed(1)}% · 4-Yr ${fmt$(d.t4)} · Gap ${fmtPP(d.gap, 1)}</span>
      </button>
    `).join("") || `<div style="padding:18px;text-align:center;color:var(--muted);font-size:13px">No matching state found.</div>`;
  }
  document.getElementById("openCmd").addEventListener("click", openCmd);
  document.getElementById("atlasSearchBtn").addEventListener("click", openCmd);
  document.getElementById("railCmd").addEventListener("click", openCmd);
  cmdBackdrop.addEventListener("click", e => { if (e.target === cmdBackdrop) closeCmd(); });
  cmdInput.addEventListener("input", () => renderCmdResults(cmdInput.value));
  cmdResults.addEventListener("click", e => {
    const b = e.target.closest(".cmd-item");
    if (b) {
      closeCmd();
      if (window.__A03__.focusStateInAtlas) window.__A03__.focusStateInAtlas(b.dataset.state, true);
    }
  });
  window.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      cmdBackdrop.classList.contains("open") ? closeCmd() : openCmd();
    } else if (e.key === "Escape" && cmdBackdrop.classList.contains("open")) {
      closeCmd();
    } else if (cmdBackdrop.classList.contains("open")) {
      if (e.key === "ArrowDown") { e.preventDefault(); cmdSel = Math.min(cmdList.length - 1, cmdSel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cmdSel = Math.max(0, cmdSel - 1); }
      else if (e.key === "Enter" && cmdList[cmdSel]) {
        e.preventDefault();
        const st = cmdList[cmdSel].s;
        closeCmd();
        if (window.__A03__.focusStateInAtlas) window.__A03__.focusStateInAtlas(st, true);
        return;
      }
      cmdResults.querySelectorAll(".cmd-item").forEach((el, i) => el.classList.toggle("sel", i === cmdSel));
    }
  });
})();
