(function () {
  "use strict";

  const A = window.__A03__;
  const { DATA, BY_NAME, BY_CODE, fmt$, fmtPct, fmtPP } = A;

  /* =====================================================================
     1. GLOBAL "YOUR STATE LENS" + 3-SECOND PERSONAL VERDICT + 4-ACT SPINE
     ===================================================================== */
  const globalSelect = document.getElementById("globalStateSelect");
  const verdictBody = document.getElementById("verdictBody");
  const verdictQuick = document.getElementById("verdictQuick");
  const dockStateBtn = document.getElementById("dockStateBtn");

  globalSelect.innerHTML = DATA.map(d => `<option value="${d.s}">${d.s} (${d.c})</option>`).join("");

  // Read initial state from URL (?state=PA or ?state=Missouri) or default Massachusetts (BU)
  function resolveInitialState() {
    try {
      const sp = new URLSearchParams(window.location.search).get("state");
      if (sp) {
        if (BY_NAME[sp]) return sp;
        if (BY_CODE[sp.toUpperCase()]) return BY_CODE[sp.toUpperCase()].s;
      }
    } catch (_) {}
    return "Massachusetts";
  }

  A.activeState = resolveInitialState();

  function renderVerdict(name) {
    const d = BY_NAME[name] || BY_NAME["Massachusetts"];
    const bRank = DATA.filter(x => x.bm > d.bm).length + 1;
    const payWon = d.gap <= 0;
    const workOk = d.sf4 <= 0;
    const sav2yr = d.sav != null ? d.sav * 2 : null;

    // Plain-English dynamic story headline tailored to THIS state
    let storyLine = "";
    if (!payWon) {
      storyLine = `In <em>${d.s}</em>, four-year tuition outgrew wages by <em>${fmtPP(d.gap)}</em> — one of only 5 exceptions nationwide.`;
    } else if (d.bm >= 29) {
      storyLine = `In <em>${d.s}</em>, wages grew faster than tuition, yet one year of 4-year tuition still eats <em>${d.bm.toFixed(2)}%</em> of median pay (#${bRank} heaviest).`;
    } else if (d.bm <= 15) {
      storyLine = `In <strong>${d.s}</strong>, strong pay or low sticker prices keep 4-year tuition to just <strong>${d.bm.toFixed(2)}%</strong> of median pay (#${bRank} of 51).`;
    } else {
      storyLine = `In <strong>${d.s}</strong>, wages outpaced tuition by <strong>${Math.abs(d.gap).toFixed(2)} pp</strong> — and starting at a 2-year college still saves <strong>${d.sav != null ? fmt$(d.sav) + "/yr" : "—"}</strong>.`;
    }

    verdictBody.innerHTML = `
      <div class="verdict-headline-row">
        <p class="verdict-headline">${storyLine}</p>
        <button class="share-pill" id="copyStateLink" type="button" data-cursor="COPY LINK">
          <span>↗ Share ${d.c} View</span>
        </button>
      </div>
      <div class="verdict-cards">
        <div class="vc-item" data-jump-q="1" data-cursor="SEE Q2">
          <div class="vc-top"><span>Q2 · Growth Race</span><span class="vc-status ${payWon ? "good" : "bad"}">${payWon ? "PAY WON" : "EXCEPTION"}</span></div>
          <div class="vc-val" style="color:${payWon ? "var(--viridian)" : "var(--vermilion)"}">${fmtPP(d.gap)}</div>
          <div class="vc-sub">Tuition ${d.tg >= 0 ? "+" : ""}${d.tg.toFixed(1)}% vs Wages +${d.wg.toFixed(1)}% (2020–25)</div>
        </div>
        <div class="vc-item" data-jump-q="4" data-cursor="SEE Q5">
          <div class="vc-top"><span>Q5 · Median Burden</span><span class="vc-status ${d.bm >= 28 ? "bad" : d.bm <= 16 ? "good" : "warn"}">RANK #${bRank}/51</span></div>
          <div class="vc-val">${fmtPct(d.bm)}</div>
          <div class="vc-sub">4-Yr ${fmt$(d.t4)} ÷ Median Pay ${fmt$(d.wmed)}</div>
        </div>
        <div class="vc-item" data-jump-q="5" data-cursor="SEE Q6">
          <div class="vc-top"><span>Q6 · 2-Yr Lever</span><span class="vc-status ${d.sav >= 6828 ? "good" : "warn"}">${d.sav == null ? "NO 2-YR" : d.sav > 6828 ? "ABOVE MEDIAN" : d.sav === 6828 ? "AT MEDIAN" : "MODEST"}</span></div>
          <div class="vc-val" style="color:var(--viridian)">${d.sav != null ? fmt$(d.sav) + "/yr" : "n/a"}</div>
          <div class="vc-sub">${sav2yr != null ? `2+2 Transfer saves <b>${fmt$(sav2yr)}</b> over 2 yrs` : "No separate public 2-yr figure in CP-5"}</div>
        </div>
        <div class="vc-item" data-jump-q="6" data-cursor="SEE Q7">
          <div class="vc-top"><span>Q7 · 450-Hr Job</span><span class="vc-status ${workOk ? "good" : "bad"}">${workOk ? "COVERED" : "SHORTFALL"}</span></div>
          <div class="vc-val" style="color:${workOk ? "var(--viridian)" : "var(--vermilion)"}">${workOk ? "Covered" : "−" + fmt$(d.sf4)}</div>
          <div class="vc-sub">Needs <b>${d.h4.toFixed(0)} hrs</b> at $${d.hr.toFixed(2)}/hr (450h budget: ${fmt$(d.gb)})</div>
        </div>
      </div>
    `;

    verdictBody.querySelectorAll(".vc-item[data-jump-q]").forEach(card => {
      card.addEventListener("click", () => {
        if (A.selectQ) A.selectQ(parseInt(card.dataset.jumpQ, 10));
        document.getElementById("explorer").scrollIntoView({ behavior: "smooth" });
      });
    });

    const copyBtn = document.getElementById("copyStateLink");
    copyBtn.addEventListener("click", () => {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set("state", d.c);
        if (navigator.clipboard) navigator.clipboard.writeText(u.toString());
        copyBtn.innerHTML = `<span>✓ Copied ${d.c} Link</span>`;
        setTimeout(() => { copyBtn.innerHTML = `<span>↗ Share ${d.c} View</span>`; }, 1800);
      } catch (_) {}
    });
  }

  /* =====================================================================
     2. 4-YEAR DIRECT VS 2+2 TRANSFER PATHWAY COMPARATOR
     ===================================================================== */
  const pathwayCard = document.getElementById("pathwayCard");
  function renderPathway(name) {
    const d = BY_NAME[name] || BY_NAME["Massachusetts"];
    const direct4 = d.t4 * 4;
    const has2 = d.t2 != null && d.sav != null;
    const transfer4 = has2 ? (d.t2 * 2 + d.t4 * 2) : null;
    const save2yr = has2 ? (direct4 - transfer4) : 0;
    const pct2 = has2 ? (d.t2 * 2 / direct4) * 100 : 0;
    const pct4 = has2 ? (d.t4 * 2 / direct4) * 100 : 100;

    pathwayCard.innerHTML = `
      <div class="pathway-head">
        <div>
          <span class="sec-kicker" style="margin-bottom:4px">Playbook Comparison · ${d.s} (${d.c})</span>
          <h3>4-Year Direct vs. 2+2 Transfer Path (Sticker Price)</h3>
          <p style="margin:4px 0 0;font-size:13.5px;color:var(--muted)">Applies Q6’s within-state savings over a full 4-year bachelor’s pathway (2 years public 2-yr + 2 years public 4-yr, assuming full credit transfer).</p>
        </div>
        <span class="dos-badge">${d.c} · 2025–26 Prices</span>
      </div>
      ${has2 ? `
        <div class="pathway-grid">
          <div class="path-bars">
            <div>
              <div class="path-row-top">
                <span>Path A · 4 Years Direct at Public 4-Year</span>
                <span class="mono">${fmt$(direct4)} <small style="color:var(--muted)">(${fmt$(d.t4)} × 4)</small></span>
              </div>
              <div class="path-track">
                <div class="path-seg" style="width:100%;background:var(--navy)">4 × 4-Yr Public = ${fmt$(direct4)}</div>
              </div>
            </div>
            <div>
              <div class="path-row-top">
                <span>Path B · 2 Years Community College + 2 Years 4-Year Transfer</span>
                <span class="mono" style="color:var(--viridian)">${fmt$(transfer4)} <small style="color:var(--muted)">(${fmt$(d.t2)}×2 + ${fmt$(d.t4)}×2)</small></span>
              </div>
              <div class="path-track">
                <div class="path-seg" style="width:${pct2.toFixed(1)}%;background:var(--viridian)">2-Yr × 2</div>
                <div class="path-seg" style="width:${pct4.toFixed(1)}%;background:var(--navy);opacity:.85">4-Yr × 2</div>
              </div>
            </div>
          </div>
          <div class="path-callout">
            <div class="mono" style="font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--viridian);font-weight:700">2-Year Cumulative Saving</div>
            <div class="path-save-big">${fmt$(save2yr)}</div>
            <p style="margin:6px 0 0;font-size:12.5px;color:var(--muted);line-height:1.45">
              Cuts 4-year sticker tuition by <b>${Math.round(save2yr / direct4 * 100)}%</b> in ${d.s} (${fmt$(d.sav)}/yr). <i>Always confirm articulation agreements &amp; grant aid before transferring.</i>
            </p>
          </div>
        </div>
      ` : `
        <p style="margin:0;font-size:14px;color:var(--muted)">
          <b>${d.s}</b> does not report a separate public two-year tuition series in College Board Table CP-5 (4-year direct × 4 = <b>${fmt$(direct4)}</b>). Pick any of the 49 states with both tiers to compare the 2+2 pathway.
        </p>
      `}
    `;
  }
  A.renderPathway = renderPathway;

  function setActiveState(name, opts = {}) {
    if (!BY_NAME[name]) return;
    A.activeState = name;
    const d = BY_NAME[name];
    globalSelect.value = name;
    verdictQuick.querySelectorAll(".vq-chip").forEach(b => b.classList.toggle("active", b.dataset.pick === name));
    dockStateBtn.textContent = d.c;
    renderVerdict(name);
    renderPathway(name);

    // Sync URL without cluttering history
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("state", d.c);
      window.history.replaceState(null, "", u.toString());
    } catch (_) {}

    if (opts.source !== "atlas" && A.focusStateInAtlas) A.focusStateInAtlas(name, false, true);
    if (opts.source !== "sim" && A.loadSimState) A.loadSimState(name, null, true);
    if (A.syncQState) A.syncQState(name);
    if (A.refreshERDDrawer) A.refreshERDDrawer();
  }
  A.setActiveState = setActiveState;

  globalSelect.addEventListener("change", () => setActiveState(globalSelect.value, { source: "verdict" }));
  verdictQuick.addEventListener("click", e => {
    const b = e.target.closest(".vq-chip");
    if (b) setActiveState(b.dataset.pick, { source: "verdict" });
  });

  // 4-Act Story Spine Click Navigation
  document.getElementById("storySpine").addEventListener("click", e => {
    const card = e.target.closest(".act-card");
    if (!card) return;
    document.querySelectorAll("#storySpine .act-card").forEach(c => c.classList.toggle("active", c === card));
    if (card.dataset.q && A.selectQ) A.selectQ(parseInt(card.dataset.q, 10));
    const target = document.querySelector(card.dataset.target);
    if (target) target.scrollIntoView({ behavior: "smooth" });
  });

  // Floating Presentation Companion Dock
  dockStateBtn.addEventListener("click", () => document.getElementById("story").scrollIntoView({ behavior: "smooth" }));
  document.getElementById("storyDock").addEventListener("click", e => {
    const b = e.target.closest(".dock-btn");
    if (b) {
      const t = document.querySelector(b.dataset.jump);
      if (t) t.scrollIntoView({ behavior: "smooth" });
    }
  });

  /* =====================================================================
     3. ARCHITECTURAL INTERACTIVE ERD BLUEPRINT STUDIO (SVG + LINEAGE)
     ===================================================================== */
  const ERD_NODES = [
    {
      id: "raw_four", layer: "raw", hdr: "erd-hdr-raw", x: 16, y: 42, w: 226, h: 120,
      title: "raw_four_c / _2026", sub: "College Board · 4-Yr", rows: "51 × 26",
      cols: [
        { k: "PK", n: "state", t: "STRING" },
        { k: "", n: "yr_2020_21…24_25", t: "FLOAT64" },
        { k: "", n: "yr_2025_26 (51)", t: "FLOAT64" }
      ],
      sql: `-- Source: College Board Table CP-5 (Public 4-Year In-State)\nSELECT state, _2020_21, _2021_22, _2022_23, _2023_24, _2024_25\nFROM ba-777-g3.a03_tuition_wages.raw_four_c\n-- Joined with raw_four_2026 for 2025-26 published rates (n = 51)`,
      note: "Wide-format College Board tables (one column per academic year) covering all 50 states + DC.",
      sampleCols: ["state", "2020–21", "2022–23", "2024–25", "2025–26"],
      sampleFn: d => [[d.s, fmt$(d.t4h[0]), fmt$(d.t4h[2]), fmt$(d.t4h[4]), fmt$(d.t4h[5])]]
    },
    {
      id: "raw_two", layer: "raw", hdr: "erd-hdr-raw", x: 16, y: 182, w: 226, h: 120,
      title: "raw_two_c / _2026", sub: "College Board · 2-Yr", rows: "51 × 26",
      cols: [
        { k: "PK", n: "state", t: "STRING" },
        { k: "", n: "yr_2020_21…24_25", t: "FLOAT64" },
        { k: "", n: "yr_2025_26 (49)", t: "FLOAT64" }
      ],
      sql: `-- Source: College Board Table CP-5 (Public 2-Year In-State)\n-- 49 states with valid 2-year rates (Alaska & DC are NULL)\nSELECT state, _2020_21, _2025_26\nFROM ba-777-g3.a03_tuition_wages.raw_two_c;`,
      note: "Public two-year in-state tuition and required fees; 49 states have published prices (AK & DC excluded from 2-yr tests).",
      sampleCols: ["state", "2020–21", "2022–23", "2024–25", "2025–26"],
      sampleFn: d => [[d.s, fmt$(d.t2h[0]), fmt$(d.t2h[2]), fmt$(d.t2h[4]), fmt$(d.t2h[5])]]
    },
    {
      id: "raw_oews", layer: "raw", hdr: "erd-hdr-raw", x: 16, y: 322, w: 226, h: 142,
      title: "raw_oews_2020…25", sub: "BLS OEWS · 6 files", rows: "223,927",
      cols: [
        { k: "PK", n: "AREA_TITLE", t: "STRING" },
        { k: "PK", n: "OCC_CODE", t: "STRING" },
        { k: "", n: "A_MEAN / A_MEDIAN", t: "NUMERIC" },
        { k: "", n: "H_MEAN", t: "NUMERIC" }
      ],
      sql: `-- Source: BLS OEWS May State Excel Files (state_M2020..M2025_dl.xlsx)\n-- 223,927 total occupation-by-state rows before filtering\nSELECT AREA_TITLE, PRIM_STATE, OCC_CODE, A_MEAN, A_MEDIAN, H_MEAN\nFROM ba-777-g3.a03_tuition_wages.raw_oews_2025\nWHERE OCC_CODE = '00-0000'; -- All Occupations`,
      note: "Six annual BLS state occupation files totaling 223,927 rows; filtered to OCC_CODE = '00-0000' (All Occupations) and cast to numeric.",
      sampleCols: ["AREA_TITLE", "OCC_CODE", "A_MEAN (25)", "A_MEDIAN (25)", "H_MEAN (25)"],
      sampleFn: d => [[d.s, "00-0000", fmt$(d.wm), fmt$(d.wmed), "$" + d.hr.toFixed(2)]]
    },
    {
      id: "tuition_clean", layer: "clean", hdr: "erd-hdr-clean", x: 312, y: 66, w: 228, h: 174,
      title: "tuition_clean", sub: "Unpivoted · 6 yrs", rows: "306 rows",
      cols: [
        { k: "PK", n: "state", t: "STRING" },
        { k: "PK", n: "academic_year", t: "STRING" },
        { k: "FK", n: "start_year", t: "INT64" },
        { k: "", n: "tuition_2yr_current", t: "FLOAT64" },
        { k: "", n: "tuition_4yr_current", t: "FLOAT64" }
      ],
      sql: `-- Unpivoted to 1 row per (state, academic_year) across 2020–2025\n-- 51 places × 6 academic years = 306 rows\nCREATE OR REPLACE TABLE ba-777-g3.a03_tuition_wages.tuition_clean AS\nSELECT state, academic_year, start_year,\n       tuition_2yr_current, tuition_4yr_current\nFROM unpivoted_cp5 WHERE start_year BETWEEN 2020 AND 2025;`,
      note: "Long-format tuition table: 1 row per place-year (51 × 6 = 306 rows). Primary join key: LOWER(TRIM(state)) + start_year.",
      sampleCols: ["state", "academic_year", "start_year", "tuition_2yr", "tuition_4yr"],
      sampleFn: d => [
        [d.s, "2020–21", "2020", fmt$(d.t2h[0]), fmt$(d.t4h[0])],
        [d.s, "2025–26", "2025", fmt$(d.t2), fmt$(d.t4)]
      ]
    },
    {
      id: "wage_clean", layer: "clean", hdr: "erd-hdr-clean", x: 312, y: 274, w: 228, h: 186,
      title: "wage_2020…25_clean", sub: "Filtered · 6 tables", rows: "6 × 51",
      cols: [
        { k: "PK", n: "AREA_TITLE", t: "STRING" },
        { k: "", n: "PRIM_STATE", t: "STRING" },
        { k: "", n: "A_MEAN", t: "FLOAT64" },
        { k: "", n: "A_MEDIAN", t: "FLOAT64" },
        { k: "", n: "H_MEAN", t: "FLOAT64" }
      ],
      sql: `-- 6 validated annual state tables (51 rows each = 306 stacked)\nSELECT 2025 AS start_year, AREA_TITLE, PRIM_STATE,\n       CAST(A_MEAN AS FLOAT64) AS A_MEAN,\n       CAST(A_MEDIAN AS FLOAT64) AS A_MEDIAN,\n       CAST(H_MEAN AS FLOAT64) AS H_MEAN\nFROM raw_oews_2025 WHERE OCC_CODE = '00-0000' AND AREA_TYPE = 2;`,
      note: "One clean table per May release (2020–2025), 51 state+DC rows each. Zero nulls across all 306 state-year wage records.",
      sampleCols: ["AREA_TITLE", "year", "A_MEAN", "A_MEDIAN", "H_MEAN"],
      sampleFn: d => [
        [d.s, "2020", fmt$(d.wmh[0]), fmt$(d.wmedh[0]), "—"],
        [d.s, "2025", fmt$(d.wm), fmt$(d.wmed), "$" + d.hr.toFixed(2)]
      ]
    },
    {
      id: "tuition_and_wages", layer: "join", hdr: "erd-hdr-join", x: 610, y: 146, w: 224, h: 204,
      title: "tuition_and_wages", sub: "BigQuery View", rows: "306 rows",
      cols: [
        { k: "PK", n: "state", t: "STRING" },
        { k: "PK", n: "start_year", t: "INT64" },
        { k: "", n: "tuition_4yr / _2yr", t: "FLOAT64" },
        { k: "", n: "A_MEAN / A_MEDIAN", t: "FLOAT64" },
        { k: "", n: "H_MEAN", t: "FLOAT64" },
        { k: "fx", n: "Q1–Q7 SQL Metrics", t: "DERIVED" }
      ],
      sql: `-- Master 1:1 Analytical Join (306 place-year rows)\nSELECT t.state, t.start_year, t.tuition_2yr_current, t.tuition_4yr_current,\n       w.A_MEAN, w.A_MEDIAN, w.H_MEAN,\n       ROUND(100 * SAFE_DIVIDE(t.tuition_4yr_current, w.A_MEDIAN), 2) AS burden_pct\nFROM tuition_clean t\nJOIN wages_stacked w\n  ON LOWER(TRIM(t.state)) = LOWER(TRIM(w.AREA_TITLE))\n AND t.start_year = w.start_year;`,
      note: "Single source of truth joining tuition_clean 1:1 with stacked wage tables on normalized state + start_year. Powers all BigQuery Q1–Q7 queries.",
      sampleCols: ["state", "yr", "4-Yr", "Median Pay", "Burden"],
      sampleFn: d => [2020, 2021, 2022, 2023, 2024, 2025].map((y, i) => [d.s, String(y), fmt$(d.t4h[i]), fmt$(d.wmedh[i]), fmtPct(100 * d.t4h[i] / d.wmedh[i])])
    },
    {
      id: "college_panel", layer: "tab", hdr: "erd-hdr-tab", x: 902, y: 128, w: 206, h: 240,
      title: "Extract.CollegePanel", sub: "Tableau .hyper", rows: "600 rows",
      cols: [
        { k: "PK", n: "state", t: "STRING" },
        { k: "PK", n: "start_year", t: "INT64" },
        { k: "PK", n: "sector", t: "2yr|4yr" },
        { k: "", n: "tuition / savings", t: "DOUBLE" },
        { k: "", n: "burden / share / gap", t: "DOUBLE" },
        { k: "", n: "hours / shortfall", t: "DOUBLE" },
        { k: "→", n: "4 Dashboards + Web", t: "OUTPUT" }
      ],
      sql: `-- Tableau Extract Grain: 1 row per (state, start_year, sector)\n-- 51 × 6 Four-year (306) + 49 × 6 Two-year (294) = 600 rows\n-- Feeds: 4 Analytical Dashboards + Method Dashboard + 4-Point Storyboard\n--        + This Interactive Web Application (0 mismatches verified)`,
      note: "Reshaped sector-grain Tableau Hyper extract embedded inside A03-Public-Tuition-and-Wages.twbx — verified to 0.00 discrepancy with this web app.",
      sampleCols: ["state", "sector", "tuition", "hours", "shortfall", "savings"],
      sampleFn: d => [
        [d.s, "Four-year", fmt$(d.t4), d.h4.toFixed(1) + "h", fmt$(d.sf4), d.sav != null ? fmt$(d.sav) : "—"],
        [d.s, "Two-year", d.t2 != null ? fmt$(d.t2) : "n/a", d.h2 != null ? d.h2.toFixed(1) + "h" : "—", d.sf2 != null ? fmt$(d.sf2) : "—", "—"]
      ]
    }
  ];

  const ERD_EDGES = [
    { id: "e1", from: "raw_four", to: "tuition_clean", d: "M 242 102 C 276 102, 278 126, 312 126", lbl: "UNPIVOT 1:6", lx: 277, ly: 96, card: "1:N" },
    { id: "e2", from: "raw_two", to: "tuition_clean", d: "M 242 242 C 276 242, 278 196, 312 196", lbl: "UNPIVOT 1:6", lx: 277, ly: 236, card: "1:N" },
    { id: "e3", from: "raw_oews", to: "wage_clean", d: "M 242 392 C 276 392, 278 376, 312 376", lbl: "OCC 00-0000", lx: 277, ly: 368, card: "N:1" },
    { id: "e4", from: "tuition_clean", to: "tuition_and_wages", d: "M 540 156 C 575 156, 575 210, 610 210", lbl: "1:1 JOIN", lx: 575, ly: 168, card: "1:1" },
    { id: "e5", from: "wage_clean", to: "tuition_and_wages", d: "M 540 356 C 575 356, 575 294, 610 294", lbl: "1:1 JOIN", lx: 575, ly: 342, card: "1:1" },
    { id: "e6", from: "tuition_and_wages", to: "college_panel", d: "M 834 248 C 868 248, 868 248, 902 248", lbl: "×2 SECTORS", lx: 868, ly: 232, card: "1:2" }
  ];

  // Question-level lineage rules (which tables, edges, and columns light up!)
  const LINEAGE = {
    all: {
      nodes: ["raw_four", "raw_two", "raw_oews", "tuition_clean", "wage_clean", "tuition_and_wages", "college_panel"],
      edges: ["e1", "e2", "e3", "e4", "e5", "e6"],
      cols: [],
      summary: "Showing full end-to-end architecture across all 10 raw tables, 7 cleaned tables, BigQuery view (306 rows), and Tableau extract (600 rows)."
    },
    q12: {
      nodes: ["raw_four", "raw_two", "raw_oews", "tuition_clean", "wage_clean", "tuition_and_wages", "college_panel"],
      edges: ["e1", "e2", "e3", "e4", "e5", "e6"],
      cols: ["tuition_4yr_current", "tuition_2yr_current", "A_MEAN", "start_year", "burden / share / gap"],
      summary: "Q1–Q2 Lineage: Unpivots 2020–25 tuition (4-yr & 2-yr) and joins A_MEAN (2020 vs 2025) to measure the +$884 gap widening & 5 exception states."
    },
    q34: {
      nodes: ["raw_four", "raw_two", "raw_oews", "tuition_clean", "wage_clean", "tuition_and_wages", "college_panel"],
      edges: ["e1", "e2", "e3", "e4", "e5", "e6"],
      cols: ["tuition_2yr_current", "tuition_4yr_current", "A_MEAN", "start_year", "sector"],
      summary: "Q3–Q4 Lineage: Computes STDDEV_POP across 5 YoY rates (Q3) and 2025–26 sector quartiles/IQR across 100 state-sector observations (Q4)."
    },
    q5: {
      nodes: ["raw_four", "raw_oews", "tuition_clean", "wage_clean", "tuition_and_wages", "college_panel"],
      edges: ["e1", "e3", "e4", "e5", "e6"],
      cols: ["tuition_4yr_current", "A_MEDIAN", "A_MEAN", "burden / share / gap"],
      summary: "Q5 Lineage (Parts A–B): Notice raw_two dims out — Part A pairs 2025 4-yr tuition with A_MEDIAN (PA 34.19% vs DC 9.43%), Part B pairs it with A_MEAN wage groups."
    },
    q67: {
      nodes: ["raw_four", "raw_two", "raw_oews", "tuition_clean", "wage_clean", "tuition_and_wages", "college_panel"],
      edges: ["e1", "e2", "e3", "e4", "e5", "e6"],
      cols: ["tuition_2yr_current", "tuition_4yr_current", "H_MEAN", "tuition / savings", "hours / shortfall"],
      summary: "Q6–Q7 Lineage: Computes in-state 4-yr minus 2-yr savings (CT $12,135; med $6,828) and 450 hrs × H_MEAN work coverage (VT −$3,160 shortfall)."
    }
  };

  const erdCanvasScroll = document.getElementById("erdCanvasScroll");
  const erdInspector = document.getElementById("erdInspector");
  let curLineage = "all";
  let selectedEntity = "tuition_and_wages";
  let hoverEntity = null;

  let erdMounted = false;

  function mountERDSVG() {
    const stageHeaders = [
      { x: 129, t: "01 · RAW INGESTION (10 TABLES)" },
      { x: 426, t: "02 · CLEANED LAYER (7 TABLES)" },
      { x: 722, t: "03 · BIGQUERY JOIN (1:1)" },
      { x: 1005, t: "04 · TABLEAU EXTRACT" }
    ];

    erdCanvasScroll.innerHTML = `
      <svg class="erd-svg-stage" viewBox="0 0 1124 484" role="img" aria-label="Interactive BigQuery to Tableau Entity-Relationship Diagram">
        <defs>
          <marker id="cf-one" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto">
            <line x1="6" y1="1.5" x2="6" y2="10.5" stroke="#41b89e" stroke-width="1.8" />
            <line x1="10" y1="1.5" x2="10" y2="10.5" stroke="#41b89e" stroke-width="1.8" />
          </marker>
          <marker id="cf-many" viewBox="0 0 14 14" refX="12" refY="7" markerWidth="9" markerHeight="9" orient="auto">
            <path d="M 1,7 L 12,2.2 M 1,7 L 12,7 M 1,7 L 12,11.8" stroke="#e86258" stroke-width="1.5" fill="none" />
          </marker>
        </defs>

        ${[277, 575, 868].map(x => `<line x1="${x}" y1="12" x2="${x}" y2="472" stroke="#1b293a" stroke-dasharray="3 5" stroke-width="1" />`).join("")}
        ${stageHeaders.map(h => `<text x="${h.x}" y="22" text-anchor="middle" style="font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;letter-spacing:.1em;fill:#6f8aa8">${h.t}</text>`).join("")}

        ${ERD_EDGES.map(e => {
          const endMark = e.card === "1:1" || e.card === "N:1" ? "url(#cf-one)" : "url(#cf-many)";
          return `
            <path d="${e.d}" class="erd-edge lit" data-edge="${e.id}" marker-end="${endMark}" />
            <path d="${e.d}" class="erd-flow-dash" data-flow="${e.id}" />
            <g data-elbl="${e.id}">
              <rect x="${e.lx - 38}" y="${e.ly - 10}" width="76" height="17" rx="4" class="erd-edge-pill" />
              <text x="${e.lx}" y="${e.ly + 2}" class="erd-edge-txt">${e.lbl}</text>
            </g>
          `;
        }).join("")}

        ${ERD_NODES.map(n => `
          <g class="erd-ent" data-ent="${n.id}">
            <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" class="erd-card-bg" />
            <path d="M ${n.x + 10} ${n.y} H ${n.x + n.w - 10} Q ${n.x + n.w} ${n.y} ${n.x + n.w} ${n.y + 10} V ${n.y + 42} H ${n.x} V ${n.y + 10} Q ${n.x} ${n.y} ${n.x + 10} ${n.y} Z" class="${n.hdr}" />
            <text x="${n.x + 12}" y="${n.y + 19}" class="erd-card-lbl">${n.title}</text>
            <text x="${n.x + 12}" y="${n.y + 34}" class="erd-card-meta">${n.sub}</text>
            <rect x="${n.x + n.w - 64}" y="${n.y + 22}" width="54" height="15" rx="4" fill="rgba(0,0,0,0.4)" />
            <text x="${n.x + n.w - 37}" y="${n.y + 33}" text-anchor="middle" style="font-family:'JetBrains Mono',monospace;font-size:8.6px;font-weight:700;fill:#79f2d0">${n.rows}</text>
            ${n.cols.map((c, idx) => {
              const cy = n.y + 62 + idx * 21;
              const kCol = c.k === "PK" ? "#f2c464" : c.k === "FK" ? "#79f2d0" : c.k === "fx" ? "#ff9c94" : "#5e7794";
              return `
                <line x1="${n.x + 10}" y1="${cy - 13}" x2="${n.x + n.w - 10}" y2="${cy - 13}" stroke="rgba(255,255,255,0.05)" />
                <text x="${n.x + 12}" y="${cy}" style="font-family:'JetBrains Mono',monospace;font-size:8.8px;font-weight:700;fill:${kCol}">${c.k || "·"}</text>
                <text x="${n.x + 30}" y="${cy}" class="erd-col-name" data-col="${c.n}">${c.n}</text>
                <text x="${n.x + n.w - 10}" y="${cy}" class="erd-col-type">${c.t}</text>
              `;
            }).join("")}
          </g>
        `).join("")}
      </svg>
    `;

    erdCanvasScroll.querySelectorAll(".erd-ent").forEach(g => {
      g.addEventListener("pointerenter", () => { hoverEntity = g.dataset.ent; updateERDClasses(); });
      g.addEventListener("pointerleave", () => { hoverEntity = null; updateERDClasses(); });
      g.addEventListener("click", () => { selectedEntity = g.dataset.ent; updateERDClasses(); renderERDDrawer(); });
    });
    erdMounted = true;
  }

  function updateERDClasses() {
    if (!erdMounted) mountERDSVG();
    const lin = LINEAGE[curLineage];
    let litNodes = new Set(lin.nodes);
    let litEdges = new Set(lin.edges);
    if (hoverEntity) {
      litNodes = new Set([hoverEntity]);
      litEdges = new Set();
      ERD_EDGES.forEach(e => {
        if (e.from === hoverEntity || e.to === hoverEntity) {
          litEdges.add(e.id);
          litNodes.add(e.from);
          litNodes.add(e.to);
        }
      });
    }
    const hot = curLineage !== "all" || Boolean(hoverEntity);

    erdCanvasScroll.querySelectorAll(".erd-ent").forEach(g => {
      const id = g.dataset.ent;
      const isLit = litNodes.has(id);
      g.classList.toggle("dim", !isLit);
      g.classList.toggle("sel", selectedEntity === id);
      g.classList.toggle("lit", isLit && hot && selectedEntity !== id);
    });
    erdCanvasScroll.querySelectorAll("[data-edge]").forEach(p => {
      const isLit = litEdges.has(p.dataset.edge);
      p.classList.toggle("dim", !isLit);
      p.classList.toggle("lit", isLit && !hot);
      p.classList.toggle("lit-hot", isLit && hot);
    });
    erdCanvasScroll.querySelectorAll("[data-flow]").forEach(p => {
      const isLit = litEdges.has(p.dataset.flow);
      p.classList.toggle("dim", !isLit);
      p.classList.toggle("hot", hot);
    });
    erdCanvasScroll.querySelectorAll("[data-elbl]").forEach(g => {
      g.setAttribute("opacity", litEdges.has(g.dataset.elbl) ? "1" : "0.2");
    });
    erdCanvasScroll.querySelectorAll("[data-col]").forEach(t => {
      t.classList.toggle("erd-col-hi", lin.cols.includes(t.dataset.col));
    });
  }

  function renderERDSVG() { updateERDClasses(); }

  function renderERDDrawer() {
    const node = ERD_NODES.find(n => n.id === selectedEntity) || ERD_NODES[5];
    const d = BY_NAME[A.activeState] || BY_NAME["Massachusetts"];
    const lin = LINEAGE[curLineage];
    const rows = node.sampleFn(d);

    erdInspector.innerHTML = `
      <div class="erd-insp-head">
        <div style="flex:1 1 520px;min-width:0">
          <span class="mono" style="font-size:10.5px;color:#f2c464;letter-spacing:.08em;text-transform:uppercase">INSPECTING ENTITY · ${node.sub}</span>
          <div style="font-size:16px;font-weight:700;color:#fff;margin-top:2px">${node.title} <span style="font-family:var(--font-mono);font-size:12px;color:#79f2d0;margin-left:8px">(${node.rows})</span></div>
          <div style="font-size:12.5px;color:#9ab0c4;margin-top:3px">${node.note}</div>
        </div>
        <div style="flex:0 1 440px;max-width:460px;font-family:var(--font-mono);font-size:11px;padding:6px 10px;border-radius:6px;background:rgba(121,242,208,0.08);border:1px solid rgba(121,242,208,0.35);color:#79f2d0">
          ${lin.summary}
        </div>
      </div>
      <div class="erd-drawer-grid">
        <div>
          <div class="mono" style="font-size:10.5px;color:#7f95ae;margin-bottom:7px;text-transform:uppercase">Live Row Preview for Your Selected State: <b style="color:#f2c464">${d.s} (${d.c})</b></div>
          <div style="overflow-x:auto">
            <table class="erd-insp-table">
              <thead><tr>${node.sampleCols.map(c => `<th>${c}</th>`).join("")}</tr></thead>
              <tbody>${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
        <div>
          <div class="mono" style="font-size:10.5px;color:#7f95ae;margin-bottom:7px;text-transform:uppercase">BigQuery / Extract Transform Logic</div>
          <pre class="erd-sql-code">${node.sql}</pre>
        </div>
      </div>
    `;
  }

  A.refreshERDDrawer = renderERDDrawer;

  document.getElementById("erdLineagePills").addEventListener("click", e => {
    const b = e.target.closest(".erd-lpill");
    if (!b) return;
    document.querySelectorAll("#erdLineagePills .erd-lpill").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
    curLineage = b.dataset.lin;
    renderERDSVG();
    renderERDDrawer();
  });

  // Boot everything in sync!
  setActiveState(A.activeState, { source: "init" });
  renderERDSVG();
  renderERDDrawer();
})();
