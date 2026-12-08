const states = require("./states_51.json");

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0
});
const money = value => dollars.format(value);
const count = 6;
const q1Rows = Array.from({ length: count }, (_, i) => {
  const average = key => {
    const values = states.map(state => state[key][i]).filter(Number.isFinite);
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  };
  const fourYear = average("t4h");
  const twoYear = average("t2h");
  return {
    year: `20${20 + i}–${21 + i}`,
    fourYear,
    twoYear,
    gap: fourYear - twoYear
  };
});

function stateByName(name) {
  if (typeof name !== "string") return undefined;
  return states.find(state => state.s === name || state.c === name);
}

function explainQ1(question, { section, activeQuestion, view }, history) {
  const text = question.toLowerCase();
  const amountMatches = [...text.matchAll(/\$\s*([\d,]+)|\b([1-9]\d?,\d{3}|[1-9]\d{3,4})\b/g)]
    .map(match => Number((match[1] ?? match[2]).replaceAll(",", "")));
  const gapRow = q1Rows.find(row => amountMatches.includes(row.gap));
  const explicitQ1 = /\bq\s*1\b|tuition trends|(?:tier|four.year)\s+gap|學費差距/i.test(text);
  const q1OnScreen = activeQuestion === "Q1" || section === "findings";
  const stateQuestion = /(?:for|about|mean in|mean for)\s+(?:my|this|the selected)\s+state|(?:my|this|the selected)\s+state(?:'s)?\s+(?:gap|tuition|price)|我選的州|我的州/.test(text);
  const previousGap = history.at(-1)?.concept === "q1-gap";
  const asksMeaning = /\b(what is|mean|means|meaning|represent|stands for|explain|calculated|calculate|computed|compute|come from|gap|difference)\b|意思|代表|怎麼算|差距/i.test(text);
  const otherTopic = /\bq\s*[2-8]\b|\b(colab|notebook|sql|inflation|adjusted|percentage|percent|predict|income|simulator|scholarship)\b|補助|通膨|百分比|筆記本/i.test(text);
  if (otherTopic || amountMatches.length > 1) return null;

  if (previousGap && stateQuestion && !amountMatches.length && !explicitQ1) {
    const overlay = stateByName(view.q1Overlay);
    return {
      answer: `The Q1 tier gap compares the two national averages. It does not change when you select a state. The dashed overlay shows ${overlay ? `${overlay.s}’s` : "the selected state’s"} four-year tuition; hover a year to see it alongside the national figures.`,
      concept: "q1-gap"
    };
  }

  const refersToGap = /\b(gap|difference)\b|差距/.test(text);
  if (!asksMeaning || (!gapRow && (amountMatches.length || !refersToGap))
    || (!gapRow && !explicitQ1 && !q1OnScreen && !previousGap)) return null;
  if (gapRow && !explicitQ1 && !q1OnScreen && !previousGap && section && section !== "overview") return null;

  const namedYear = q1Rows.find(row => {
    const [first, last] = row.year.split("–");
    return new RegExp(`\\b${first}[-–/](?:20)?${last}\\b`).test(text);
  });
  if ((stateQuestion && !gapRow) || (gapRow && namedYear && gapRow !== namedYear)) return null;
  const shownYear = section === "findings" && Number.isInteger(view.yearIndex) ? q1Rows[view.yearIndex] : undefined;
  const row = gapRow ?? namedYear ?? shownYear ?? q1Rows.at(-1);
  const first = q1Rows[0];
  const change = row === first ? ""
    : `\n\nThe gap was ${money(first.gap)} in ${first.year}, so it widened by ${money(row.gap - first.gap)} by ${row.year}.`;
  return {
    answer: `${money(row.gap)} is the ${row.year} gap between the two national averages for one year of published in-state tuition and required fees: ${money(row.fourYear)} at public four-year colleges minus ${money(row.twoYear)} at public two-year colleges.\n\nIt is a price difference, not the tuition bill for either sector. The site averages 51 places for four-year colleges and 49 for two-year colleges; the dashed state overlay is separate.${change}\n\nIn Q1, hover ${row.year} to see both averages and the Tier Gap together.`,
    concept: "q1-gap"
  };
}

function chartEvidence(section, questionId, view, question) {
  const activeState = stateByName(view.state);
  const mentionedStates = states.filter(state => question.toLowerCase().includes(state.s.toLowerCase())
    || new RegExp(`\\b${state.c}\\b`).test(question));
  const overlay = stateByName(view.q1Overlay);
  const requestedStates = [...new Set([...mentionedStates, activeState, overlay].filter(Boolean))].slice(0, 5);
  return {
    q1NationalAverages: q1Rows,
    q1Averaging: "Published in-state tuition and required fees; 51 equal-weighted places for four-year; 49 for two-year. Gap is four-year minus two-year. The optional state overlay only shows that state's four-year history.",
    page: {
      selectedState: activeState?.s,
      q1Overlay: questionId === "Q1" ? overlay?.s ?? "None (US averages only)" : undefined,
      findingsYear: section === "findings" && Number.isInteger(view.yearIndex) ? q1Rows[view.yearIndex]?.year : undefined,
      controls: Array.isArray(view.controls) ? view.controls.slice(0, 8).filter(x => typeof x === "string").map(x => x.slice(0, 100)) : undefined,
      results: Array.isArray(view.results) ? view.results.slice(0, 5).filter(x => typeof x === "string").map(x => x.slice(0, 100)) : undefined
    },
    stateFacts: requestedStates.map(row => ({
      state: row.s,
      code: row.c,
      annualFourYearTuition: row.t4,
      annualTwoYearTuition: row.t2,
      annualMedianPay: row.wmed,
      medianPayBurdenPct: row.bm,
      fourYearTuitionGrowthPct: row.tg,
      meanWageGrowthPct: row.wg,
      growthGapPercentagePoints: row.gap,
      firstYearSavings: row.sav,
      meanHourlyWage: row.hr,
      fourYearHoursNeeded: row.h4,
      twoYearHoursNeeded: row.h2
    }))
  };
}

module.exports = { explainQ1, chartEvidence };
