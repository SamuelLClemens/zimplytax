// Form 2555 words and dates that come from the interview answers (audit finding F2): the country of
// citizenship (line 7), the US trips (line 14 for the residence test, line 18 for the presence test), the
// 12-month period (line 16) and the principal country (line 17). Pure: no DOM, storage or network.
// What the answers do not hold stays blank and is named on the forms screen.

const TRIP_ROWS_14 = 8;
const TRIP_ROWS_18 = 4;
const NONE_SENTENCE = "Physically present in a foreign country or countries for the entire 12-month period.";

// "2026-03-02" to "03/02/2026".
export function mdy(iso) {
  const [y, m, d] = String(iso).split("-");
  return m + "/" + d + "/" + y;
}

// Sorted ISO dates to runs of consecutive days: [{ from, to }].
export function usTrips(days) {
  const list = [...new Set(Array.isArray(days) ? days : [])].sort();
  const runs = [];
  for (const iso of list) {
    const last = runs[runs.length - 1];
    if (last && Date.UTC(...ymd(iso)) - Date.UTC(...ymd(last.to)) === 86400000) last.to = iso;
    else runs.push({ from: iso, to: iso });
  }
  return runs;
}

function ymd(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return [y, m - 1, d];
}

// info: { test: "bfr" | "ppt" | other, citizenship, days: [ISO dates in the US], year }.
// Returns { key: text } for the map's "strings" (keys: "7", "14.<row>.<col>", "16.from", "16.through",
// "17", "18.<row>.<col>" with col a, b or c).
export function part23Texts(info) {
  const out = {};
  if (!info || typeof info !== "object") return out;
  if (info.citizenship === "citizen") out["7"] = "United States";
  // Chosen 12 months: only the US days inside them are trips of that period. Days outside the year have no dates here.
  const inRange = (iso) => !info.periodStart || (iso >= info.periodStart && iso <= info.periodEnd);
  const trips = usTrips((Array.isArray(info.days) ? info.days : []).filter(inRange));
  if (info.test === "bfr") {
    trips.slice(0, TRIP_ROWS_14).forEach((t, i) => {
      out["14." + (i + 1) + ".a"] = mdy(t.from);
      out["14." + (i + 1) + ".b"] = mdy(t.to);
    });
  } else if (info.test === "ppt") {
    const year = info.year;
    out["16.from"] = mdy(info.periodStart || year + "-01-01");
    out["16.through"] = mdy(info.periodEnd || year + "-12-31");
    out["17"] = "Israel";
    if (trips.length === 0 && !(info.outsideUsDays > 0)) out["18.1.a"] = NONE_SENTENCE;
    trips.slice(0, TRIP_ROWS_18).forEach((t, i) => {
      out["18." + (i + 1) + ".a"] = "United States";
      out["18." + (i + 1) + ".b"] = mdy(t.from);
      out["18." + (i + 1) + ".c"] = mdy(t.to);
    });
  }
  return out;
}
