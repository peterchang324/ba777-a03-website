(function () {
  "use strict";

  const A = window.__A03__;
  const { DATA, BY_NAME, BY_CODE, YEARS, Q1_AVG, fmt$, fmtPct, fmtPP, clamp, showHUD, moveHUD, hideHUD } = A;

  /* =====================================================================
     SECTION 01 · 51-STATE US GEOGRAPHIC TILE ATLAS + HEAD-TO-HEAD DUEL
     ===================================================================== */
  const US_POS = {
    AK:[1,1], ME:[12,1],
    VT:[11,2], NH:[12,2],
    WA:[2,3], ID:[3,3], MT:[4,3], ND:[5,3], MN:[6,3], WI:[7,3], MI:[9,3], NY:[10,3], MA:[11,3], RI:[12,3],
    OR:[2,4], NV:[3,4], WY:[4,4], SD:[5,4], IA:[6,4], IL:[7,4], IN:[8,4], OH:[9,4], PA:[10,4], NJ:[11,4], CT:[12,4],
    CA:[2,5], UT:[3,5], CO:[4,5], NE:[5,5], MO:[6,5], KY:[7,5], WV:[8,5], VA:[9,5], MD:[10,5], DE:[11,5], DC:[12,5],
    AZ:[3,6], NM:[4,6], KS:[5,6], AR:[6,6], TN:[7,6], NC:[8,6], SC:[9,6],
    OK:[5,7], LA:[6,7], MS:[7,7], AL:[8,7], GA:[9,7],
    HI:[1,8], TX:[5,8], FL:[10,8]
  };

  function lerpColor(c1, c2, t) {
    t = clamp(t, 0, 1);
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r},${g},${b})`;
  }
  function textOn(rgbStr) {
    const m = rgbStr.match(/\d+/g).map(Number);
    const lum = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
    return lum > 0.57 ? "#111820" : "#fcfaf5";
  }

  const ATLAS_METRICS = {
    bm: {
      desc: "<b>Q5 · Median-Pay Burden (2025–26):</b> Published 4-year tuition ÷ local annual median pay.",
      minLbl: "9.4% (DC)", maxLbl: "34.2% (PA)",
      grad: "linear-gradient(90deg, #1b7a6e, #e8d9b5, #c03329)",
      val: d => d.bm,
      fmt: v => v.toFixed(1) + "%",
      color: v => {
        const t = clamp((v - 9.4) / (34.2 - 9.4), 0, 1);
        return t < 0.5 ? lerpColor([27, 122, 110], [234, 217, 179], t * 2) : lerpColor([234, 217, 179], [192, 51, 41], (t - 0.5) * 2);
      }
    },
    gap: {
      desc: "<b>Q2 · Tuition vs. Wage Growth Gap (2020–25):</b> Positive (vermilion) = tuition beat wages (only 5 places).",
      minLbl: "−31.3 pp (GA)", maxLbl: "+16.9 pp (MO)",
      grad: "linear-gradient(90deg, #156a61, #d8e5df, #c03329)",
      val: d => d.gap,
      fmt: v => (v > 0 ? "+" : "") + v.toFixed(1),
      color: v => v > 0
        ? lerpColor([232, 134, 112], [186, 36, 30], clamp(v / 17, 0, 1))
        : lerpColor([215, 228, 222], [21, 106, 97], clamp(Math.abs(v) / 31.3, 0, 1))
    },
    sav: {
      desc: "<b>Q6 · In-State 2-Year Saving (2025–26):</b> 4-year minus 2-year tuition in the same state (49 states; AK/DC n/a).",
      minLbl: "$1.8k (SD)", maxLbl: "$12.1k (CT)",
      grad: "linear-gradient(90deg, #e7dfd0, #559f92, #12564e)",
      val: d => d.sav,
      fmt: v => v == null ? "n/a" : "$" + (v / 1000).toFixed(1) + "k",
      color: v => v == null ? "rgb(142,148,156)" : lerpColor([231, 223, 208], [18, 92, 83], clamp((v - 1780) / (12135 - 1780), 0, 1))
    },
    sf4: {
      desc: "<b>Q7 · 450-Hour Campus Job Shortfall (4-Year):</b> Vermilion = 12 states still owed after 450 hrs × mean hourly pay.",
      minLbl: "$0 (39 covered)", maxLbl: "−$3,160 (VT)",
      grad: "linear-gradient(90deg, #1a7368, #df9c4e, #c03329)",
      val: d => d.sf4,
      fmt: v => v > 0 ? "−$" + (v >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v)) : "OK",
      color: v => v > 0 ? lerpColor([228, 139, 98], [186, 34, 28], clamp(v / 3160, 0, 1)) : "rgb(35,122,110)"
    },
    t4: {
      desc: "<b>Q4 · 2025–26 Public 4-Year Tuition:</b> Published in-state tuition and required fees (Min FL $6,359 → Max VT $18,100).",
      minLbl: "$6.4k (FL)", maxLbl: "$18.1k (VT)",
      grad: "linear-gradient(90deg, #dde6ee, #4b749e, #152f4d)",
      val: d => d.t4,
      fmt: v => "$" + (v / 1000).toFixed(1) + "k",
      color: v => lerpColor([221, 230, 238], [21, 47, 77], clamp((v - 6359) / (18100 - 6359), 0, 1))
    },
    v4: {
      desc: "<b>Q3 · 4-Year Tuition Volatility (2020–25):</b> Standard deviation of 5 year-over-year growth rates (pp). Peak: NM 4.87 pp.",
      minLbl: "0.0 pp (DC)", maxLbl: "4.87 pp (NM)",
      grad: "linear-gradient(90deg, #e7e1d3, #d39b3d, #a33224)",
      val: d => d.v4,
      fmt: v => v.toFixed(1) + "pp",
      color: v => lerpColor([232, 226, 212], [176, 56, 36], clamp(v / 4.87, 0, 1))
    }
  };

  let curMetric = "bm";
  let stateA = "Massachusetts";
  let stateB = "Pennsylvania";

  const usGrid = document.getElementById("usGrid");
  const dossierEl = document.getElementById("stateDossier");

  function renderAtlasMap() {
    const m = ATLAS_METRICS[curMetric];
    document.getElementById("atlasMetricDesc").innerHTML = m.desc;
    document.getElementById("legMin").textContent = m.minLbl;
    document.getElementById("legMax").textContent = m.maxLbl;
    document.getElementById("legGrad").style.background = m.grad;

    usGrid.innerHTML = DATA.map(d => {
      const pos = US_POS[d.c];
      if (!pos) return "";
      const v = m.val(d);
      const bg = m.color(v);
      const fg = textOn(bg);
      const clsA = d.s === stateA ? " pinned-a" : "";
      const clsB = d.s === stateB ? " pinned-b" : "";
      return `
        <button class="st-tile${clsA}${clsB}" type="button" data-state="${d.s}"
          style="grid-column:${pos[0]};grid-row:${pos[1]};background:${bg};color:${fg}"
          aria-label="${d.s}: ${m.fmt(v)}">
          ${d.s === stateA || d.s === stateB ? '<span class="pin-dot"></span>' : ""}
          <span class="code">${d.c}</span>
          <span class="val">${m.fmt(v)}</span>
        </button>
      `;
    }).join("");
  }

  function renderDossier(previewName) {
    const a = BY_NAME[previewName || stateA];
    const b = BY_NAME[stateB];
    const isPreview = Boolean(previewName && previewName !== stateA);
    const burdenRank = DATA.filter(x => x.bm > a.bm).length + 1;

    // Dual-line 6-year tuition comparison SVG (State A vs State B)
    const allVals = [...a.t4h, ...b.t4h].filter(v => v != null);
    const maxY = Math.max(...allVals) * 1.08;
    const minY = Math.min(...allVals) * 0.88;
    const yOf = v => 86 - ((v - minY) / (maxY - minY || 1)) * 70;
    const ptsA = a.t4h.map((v, i) => `${(18 + i * 54).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const ptsB = b.t4h.map((v, i) => `${(18 + i * 54).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");

    dossierEl.innerHTML = `
      <div class="dos-top">
        <div>
          <div class="dos-name">${a.s}</div>
          <div class="dos-sub">${isPreview ? "LIVE HOVER PREVIEW" : "PINNED STATE A"} · Burden Rank #${burdenRank}/51</div>
        </div>
        <span class="dos-badge">${a.c}</span>
      </div>

      <div class="dos-kpis">
        <div class="dos-k">
          <label>4-Yr Tuition (25–26)</label>
          <strong>${fmt$(a.t4)}</strong>
          <span>2-Yr: ${a.t2 != null ? fmt$(a.t2) : "n/a"}</span>
        </div>
        <div class="dos-k">
          <label>Median-Pay Burden</label>
          <strong style="color:${a.bm >= 28 ? "var(--vermilion)" : a.bm <= 16 ? "var(--viridian)" : "var(--ink)"}">${fmtPct(a.bm)}</strong>
          <span>Med Pay: ${fmt$(a.wmed)}</span>
        </div>
        <div class="dos-k">
          <label>Growth Gap (Q2)</label>
          <strong style="color:${a.gap > 0 ? "var(--vermilion)" : "var(--viridian)"}">${fmtPP(a.gap)}</strong>
          <span>T ${a.tg >= 0 ? "+" : ""}${a.tg.toFixed(1)}% · W +${a.wg.toFixed(1)}%</span>
        </div>
        <div class="dos-k">
          <label>2-Yr Saving (Q6)</label>
          <strong style="color:var(--viridian)">${a.sav != null ? fmt$(a.sav) : "n/a"}</strong>
          <span>450h: ${a.sf4 > 0 ? "−" + fmt$(a.sf4) : "Covered"}</span>
        </div>
      </div>

      <div class="dos-spark-box">
        <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:10.5px;color:var(--muted);margin-bottom:6px">
          <span>6-YR 4-YEAR TUITION TRAJECTORY</span>
          <span><b style="color:var(--ink)">— ${a.c}</b> &nbsp; <b style="color:var(--vermilion)">┄ ${b.c}</b></span>
        </div>
        <svg viewBox="0 0 306 102">
          <polyline fill="none" stroke="var(--vermilion)" stroke-width="2" stroke-dasharray="4 3" points="${ptsB}" />
          <polyline fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" points="${ptsA}" />
          ${a.t4h.map((v, i) => `<circle cx="${18 + i * 54}" cy="${yOf(v).toFixed(1)}" r="${i === 5 ? 4 : 2.5}" fill="var(--ink)" />`).join("")}
          <text x="18" y="99" class="svg-axis">2020</text>
          <text x="153" y="99" class="svg-axis" text-anchor="middle">2022–23</text>
          <text x="288" y="99" class="svg-axis" text-anchor="end">2025</text>
        </svg>
      </div>

      <div class="duel-bar">
        <span class="mono" style="font-size:11px;color:var(--muted);white-space:nowrap">DUEL VS:</span>
        <select id="duelSelect" aria-label="Compare against State B">
          ${DATA.map(d => `<option value="${d.s}"${d.s === stateB ? " selected" : ""}>${d.s} (${d.c})</option>`).join("")}
        </select>
      </div>

      <table class="duel-table">
        <thead><tr><th>Metric</th><th>${a.c}</th><th>${b.c}</th></tr></thead>
        <tbody>
          <tr><td>4-Yr Tuition</td><td class="${a.t4 <= b.t4 ? "duel-win" : "duel-lose"}">${fmt$(a.t4)}</td><td class="${b.t4 < a.t4 ? "duel-win" : "duel-lose"}">${fmt$(b.t4)}</td></tr>
          <tr><td>Median Burden</td><td class="${a.bm <= b.bm ? "duel-win" : "duel-lose"}">${a.bm.toFixed(1)}%</td><td class="${b.bm < a.bm ? "duel-win" : "duel-lose"}">${b.bm.toFixed(1)}%</td></tr>
          <tr><td>2-Yr Saving</td><td>${a.sav != null ? fmt$(a.sav) : "—"}</td><td>${b.sav != null ? fmt$(b.sav) : "—"}</td></tr>
          <tr><td>Hrs for 4-Yr</td><td class="${a.h4 <= b.h4 ? "duel-win" : "duel-lose"}">${a.h4.toFixed(0)}h</td><td class="${b.h4 < a.h4 ? "duel-win" : "duel-lose"}">${b.h4.toFixed(0)}h</td></tr>
        </tbody>
      </table>

      <div style="margin-top:12px;display:flex;gap:8px">
        <button class="btn-primary" id="dosLoadSim" type="button" style="flex:1;justify-content:center;padding:9px 12px;font-size:12.5px">Load ${a.c} in Simulator →</button>
      </div>
    `;

    document.getElementById("duelSelect").addEventListener("change", e => {
      stateB = e.target.value;
      renderAtlasMap();
      renderDossier();
    });
    document.getElementById("dosLoadSim").addEventListener("click", () => {
      A.loadSimState(a.s, "4yr");
      document.getElementById("calculator").scrollIntoView({ behavior: "smooth" });
    });
  }

  usGrid.addEventListener("pointerover", e => {
    const tile = e.target.closest(".st-tile");
    if (!tile) return;
    const d = BY_NAME[tile.dataset.state];
    renderDossier(d.s);
    showHUD(`
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">${d.c}</span></div>
      <div class="ht-row"><span>4-Yr Tuition (25–26)</span><b>${fmt$(d.t4)}</b></div>
      <div class="ht-row"><span>2-Yr Tuition (25–26)</span><b>${d.t2 != null ? fmt$(d.t2) : "n/a"}</b></div>
      <div class="ht-row"><span>Median-Pay Burden</span><b>${fmtPct(d.bm)}</b></div>
      <div class="ht-row"><span>Growth Gap (Q2)</span><b>${fmtPP(d.gap)}</b></div>
      <div class="ht-foot">Click to pin A · Shift+Click to set Duel B</div>
    `, e);
  });
  usGrid.addEventListener("pointermove", e => moveHUD(e));
  usGrid.addEventListener("pointerleave", () => { hideHUD(); renderDossier(); });
  usGrid.addEventListener("click", e => {
    const tile = e.target.closest(".st-tile");
    if (!tile) return;
    if (e.shiftKey) stateB = tile.dataset.state;
    else {
      stateA = tile.dataset.state;
      if (A.setActiveState) A.setActiveState(stateA, { source: "atlas" });
    }
    renderAtlasMap();
    renderDossier();
  });

  document.getElementById("atlasMetrics").addEventListener("click", e => {
    const b = e.target.closest(".pill-btn");
    if (!b) return;
    document.querySelectorAll("#atlasMetrics .pill-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    curMetric = b.dataset.metric;
    renderAtlasMap();
  });

  A.focusStateInAtlas = function (name, scroll, fromGlobal) {
    if (!BY_NAME[name]) return;
    stateA = name;
    renderAtlasMap();
    renderDossier();
    if (!fromGlobal && A.setActiveState) A.setActiveState(name, { source: "atlas" });
    if (scroll) document.getElementById("atlas").scrollIntoView({ behavior: "smooth" });
  };

  document.getElementById("atlasRandomBtn").addEventListener("click", () => {
    const a = DATA[Math.floor(Math.random() * DATA.length)];
    let b = DATA[Math.floor(Math.random() * DATA.length)];
    while (b.s === a.s) b = DATA[Math.floor(Math.random() * DATA.length)];
    stateA = a.s;
    stateB = b.s;
    renderAtlasMap();
    renderDossier();
  });

  renderAtlasMap();
  renderDossier();

  /* =====================================================================
     SECTION 03 · Q1–Q7 COMPLETE 51-STATE INTERACTIVE RESEARCH LAB
     ===================================================================== */
  const QUESTIONS = [
    {
      id: "Q1", short: "Tuition Trends", lead: "Sonic",
      title: "Did four-year and two-year tuition move apart over time?",
      body: "Both public tiers grew every single academic year from 2020–21 to 2025–26 — but four-year tuition rose +$1,461 (+13.7%) while two-year rose +$577 (+12.6%), stretching the average gap from $6,076 to $6,960 (+$884). Overlay any of the 51 states below to compare its trajectory against the U.S. average.",
      insights: [
        "Four-year average: <b>$10,639 → $12,100</b> (+$1,461 / +13.7%)",
        "Two-year average: <b>$4,563 → $5,140</b> (+$577 / +12.6%)",
        "Tier gap stretched <b>$6,076 → $6,960</b> (+$884 wider in five years)"
      ],
      sql: `SELECT start_year, COUNT(DISTINCT state) AS states,\n  ROUND(AVG(tuition_4yr_current), 0) AS avg_4yr,\n  ROUND(AVG(tuition_2yr_current), 0) AS avg_2yr\nFROM ba-777-g3.a03_tuition_wages.tuition_clean\nWHERE start_year BETWEEN 2020 AND 2025\nGROUP BY start_year ORDER BY start_year;`
    },
    {
      id: "Q2", short: "Growth vs Pay", lead: "Ateh",
      title: "Where did four-year tuition grow faster than local wages?",
      body: "Across 46 of 51 places, local annual mean wage growth beat four-year tuition growth between 2020 and 2025. Only five states sit above the parity line — Missouri is the sharpest outlier (+16.90 pp). Toggle between the 51-state Parity Scatter and the Ranked Divergence chart.",
      insights: [
        "Only <b>5 of 51</b> places had tuition outpace wages: <b>MO, WY, CT, NJ, MN</b>",
        "<b>Missouri</b> extreme: tuition +40.87% vs wages +23.97% (<b>+16.90 pp</b>)",
        "Biggest improvement: <b>Georgia</b> (−31.28 pp; tuition fell −4.37%)"
      ],
      sql: `SELECT state,\n  ROUND(100*(b.tuition_4yr - a.tuition_4yr)/a.tuition_4yr, 2) AS tuition_growth,\n  ROUND(100*(w25.A_MEAN - w20.A_MEAN)/w20.A_MEAN, 2) AS wage_growth,\n  ROUND(tuition_growth - wage_growth, 2) AS gap_pp\nFROM growth ORDER BY gap_pp DESC;`
    },
    {
      id: "Q3", short: "Volatility", lead: "Ateh",
      title: "Where was year-to-year tuition growth more volatile than wages?",
      body: "Measuring standard deviation across the five year-over-year percentage jumps (in percentage points): two-year tuition was more volatile than wages in 27 of 49 states, compared with 17 of 51 for four-year tuition. Switch sectors below to inspect every state against the parity diagonal.",
      insights: [
        "<b>27 of 49</b> two-year places were more volatile than wages (peak: <b>Louisiana 6.28 pp</b>)",
        "<b>17 of 51</b> four-year places were more volatile than wages (peak: <b>New Mexico 4.87 pp</b>)",
        "In high-swing states, families should budget with a range rather than a single figure"
      ],
      sql: `SELECT state,\n  ROUND(STDDEV_POP(growth_2yr), 2) AS volatility_2yr,\n  ROUND(STDDEV_POP(growth_4yr), 2) AS volatility_4yr,\n  ROUND(STDDEV_POP(growth_wage), 2) AS volatility_wage\nFROM yoy_changes GROUP BY state;`
    },
    {
      id: "Q4", short: "Price Spread", lead: "Peter",
      title: "Which college sector needs a wider range of tuition examples?",
      body: "Every dot below is one real state in 2025–26 (N = 51 four-year, N = 49 two-year), overlaid on the exact Min / Q1 / Median / Q3 / Max box-and-whisker distribution. Four-year prices spread far wider across states — IQR $4,339 vs $1,583.",
      insights: [
        "Four-year spread: <b>$6,359 (FL) – $18,100 (VT)</b> · Median $11,445 · <b>IQR $4,339</b>",
        "Two-year spread: <b>$1,438 (CA) – $8,900 (VT)</b> · Median $5,117 · <b>IQR $1,583</b>",
        "One national average misleads families — show low, middle, and high state examples"
      ],
      sql: `SELECT sector, COUNT(*) AS places,\n  MIN(tuition) AS min_t, PERCENTILE_CONT(tuition, 0.25) AS q1,\n  PERCENTILE_CONT(tuition, 0.50) AS median,\n  PERCENTILE_CONT(tuition, 0.75) AS q3, MAX(tuition) AS max_t\nFROM tuition_2025 GROUP BY sector;`
    },
    {
      id: "Q5", short: "Median Burden", lead: "Sally",
      title: "Local pay decides where four-year tuition takes the biggest share",
      body: "Dividing 2025–26 four-year tuition by local median pay reveals a 24.76 percentage-point chasm between Pennsylvania (34.19%) and DC (9.43%). Toggle between Median-Pay Burden and Sticker Price to watch rankings shuffle — notice how New York ($8,748; 14.66%) outperforms Wyoming ($7,435; 14.79%) once pay enters. Switch to Part B in the chart to group the same 51 places by mean wage.",
      insights: [
        "Heaviest: <b>PA 34.19%</b>, MI 33.85%, NH 32.13%, VT 32.10%, DE 31.67%",
        "Lightest: <b>DC 9.43%</b> · Lowest state: <b>Florida 13.28%</b>",
        "<b>Rank reversal:</b> NY charges $1,313 more than WY yet takes a smaller share of median pay"
      ],
      sql: `SELECT state, tuition_4yr, A_MEDIAN AS median_wage,\n  ROUND(100 * SAFE_DIVIDE(tuition_4yr, A_MEDIAN), 2) AS burden_pct\nFROM tuition_2025 JOIN wage_2025 USING(state)\nORDER BY burden_pct DESC\\n\\n-- Part B · wage groups (old Q6)\\nSELECT IF(mean_wage >= AVG(mean_wage) OVER(), 'Above', 'Below') AS grp,\n  COUNT(*) AS n, ROUND(AVG(mean_wage)) AS avg_w,\n  ROUND(AVG(tuition_4yr)) AS avg_t4,\n  ROUND(AVG(tuition_4yr / mean_wage) * 100, 2) AS avg_share\nFROM state_2025 GROUP BY grp;`
    },
    {
      id: "Q6", short: "2-Yr Savings", lead: "Sonic",
      title: "The two-year saving varies a lot by state",
      body: "Connected dumbbell view across all 49 states with both public sectors: each horizontal span shows the exact first-year sticker-price saving from choosing two-year over four-year within the same state. Median saving is $6,828; Connecticut tops out at $12,135.",
      insights: [
        "Median first-year in-state saving: <b>$6,828</b> (across 49 states)",
        "Largest savings: <b>CT $12,135</b>, MI $12,026, DE $11,582, NJ $11,534, IL $10,815",
        "Smallest saving: <b>South Dakota $1,780</b> · Always verify aid & credit transfer"
      ],
      sql: `SELECT state, tuition_2yr_current, tuition_4yr_current,\n  tuition_4yr_current - tuition_2yr_current AS one_year_savings\nFROM tuition_clean WHERE start_year = 2025\n  AND tuition_2yr_current > 0 ORDER BY one_year_savings DESC;`
    },
    {
      id: "Q7", short: "450-Hr Job", lead: "Peter",
      title: "A 450-hour part-time job covers two-year tuition almost everywhere",
      body: "Testing 15 hrs/wk × 30 wks = 450 gross hours at local average hourly pay: two-year tuition is covered in 49 of 49 states, while four-year falls short in 12 of 51 (Vermont worst at −$3,160 / 545.2 hrs). Drag the live hours slider below to stress-test how many states flip!",
      insights: [
        "Two-year covered: <b>49 of 49 (100%)</b> · Max needed: SD at 276.5 hrs",
        "Four-year covered: <b>39 of 51 (76.5%)</b> · <b>12 shortfall states</b>",
        "Worst shortfall: <b>Vermont −$3,160</b> (545.2 hrs), PA −$2,771, MI −$2,634, NH −$2,516"
      ],
      sql: `SELECT college_type, state, tuition, H_MEAN,\n  ROUND(tuition / H_MEAN, 1) AS hours_needed,\n  GREATEST(ROUND(tuition - 450 * H_MEAN, 2), 0) AS shortfall\nFROM tuition_and_wages WHERE start_year = 2025;`
    }
  ];

  // Persistent interactive sub-controls state per question
  const qState = {
    cur: 0,
    q1Overlay: "Massachusetts",
    q2Mode: "scatter",
    q3Sector: "2yr",
    q5Mode: "extremes",
    q5Sort: "burden",
    q5Part: "A",
    q6Filter: "top18",
    q7Tier: "4yr",
    q7Hours: 450
  };

  const qRail = document.getElementById("qRail");
  const qStage = document.getElementById("qStage");

  qRail.innerHTML = QUESTIONS.map((q, i) => `
    <button class="q-tab${i === 0 ? " active" : ""}" role="tab" aria-selected="${i === 0}" data-q="${i}" type="button">
      <span class="qt-id">${q.id}</span>
      <span class="qt-sub">${q.short}</span>
    </button>
  `).join("");

  qRail.addEventListener("click", e => {
    const b = e.target.closest(".q-tab");
    if (b) selectQ(parseInt(b.dataset.q, 10));
  });

  function selectQ(idx) {
    qState.cur = idx;
    qRail.querySelectorAll(".q-tab").forEach((b, i) => {
      b.classList.toggle("active", i === idx);
      b.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
    renderQStage();
  }
  A.selectQ = selectQ;

  function renderQStage() {
    const q = QUESTIONS[qState.cur];
    qStage.innerHTML = `
      <div class="q-layout">
        <div>
          <div class="q-meta-bar">
            <span class="q-chip">${q.id} · Full 51-Place Analysis</span>
            <span class="q-lead">Lead Analyst: <b>${q.lead}</b> · Verified BigQuery + Tableau</span>
          </div>
          <h3>${q.title}</h3>
          <p class="q-body">${q.body}</p>
          <div class="chart-toolbar" id="qToolbar"></div>
          <div class="chart-canvas" id="qCanvas"></div>
          <div class="mono" style="font-size:11px;color:var(--faint);margin-top:10px">
            Source: Team 3 — A03-Public-Tuition-and-Wages.ipynb (BigQuery, Dec 3, 2026) · Tableau Extract.CollegePanel (600 rows)
          </div>
        </div>
        <aside class="q-aside">
          <div class="insight-card">
            <h4>Key Takeaways · ${q.id}</h4>
            <ul>${q.insights.map(x => `<li>${x}</li>`).join("")}</ul>
          </div>
          <details class="sql-box" open>
            <summary><span>BigQuery SQL Logic (${q.id})</span><span>▾</span></summary>
            <pre>${q.sql}</pre>
          </details>
        </aside>
      </div>
    `;
    const tb = document.getElementById("qToolbar");
    const cv = document.getElementById("qCanvas");
    const builders = [buildQ1, buildQ2, buildQ3, buildQ4, buildQ5, buildQ6, buildQ7];
    builders[qState.cur](tb, cv);
  }

  // Helper to attach hover HUD + live crosshair on SVG charts
  function bindStateHover(container, formatter) {
    container.addEventListener("pointerover", e => {
      const el = e.target.closest("[data-st]");
      if (!el) return;
      const d = BY_NAME[el.dataset.st];
      if (!d) return;
      showHUD(formatter(d, el), e);
    });
    container.addEventListener("pointermove", e => {
      if (e.target.closest("[data-st]")) moveHUD(e);
      const svg = container.querySelector("svg[data-xhair]");
      if (svg) {
        const vb = svg.viewBox.baseVal;
        const r = svg.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * vb.width;
        const y = ((e.clientY - r.top) / r.height) * vb.height;
        const xv = svg.querySelector(".xh-v"), xh = svg.querySelector(".xh-h");
        if (xv && xh) {
          xv.setAttribute("x1", x.toFixed(1)); xv.setAttribute("x2", x.toFixed(1)); xv.style.opacity = "0.55";
          xh.setAttribute("y1", y.toFixed(1)); xh.setAttribute("y2", y.toFixed(1)); xh.style.opacity = "0.55";
        }
      }
    });
    container.addEventListener("pointerleave", () => {
      hideHUD();
      const svg = container.querySelector("svg[data-xhair]");
      if (svg) svg.querySelectorAll(".svg-xhair").forEach(l => l.style.opacity = "0");
    });
    container.addEventListener("click", e => {
      const el = e.target.closest("[data-st]");
      if (el && BY_NAME[el.dataset.st]) A.focusStateInAtlas(el.dataset.st, true);
    });
  }

  /* ---------- Q1: 6-Year Connected Gap Ribbon + Any-State Overlay ---------- */
  function buildQ1(tb, cv) {
    tb.innerHTML = `
      <span class="mono" style="font-size:11.5px;color:var(--muted)">Overlay any state’s 4-yr curve:</span>
      <select id="q1Sel" class="chart-select">
        <option value="">None (US averages only)</option>
        ${DATA.map(d => `<option value="${d.s}"${d.s === qState.q1Overlay ? " selected" : ""}>${d.s} (${d.c})</option>`).join("")}
      </select>
    `;
    const draw = () => {
      const ov = qState.q1Overlay ? BY_NAME[qState.q1Overlay] : null;
      const W = 680, H = 310, pL = 56, pR = 34, pT = 26, pB = 38;
      const maxY = Math.max(14500, ov ? Math.max(...ov.t4h) * 1.08 : 0);
      const xOf = i => pL + (i / 5) * (W - pL - pR);
      const yOf = v => pT + (1 - v / maxY) * (H - pT - pB);

      const pts4 = Q1_AVG.map((r, i) => `${xOf(i).toFixed(1)},${yOf(r.t4).toFixed(1)}`).join(" ");
      const pts2 = Q1_AVG.map((r, i) => `${xOf(i).toFixed(1)},${yOf(r.t2).toFixed(1)}`).join(" ");
      const polyGap = Q1_AVG.map((r, i) => `${xOf(i).toFixed(1)},${yOf(r.t4).toFixed(1)}`).join(" ") + " " +
        [...Q1_AVG].reverse().map((r, i) => `${xOf(5 - i).toFixed(1)},${yOf(r.t2).toFixed(1)}`).join(" ");
      const ptsOv = ov ? ov.t4h.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ") : "";

      const ticks = [0, 4000, 8000, 12000, 16000, 20000].filter(v => v <= maxY);
      cv.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}">
          ${ticks.map(v => `
            <line x1="${pL}" y1="${yOf(v).toFixed(1)}" x2="${W - pR}" y2="${yOf(v).toFixed(1)}" class="svg-grid" />
            <text x="${pL - 8}" y="${(yOf(v) + 4).toFixed(1)}" class="svg-axis" text-anchor="end">$${v / 1000}k</text>
          `).join("")}
          <polygon points="${polyGap}" fill="var(--navy)" opacity="0.11" />
          <polyline fill="none" stroke="var(--navy)" stroke-width="3" points="${pts4}" />
          <polyline fill="none" stroke="var(--viridian)" stroke-width="3" points="${pts2}" />
          ${ov ? `<polyline fill="none" stroke="var(--vermilion)" stroke-width="2.5" stroke-dasharray="6 4" points="${ptsOv}" />` : ""}
          ${Q1_AVG.map((r, i) => `
            <g class="q1-yr" data-yi="${i}" style="cursor:pointer">
              <line x1="${xOf(i).toFixed(1)}" y1="${yOf(r.t4).toFixed(1)}" x2="${xOf(i).toFixed(1)}" y2="${yOf(r.t2).toFixed(1)}" stroke="var(--rule-strong)" stroke-dasharray="2 2" />
              <circle cx="${xOf(i).toFixed(1)}" cy="${yOf(r.t4).toFixed(1)}" r="5" fill="var(--navy)" class="svg-dot" />
              <circle cx="${xOf(i).toFixed(1)}" cy="${yOf(r.t2).toFixed(1)}" r="5" fill="var(--viridian)" class="svg-dot" />
              ${ov ? `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(ov.t4h[i]).toFixed(1)}" r="4.5" fill="var(--vermilion)" class="svg-dot" />` : ""}
              <rect x="${(xOf(i) - 34).toFixed(1)}" y="${pT}" width="68" height="${H - pT - pB}" fill="transparent" />
              <text x="${xOf(i).toFixed(1)}" y="${H - 12}" class="svg-axis" text-anchor="middle">${r.y}</text>
            </g>
          `).join("")}
          <text x="${xOf(5) - 6}" y="${(yOf(12100) - 10).toFixed(1)}" class="svg-label" text-anchor="end" fill="var(--navy)">US 4-Yr: $12,100</text>
          <text x="${xOf(5) - 6}" y="${(yOf(5140) + 18).toFixed(1)}" class="svg-label" text-anchor="end" fill="var(--viridian)">US 2-Yr: $5,140</text>
          ${ov ? `<text x="${xOf(5) - 6}" y="${(yOf(ov.t4h[5]) - 10).toFixed(1)}" class="svg-label" text-anchor="end" fill="var(--vermilion)">${ov.c} 4-Yr: ${fmt$(ov.t4h[5])}</text>` : ""}
        </svg>
      `;
      cv.querySelectorAll(".q1-yr").forEach(g => {
        g.addEventListener("pointermove", e => {
          const i = parseInt(g.dataset.yi, 10);
          const r = Q1_AVG[i];
          const extra = ov ? `<div class="ht-row"><span>${ov.s} 4-Yr</span><b style="color:#ff867c">${fmt$(ov.t4h[i])}</b></div>` : "";
          showHUD(`
            <div class="ht-head"><span class="ht-title">${r.y}</span><span class="ht-badge">US AVG</span></div>
            <div class="ht-row"><span>4-Year Average (n=51)</span><b>${fmt$(r.t4)}</b></div>
            <div class="ht-row"><span>2-Year Average (n=49)</span><b>${fmt$(r.t2)}</b></div>
            <div class="ht-row"><span>Tier Gap</span><b style="color:#f2c464">${fmt$(r.gap)}</b></div>
            ${extra}
          `, e);
        });
        g.addEventListener("pointerleave", hideHUD);
      });
    };
    document.getElementById("q1Sel").addEventListener("change", e => { qState.q1Overlay = e.target.value; draw(); });
    draw();
  }

  /* ---------- Q2: All-51 Parity Scatter OR Ranked Diverging Bars ---------- */
  function buildQ2(tb, cv) {
    tb.innerHTML = `
      <div class="seg-group" id="q2Seg">
        <button class="seg-btn${qState.q2Mode === "scatter" ? " active" : ""}" data-m="scatter" type="button">51-State Parity Scatter</button>
        <button class="seg-btn${qState.q2Mode === "bars" ? " active" : ""}" data-m="bars" type="button">Top &amp; Bottom Divergence</button>
      </div>
      <span class="mono" style="font-size:11px;color:var(--vermilion)">● 5 Tuition Won &nbsp; <span style="color:var(--viridian)">● 46 Wages Won</span></span>
    `;
    const draw = () => {
      if (qState.q2Mode === "scatter") {
        const W = 680, H = 330, pL = 54, pR = 26, pT = 20, pB = 42;
        const xOf = v => pL + ((v - 14) / (36 - 14)) * (W - pL - pR);
        const yOf = v => pT + (1 - (v - (-8)) / (44 - (-8))) * (H - pT - pB);
        const q2Off = { MO: [10, 4], WY: [10, 4], CT: [-24, 4], NJ: [10, -2], MN: [-24, -6], GA: [10, 4], FL: [10, 4], MA: [8, 12] };
        cv.innerHTML = `
          <svg viewBox="0 0 ${W} ${H}" data-xhair="1">
            ${[0, 10, 20, 30, 40].map(v => `<line x1="${pL}" y1="${yOf(v).toFixed(1)}" x2="${W - pR}" y2="${yOf(v).toFixed(1)}" class="svg-grid" /><text x="${pL - 8}" y="${(yOf(v) + 4).toFixed(1)}" class="svg-axis" text-anchor="end">${v}%</text>`).join("")}
            ${[15, 20, 25, 30, 35].map(v => `<line x1="${xOf(v).toFixed(1)}" y1="${pT}" x2="${xOf(v).toFixed(1)}" y2="${H - pB}" class="svg-grid" /><text x="${xOf(v).toFixed(1)}" y="${H - 22}" class="svg-axis" text-anchor="middle">${v}%</text>`).join("")}
            <line class="svg-xhair xh-v" x1="0" y1="${pT}" x2="0" y2="${H - pB}" />
            <line class="svg-xhair xh-h" x1="${pL}" y1="0" x2="${W - pR}" y2="0" />
            <line x1="${xOf(14).toFixed(1)}" y1="${yOf(14).toFixed(1)}" x2="${xOf(36).toFixed(1)}" y2="${yOf(36).toFixed(1)}" stroke="var(--vermilion)" stroke-width="1.8" stroke-dasharray="5 4" />
            <text x="${xOf(34.5).toFixed(1)}" y="${(yOf(35.8)).toFixed(1)}" class="svg-axis" text-anchor="end" fill="var(--vermilion)">Tuition growth = Wage growth</text>
            ${DATA.map(d => {
              const hot = d.gap > 0;
              const isAct = d.s === A.activeState;
              const cx = xOf(d.wg).toFixed(1), cy = yOf(d.tg).toFixed(1);
              const off = q2Off[d.c] || [9, 4];
              return `
                ${isAct ? `<circle class="active-ping" cx="${cx}" cy="${cy}" r="9" />` : ""}
                <circle class="svg-dot" data-st="${d.s}" cx="${cx}" cy="${cy}" r="${hot || isAct ? 7 : 5}"
                  fill="${hot ? "var(--vermilion)" : "var(--viridian)"}" fill-opacity="${hot || isAct ? 0.98 : 0.72}" stroke="${isAct ? "var(--ochre)" : "var(--surface)"}" stroke-width="${isAct ? 2.4 : 1.4}" />
                ${q2Off[d.c] || isAct ? `<text x="${(+cx + off[0]).toFixed(1)}" y="${(+cy + off[1]).toFixed(1)}" class="svg-axis" style="font-weight:700;fill:${isAct ? "var(--ochre)" : hot ? "var(--vermilion)" : "var(--ink)"}">${d.c}</text>` : ""}
              `;
            }).join("")}
            <text x="${W / 2}" y="${H - 4}" class="svg-axis" text-anchor="middle">Annual Mean Wage Growth 2020→2025 (%)</text>
          </svg>
        `;
      } else {
        const sorted = [...DATA].sort((a, b) => b.gap - a.gap);
        const pick = [...sorted.slice(0, 8), ...sorted.slice(-8)];
        const W = 680, rowH = 24, H = pick.length * rowH + 34, mid = 390;
        const sc = 8.2;
        cv.innerHTML = `
          <svg viewBox="0 0 ${W} ${H}">
            <line x1="${mid}" y1="8" x2="${mid}" y2="${H - 18}" stroke="var(--ink)" stroke-width="1.4" />
            ${pick.map((d, i) => {
              const y = 14 + i * rowH;
              const bw = Math.abs(d.gap) * sc;
              const x = d.gap >= 0 ? mid : mid - bw;
              const col = d.gap > 0 ? "var(--vermilion)" : "var(--viridian)";
              return `
                <g class="svg-bar" data-st="${d.s}">
                  <text x="8" y="${y + 13}" class="svg-label" style="font-size:11px">${d.s}</text>
                  <rect x="${x.toFixed(1)}" y="${y + 2}" width="${Math.max(3, bw).toFixed(1)}" height="14" rx="3" fill="${col}" />
                  <text x="${(d.gap >= 0 ? mid + bw + 6 : mid - bw - 6).toFixed(1)}" y="${y + 13}" class="svg-axis" text-anchor="${d.gap >= 0 ? "start" : "end"}" style="font-weight:700;fill:${col}">${fmtPP(d.gap)}</text>
                </g>
              `;
            }).join("")}
          </svg>
        `;
      }
    };
    tb.querySelector("#q2Seg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q2Mode = b.dataset.m;
      tb.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
      draw();
    });
    draw();
    bindStateHover(cv, d => `
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">${d.gap > 0 ? "TUITION WON" : "PAY WON"}</span></div>
      <div class="ht-row"><span>4-Yr Tuition Growth</span><b>${d.tg >= 0 ? "+" : ""}${d.tg.toFixed(2)}%</b></div>
      <div class="ht-row"><span>Mean Wage Growth</span><b>+${d.wg.toFixed(2)}%</b></div>
      <div class="ht-row"><span>Growth Gap</span><b style="color:${d.gap > 0 ? "#ff867c" : "#6ae0c2"}">${fmtPP(d.gap)}</b></div>
      <div class="ht-foot">Click to inspect ${d.s} in Atlas</div>
    `);
  }

  /* ---------- Q3: 51-State Volatility Scatter (Tuition SD vs Wage SD) ---------- */
  function buildQ3(tb, cv) {
    tb.innerHTML = `
      <div class="seg-group" id="q3Seg">
        <button class="seg-btn${qState.q3Sector === "2yr" ? " active" : ""}" data-s="2yr" type="button">Two-Year (27/49 more volatile)</button>
        <button class="seg-btn${qState.q3Sector === "4yr" ? " active" : ""}" data-s="4yr" type="button">Four-Year (17/51 more volatile)</button>
      </div>
    `;
    const draw = () => {
      const is2 = qState.q3Sector === "2yr";
      const rows = DATA.filter(d => (is2 ? d.v2 != null : d.v4 != null));
      const W = 680, H = 330, pL = 52, pR = 26, pT = 20, pB = 42;
      const maxX = 3.0, maxY = is2 ? 6.8 : 5.4;
      const xOf = v => pL + (v / maxX) * (W - pL - pR);
      const yOf = v => pT + (1 - v / maxY) * (H - pT - pB);
      const diagEnd = Math.min(maxX, maxY);
      cv.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" data-xhair="1">
          ${[0, 1, 2, 3, 4, 5, 6].filter(v => v <= maxY).map(v => `<line x1="${pL}" y1="${yOf(v).toFixed(1)}" x2="${W - pR}" y2="${yOf(v).toFixed(1)}" class="svg-grid" /><text x="${pL - 8}" y="${(yOf(v) + 4).toFixed(1)}" class="svg-axis" text-anchor="end">${v} pp</text>`).join("")}
          ${[0, 0.5, 1, 1.5, 2, 2.5, 3].map(v => `<line x1="${xOf(v).toFixed(1)}" y1="${pT}" x2="${xOf(v).toFixed(1)}" y2="${H - pB}" class="svg-grid" /><text x="${xOf(v).toFixed(1)}" y="${H - 22}" class="svg-axis" text-anchor="middle">${v}</text>`).join("")}
          <line class="svg-xhair xh-v" x1="0" y1="${pT}" x2="0" y2="${H - pB}" />
          <line class="svg-xhair xh-h" x1="${pL}" y1="0" x2="${W - pR}" y2="0" />
          <line x1="${xOf(0)}" y1="${yOf(0)}" x2="${xOf(diagEnd)}" y2="${yOf(diagEnd)}" stroke="var(--ochre)" stroke-width="1.8" stroke-dasharray="5 4" />
          <text x="${xOf(diagEnd) - 4}" y="${yOf(diagEnd) - 8}" class="svg-axis" text-anchor="end" fill="var(--ochre)">Above line = Tuition more volatile than wages</text>
          ${rows.map(d => {
            const tv = is2 ? d.v2 : d.v4;
            const more = tv > d.vw;
            const cx = xOf(d.vw).toFixed(1), cy = yOf(tv).toFixed(1);
            const showLbl = (is2 && (d.c === "LA" || d.c === "AZ" || d.c === "ND")) || (!is2 && (d.c === "NM" || d.c === "MO" || d.c === "GA" || d.c === "NV"));
            return `
              <circle class="svg-dot" data-st="${d.s}" cx="${cx}" cy="${cy}" r="${more ? 6.2 : 4.8}"
                fill="${more ? "var(--vermilion)" : "var(--navy)"}" fill-opacity="${more ? 0.9 : 0.65}" stroke="var(--surface)" stroke-width="1.2" />
              ${showLbl ? `<text x="${(+cx + 8).toFixed(1)}" y="${(+cy + 4).toFixed(1)}" class="svg-axis" style="font-weight:700;fill:var(--ink)">${d.c} (${tv.toFixed(2)})</text>` : ""}
            `;
          }).join("")}
          <text x="${W / 2}" y="${H - 4}" class="svg-axis" text-anchor="middle">Local Mean Wage Volatility (SD of YoY %, pp)</text>
        </svg>
      `;
    };
    tb.querySelector("#q3Seg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q3Sector = b.dataset.s;
      tb.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
      draw();
    });
    draw();
    bindStateHover(cv, d => `
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">VOLATILITY</span></div>
      <div class="ht-row"><span>2-Yr Tuition SD</span><b>${d.v2 != null ? d.v2.toFixed(2) + " pp" : "n/a"}</b></div>
      <div class="ht-row"><span>4-Yr Tuition SD</span><b>${d.v4.toFixed(2)} pp</b></div>
      <div class="ht-row"><span>Local Wage SD</span><b>${d.vw.toFixed(2)} pp</b></div>
      <div class="ht-foot">SD across 5 year-over-year rates (2020–25)</div>
    `);
  }

  /* ---------- Q4: Full 51 + 49 Beeswarm + Boxplot Distribution ---------- */
  function buildQ4(tb, cv) {
    tb.innerHTML = `<span class="mono" style="font-size:11.5px;color:var(--muted)">Hover any of the <b>100 state-sector dots</b> to see exact 2025–26 tuition &amp; quartiles</span>`;
    const W = 680, H = 315, pL = 86, pR = 26;
    const xOf = v => pL + (v / 20000) * (W - pL - pR);
    function jitterRows(arr, key, cy, color) {
      const sorted = [...arr].filter(d => d[key] != null).sort((a, b) => a[key] - b[key]);
      const placed = [];
      return sorted.map(d => {
        const x = xOf(d[key]);
        let dy = 0;
        for (let step = 0; step < 18; step++) {
          const cand = step === 0 ? 0 : (step % 2 === 1 ? Math.ceil(step / 2) * 7.2 : -Math.ceil(step / 2) * 7.2);
          if (Math.abs(cand) > 26) continue;
          if (!placed.some(p => Math.hypot(p.x - x, p.y - (cy + cand)) < 8.4)) { dy = cand; break; }
        }
        placed.push({ x, y: cy + dy });
        return `<circle class="svg-dot" data-st="${d.s}" cx="${x.toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="4.2" fill="${color}" fill-opacity="0.82" stroke="var(--surface)" stroke-width="1" />`;
      }).join("");
    }
    function boxRow(cy, label, min, q1, med, q3, max, color) {
      return `
        <text x="10" y="${cy + 4}" class="svg-label">${label}</text>
        <line x1="${xOf(min).toFixed(1)}" y1="${cy}" x2="${xOf(max).toFixed(1)}" y2="${cy}" stroke="${color}" stroke-width="2" opacity="0.55" />
        <rect x="${xOf(q1).toFixed(1)}" y="${cy - 22}" width="${(xOf(q3) - xOf(q1)).toFixed(1)}" height="44" rx="5" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="1.6" />
        <line x1="${xOf(med).toFixed(1)}" y1="${cy - 27}" x2="${xOf(med).toFixed(1)}" y2="${cy + 27}" stroke="var(--ink)" stroke-width="2.5" />
        <text x="${xOf(med).toFixed(1)}" y="${cy - 36}" class="svg-axis" text-anchor="middle" style="font-weight:700;fill:var(--ink)">Med ${fmt$(med)}</text>
        <text x="${xOf(min).toFixed(1)}" y="${cy + 42}" class="svg-axis" text-anchor="middle">${fmt$(min)}</text>
        <text x="${xOf(max).toFixed(1)}" y="${cy + 42}" class="svg-axis" text-anchor="middle">${fmt$(max)}</text>
      `;
    }
    cv.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}">
        ${[0, 5000, 10000, 15000, 20000].map(v => `<line x1="${xOf(v).toFixed(1)}" y1="14" x2="${xOf(v).toFixed(1)}" y2="${H - 28}" class="svg-grid" /><text x="${xOf(v).toFixed(1)}" y="${H - 8}" class="svg-axis" text-anchor="middle">$${v / 1000}k</text>`).join("")}
        ${boxRow(84, "Four-Year (51)", 6359, 9920.5, 11445, 14259.5, 18100, "var(--navy)")}
        ${jitterRows(DATA, "t4", 84, "var(--navy)")}
        ${boxRow(216, "Two-Year (49)", 1438, 4507, 5117, 6090, 8900, "var(--viridian)")}
        ${jitterRows(DATA, "t2", 216, "var(--viridian)")}
      </svg>
    `;
    bindStateHover(cv, d => `
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">2025–26</span></div>
      <div class="ht-row"><span>4-Year Tuition</span><b>${fmt$(d.t4)}</b></div>
      <div class="ht-row"><span>2-Year Tuition</span><b>${d.t2 != null ? fmt$(d.t2) : "n/a"}</b></div>
      <div class="ht-row"><span>In-State Gap</span><b>${d.sav != null ? fmt$(d.sav) : "—"}</b></div>
    `);
  }

  /* ---------- Q5: Median Burden (Part A) + Wage Groups (Part B) ---------- */
  function buildQ5(tb, cv) {
    tb.innerHTML = `      <div class="seg-group" id="q5PartSeg">
        <button class="seg-btn${qState.q5Part === "A" ? " active" : ""}" data-p="A" type="button">Part A · Median Burden</button>
        <button class="seg-btn${qState.q5Part === "B" ? " active" : ""}" data-p="B" type="button">Part B · Wage Groups</button>
      </div>
      <div id="q5PartA"${qState.q5Part === "B" ? ' style="display:none"' : ""}>

      <div class="seg-group" id="q5SortSeg">
        <button class="seg-btn${qState.q5Sort === "burden" ? " active" : ""}" data-s="burden" type="button">Rank by Median Burden (%)</button>
        <button class="seg-btn${qState.q5Sort === "price" ? " active" : ""}" data-s="price" type="button">Rank by Sticker Price ($)</button>
      </div>
      <div class="seg-group" id="q5ModeSeg">
        <button class="seg-btn${qState.q5Mode === "extremes" ? " active" : ""}" data-m="extremes" type="button">Top 10 vs Bottom 10</button>
        <button class="seg-btn${qState.q5Mode === "all" ? " active" : ""}" data-m="all" type="button">All 51 Places</button>
      </div>
    
      </div>
      <div id="q5PartB"${qState.q5Part === "B" ? "" : ' style="display:none"' }>

      <span class="mono" style="font-size:11.5px;color:var(--navy)">● Above Benchmark (20 · avg 18.77%)</span>
      <span class="mono" style="font-size:11.5px;color:var(--viridian)">● Below Benchmark (31 · avg 17.68%)</span>
    
      </div>`;
    const drawA = () => {
      const byBurden = qState.q5Sort === "burden";
      const sorted = [...DATA].sort((a, b) => byBurden ? b.bm - a.bm : b.t4 - a.t4);
      const list = qState.q5Mode === "extremes" ? [...sorted.slice(0, 10), ...sorted.slice(-10)] : sorted;
      const W = 680, rowH = qState.q5Mode === "all" ? 18 : 23, H = list.length * rowH + 26;
      const pL = 148, maxBar = 435;
      const maxVal = byBurden ? 36 : 19000;
      cv.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}">
          ${list.map((d, i) => {
            const y = 12 + i * rowH;
            const v = byBurden ? d.bm : d.t4;
            const bw = (v / maxVal) * maxBar;
            const col = d.bm >= 29 ? "var(--vermilion)" : d.bm <= 16.5 ? "var(--viridian)" : "var(--navy)";
            const hi = d.c === "NY" || d.c === "WY";
            return `
              <g class="svg-bar" data-st="${d.s}">
                <text x="6" y="${y + 12}" class="svg-label" style="font-size:${qState.q5Mode === "all" ? 10 : 11.2}px;fill:${hi ? "var(--ochre)" : "var(--ink)"}">${d.s}${hi ? " ★" : ""}</text>
                <rect x="${pL}" y="${y + 2}" width="${bw.toFixed(1)}" height="${rowH - 7}" rx="3" fill="${col}" fill-opacity="${hi ? 1 : 0.85}" />
                <text x="${(pL + bw + 7).toFixed(1)}" y="${y + 12}" class="svg-axis" style="font-weight:700;fill:var(--ink)">${byBurden ? d.bm.toFixed(2) + "%" : fmt$(d.t4) + " (" + d.bm.toFixed(1) + "%)"}</text>
              </g>
            `;
          }).join("")}
        </svg>
      `;
    };
    const drawB = () => {
    const W = 680, H = 335, pL = 56, pR = 26, pT = 22, pB = 42;
    const xOf = v => pL + ((v - 48000) / (115000 - 48000)) * (W - pL - pR);
    const yOf = v => pT + (1 - (v - 5000) / (19500 - 5000)) * (H - pT - pB);
    const benchX = xOf(67387.06);
    cv.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" data-xhair="1">
        ${[6000, 9000, 12000, 15000, 18000].map(v => `<line x1="${pL}" y1="${yOf(v).toFixed(1)}" x2="${W - pR}" y2="${yOf(v).toFixed(1)}" class="svg-grid" /><text x="${pL - 8}" y="${(yOf(v) + 4).toFixed(1)}" class="svg-axis" text-anchor="end">$${v / 1000}k</text>`).join("")}
        ${[50000, 65000, 80000, 95000, 110000].map(v => `<line x1="${xOf(v).toFixed(1)}" y1="${pT}" x2="${xOf(v).toFixed(1)}" y2="${H - pB}" class="svg-grid" /><text x="${xOf(v).toFixed(1)}" y="${H - 22}" class="svg-axis" text-anchor="middle">$${v / 1000}k</text>`).join("")}
        <line class="svg-xhair xh-v" x1="0" y1="${pT}" x2="0" y2="${H - pB}" />
        <line class="svg-xhair xh-h" x1="${pL}" y1="0" x2="${W - pR}" y2="0" />
        <rect x="${benchX.toFixed(1)}" y="${pT}" width="${(W - pR - benchX).toFixed(1)}" height="${H - pT - pB}" fill="var(--navy)" opacity="0.06" />
        <line x1="${benchX.toFixed(1)}" y1="${pT}" x2="${benchX.toFixed(1)}" y2="${H - pB}" stroke="var(--ochre)" stroke-width="2" stroke-dasharray="5 4" />
        <text x="${(benchX + 6).toFixed(1)}" y="${pT + 14}" class="svg-axis" fill="var(--ochre)" style="font-weight:700">Benchmark $67,387</text>
        ${DATA.map(d => {
          const cx = xOf(d.wm).toFixed(1), cy = yOf(d.t4).toFixed(1);
          const isAct = d.s === A.activeState;
          const col = d.wg_hi ? "var(--navy)" : "var(--viridian)";
          const showLbl = isAct || ["DC", "MA", "NY", "CA", "VT", "PA", "FL", "MS", "NJ"].includes(d.c);
          return `
            ${isAct ? `<circle class="active-ping" cx="${cx}" cy="${cy}" r="9" />` : ""}
            <circle class="svg-dot" data-st="${d.s}" cx="${cx}" cy="${cy}" r="${isAct ? 7.2 : 5.6}" fill="${col}" fill-opacity="${isAct ? 1 : 0.86}" stroke="${isAct ? "var(--ochre)" : "var(--surface)"}" stroke-width="${isAct ? 2.4 : 1.3}" />
            ${showLbl ? `<text x="${(+cx + 8).toFixed(1)}" y="${(+cy + 4).toFixed(1)}" class="svg-axis" style="font-weight:700;fill:${isAct ? "var(--ochre)" : "var(--ink)"}">${d.c}</text>` : ""}
          `;
        }).join("")}
        <text x="${W / 2}" y="${H - 4}" class="svg-axis" text-anchor="middle">Local Annual Mean Wage, May 2025 ($)</text>
      </svg>
    `;
    };
    const draw = () => (qState.q5Part === "A" ? drawA() : drawB());
    tb.querySelector("#q5PartSeg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q5Part = b.dataset.p;
      tb.querySelectorAll("#q5PartSeg .seg-btn").forEach(x => x.classList.toggle("active", x === b));
      tb.querySelector("#q5PartA").style.display = qState.q5Part === "A" ? "" : "none";
      tb.querySelector("#q5PartB").style.display = qState.q5Part === "B" ? "" : "none";
      draw();
    });
    tb.querySelector("#q5SortSeg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q5Sort = b.dataset.s;
      tb.querySelectorAll("#q5SortSeg .seg-btn").forEach(x => x.classList.toggle("active", x === b));
      draw();
    });
    tb.querySelector("#q5ModeSeg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q5Mode = b.dataset.m;
      tb.querySelectorAll("#q5ModeSeg .seg-btn").forEach(x => x.classList.toggle("active", x === b));
      draw();
    });
    draw();
    const tipA = d => `
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">${d.bm.toFixed(2)}%</span></div>
      <div class="ht-row"><span>4-Year Tuition</span><b>${fmt$(d.t4)}</b></div>
      <div class="ht-row"><span>Local Median Pay</span><b>${fmt$(d.wmed)}</b></div>
      <div class="ht-row"><span>Share of Median Pay</span><b>${d.bm.toFixed(2)}%</b></div>
      <div class="ht-foot">★ Notice NY ($8,748; 14.66%) vs WY ($7,435; 14.79%)</div>
    `;
    const tipB = d => `
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">${d.wg_hi ? "ABOVE BENCHMARK" : "BELOW BENCHMARK"}</span></div>
      <div class="ht-row"><span>Mean Annual Pay</span><b>${fmt$(d.wm)}</b></div>
      <div class="ht-row"><span>4-Year Tuition</span><b>${fmt$(d.t4)}</b></div>
      <div class="ht-row"><span>Share of Mean Pay</span><b>${d.sm.toFixed(2)}%</b></div>
    `;
    bindStateHover(cv, d => (qState.q5Part === "A" ? tipA : tipB)(d));
  }


  /* ---------- Q6: 49-State Connected Dumbbell Savings Chart ---------- */
  function buildQ6(tb, cv) {
    tb.innerHTML = `
      <div class="seg-group" id="q6Seg">
        <button class="seg-btn${qState.q6Filter === "top18" ? " active" : ""}" data-f="top18" type="button">Top 12 &amp; Bottom 6</button>
        <button class="seg-btn${qState.q6Filter === "all" ? " active" : ""}" data-f="all" type="button">All 49 States</button>
      </div>
      <span class="mono" style="font-size:11px;color:var(--muted)"><b style="color:var(--viridian)">● 2-Yr</b> ——— Saving ——— <b style="color:var(--navy)">● 4-Yr</b></span>
    `;
    const draw = () => {
      const sorted = DATA.filter(d => d.sav != null).sort((a, b) => b.sav - a.sav);
      const list = qState.q6Filter === "top18" ? [...sorted.slice(0, 12), ...sorted.slice(-6)] : sorted;
      const W = 680, rowH = qState.q6Filter === "all" ? 19 : 24, H = list.length * rowH + 34;
      const pL = 134, pR = 86;
      const xOf = v => pL + (v / 19000) * (W - pL - pR);
      cv.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}">
          ${[0, 5000, 10000, 15000].map(v => `<line x1="${xOf(v).toFixed(1)}" y1="10" x2="${xOf(v).toFixed(1)}" y2="${H - 22}" class="svg-grid" /><text x="${xOf(v).toFixed(1)}" y="${H - 6}" class="svg-axis" text-anchor="middle">$${v / 1000}k</text>`).join("")}
          ${list.map((d, i) => {
            const y = 16 + i * rowH;
            const x2 = xOf(d.t2), x4 = xOf(d.t4);
            return `
              <g class="svg-bar" data-st="${d.s}">
                <text x="6" y="${y + 4}" class="svg-label" style="font-size:${qState.q6Filter === "all" ? 10 : 11.2}px">${d.s}</text>
                <line x1="${x2.toFixed(1)}" y1="${y}" x2="${x4.toFixed(1)}" y2="${y}" stroke="var(--viridian)" stroke-width="3.5" stroke-linecap="round" opacity="0.65" />
                <circle cx="${x2.toFixed(1)}" cy="${y}" r="4.5" fill="var(--viridian)" />
                <circle cx="${x4.toFixed(1)}" cy="${y}" r="4.5" fill="var(--navy)" />
                <text x="${W - 8}" y="${y + 4}" class="svg-axis" text-anchor="end" style="font-weight:700;fill:var(--viridian)">−${fmt$(d.sav)}</text>
              </g>
            `;
          }).join("")}
        </svg>
      `;
    };
    tb.querySelector("#q6Seg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q6Filter = b.dataset.f;
      tb.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
      draw();
    });
    draw();
    bindStateHover(cv, d => `
      <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">SAVES ${fmt$(d.sav)}</span></div>
      <div class="ht-row"><span>4-Year Tuition</span><b>${fmt$(d.t4)}</b></div>
      <div class="ht-row"><span>2-Year Tuition</span><b>${fmt$(d.t2)}</b></div>
      <div class="ht-row"><span>1-Year In-State Saving</span><b style="color:#6ae0c2">${fmt$(d.sav)}</b></div>
    `);
  }

  /* ---------- Q7: Interactive Work-Hours Stress Test (Default 450 hrs) ---------- */
  function buildQ7(tb, cv) {
    tb.innerHTML = `
      <div class="seg-group" id="q7Seg">
        <button class="seg-btn${qState.q7Tier === "4yr" ? " active" : ""}" data-t="4yr" type="button">Four-Year (51)</button>
        <button class="seg-btn${qState.q7Tier === "2yr" ? " active" : ""}" data-t="2yr" type="button">Two-Year (49)</button>
      </div>
      <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:210px;max-width:340px">
        <span class="mono" style="font-size:11px;white-space:nowrap">Budget: <b id="q7HrsLbl">${qState.q7Hours} hrs</b></span>
        <input type="range" id="q7HrsRange" min="200" max="600" step="15" value="${qState.q7Hours}" aria-label="Adjust annual campus work hours">
        <button class="seg-btn" id="q7Reset" type="button" style="border:1px solid var(--rule-strong);font-size:11px;padding:4px 8px">450h</button>
      </div>
    `;
    const draw = () => {
      const is4 = qState.q7Tier === "4yr";
      const limit = qState.q7Hours;
      document.getElementById("q7HrsLbl").textContent = limit + " hrs";
      const rows = DATA.filter(d => (is4 ? d.h4 != null : d.h2 != null))
        .sort((a, b) => (is4 ? b.h4 - a.h4 : b.h2 - a.h2));
      const shortCount = rows.filter(d => (is4 ? d.h4 : d.h2) > limit).length;
      const covCount = rows.length - shortCount;
      const top = rows.slice(0, 20);
      const W = 680, rowH = 21, H = top.length * rowH + 48;
      const pL = 136, pR = 68;
      const xOf = v => pL + (v / 620) * (W - pL - pR);
      cv.innerHTML = `
        <div class="mono" style="font-size:12px;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px">
          <span>At <b>${limit} hrs/yr</b>: <b style="color:var(--viridian)">${covCount} covered</b> · <b style="color:var(--vermilion)">${shortCount} fall short</b></span>
          <span style="color:var(--muted)">Showing 20 highest-hours places</span>
        </div>
        <svg viewBox="0 0 ${W} ${H}">
          ${[0, 150, 300, 450, 600].map(v => `<line x1="${xOf(v).toFixed(1)}" y1="12" x2="${xOf(v).toFixed(1)}" y2="${H - 22}" class="svg-grid" /><text x="${xOf(v).toFixed(1)}" y="${H - 6}" class="svg-axis" text-anchor="middle">${v}h</text>`).join("")}
          <line x1="${xOf(limit).toFixed(1)}" y1="8" x2="${xOf(limit).toFixed(1)}" y2="${H - 20}" stroke="var(--vermilion)" stroke-width="2.2" stroke-dasharray="5 3" />
          <text x="${(xOf(limit) + 5).toFixed(1)}" y="18" class="svg-axis" fill="var(--vermilion)" style="font-weight:700">${limit}h line</text>
          ${top.map((d, i) => {
            const y = 26 + i * rowH;
            const hrs = is4 ? d.h4 : d.h2;
            const bad = hrs > limit;
            const col = bad ? "var(--vermilion)" : "var(--viridian)";
            return `
              <g class="svg-bar" data-st="${d.s}">
                <text x="6" y="${y + 4}" class="svg-label" style="font-size:11px">${d.s}</text>
                <line x1="${pL}" y1="${y}" x2="${xOf(hrs).toFixed(1)}" y2="${y}" stroke="${col}" stroke-width="3" opacity="0.6" />
                <circle cx="${xOf(hrs).toFixed(1)}" cy="${y}" r="4.8" fill="${col}" />
                <text x="${(xOf(hrs) + 8).toFixed(1)}" y="${y + 4}" class="svg-axis" style="font-weight:700;fill:${col}">${hrs.toFixed(1)}h</text>
              </g>
            `;
          }).join("")}
        </svg>
      `;
    };
    tb.querySelector("#q7Seg").addEventListener("click", e => {
      const b = e.target.closest(".seg-btn");
      if (!b) return;
      qState.q7Tier = b.dataset.t;
      tb.querySelectorAll("#q7Seg .seg-btn").forEach(x => x.classList.toggle("active", x === b));
      draw();
    });
    tb.querySelector("#q7HrsRange").addEventListener("input", e => { qState.q7Hours = +e.target.value; draw(); });
    tb.querySelector("#q7Reset").addEventListener("click", () => { qState.q7Hours = 450; tb.querySelector("#q7HrsRange").value = 450; draw(); });
    draw();
    bindStateHover(cv, d => {
      const is4 = qState.q7Tier === "4yr";
      const t = is4 ? d.t4 : d.t2;
      const hrs = is4 ? d.h4 : d.h2;
      const bud = qState.q7Hours * d.hr;
      const gap = t - bud;
      return `
        <div class="ht-head"><span class="ht-title">${d.s}</span><span class="ht-badge">${hrs.toFixed(1)} HRS</span></div>
        <div class="ht-row"><span>${is4 ? "4-Yr" : "2-Yr"} Tuition</span><b>${fmt$(t)}</b></div>
        <div class="ht-row"><span>Mean Hourly Wage</span><b>$${d.hr.toFixed(2)}/hr</b></div>
        <div class="ht-row"><span>${qState.q7Hours}h Gross Budget</span><b>${fmt$(bud)}</b></div>
        <div class="ht-row"><span>Balance</span><b style="color:${gap > 0 ? "#ff867c" : "#6ae0c2"}">${gap > 0 ? "Short " + fmt$(gap) : "Surplus " + fmt$(-gap)}</b></div>
      `;
    });
  }

  A.syncQState = function (name) {
    if (!BY_NAME[name]) return;
    qState.q1Overlay = name;
    renderQStage();
  };

  renderQStage();
})();
