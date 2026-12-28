// Picks the lowest US tax among: (B) foreign tax credit only, (A) foreign earned
// income exclusion only, (C) exclusion plus the credit on the income left over.
// Pure ES module. Tie order: B, then A, then C (the fewest elections wins).
//
// A joint return with W-2 pay for both spouses goes through optimizeCouple (below): the exclusion (Form 2555)
// is taken or not for each spouse on his or her own Form 2555, and one joint foreign tax credit (one Form 1116)
// is worked out on whatever is left. Ways compared: nobody excludes, you, your spouse, both.
//
// input: { ret, feie, israeliTax, ftcCarryover }
//   ret   = computeReturn input without excludedForeignEarnedIncome and foreignTaxCredit
//   feie  = computeForm2555 input (its wages must be the W-2 wages in ret)
//   israeliTax = Israeli tax on the foreign wages in US dollars (0 when none)
//   ftcCarryover = unused general category foreign taxes from other years (0 when none)
//   couple only: youWages (your own W-2 pay; ret.wages is the pay of both), spouse = { feie, wages, israeliTax,
//   residencyUnclear, housingSharedBothAbroad } (feie as above for the spouse; both feie objects carry their own
//   claimHousing, so housing is claimed on one Form 2555 only)

import { computeReturn, wholeDollars } from './federal.js';
import { computeForm2555 } from './feie.js';
import { computeForm1116 } from './ftc.js';

const ORDER = ['B', 'A', 'C'];
// Option names and the explanation sentences are strings-file keys (option.<id>, option.couple.<id>, explain.*).

// The highest net wins; the first in the list keeps a tie, unless its total can lack the alternative minimum
// tax (Form 6251 not worked out) and an equal one is complete.
export const lacksAmt = (o) => o.result.flags.some((f) => f.code.startsWith('AMT_NOT_COMPUTED'));

function best(options) {
  let winner = options[0];
  for (const o of options) if (o.net > winner.net || (o.net === winner.net && lacksAmt(winner) && !lacksAmt(o))) winner = o;
  return winner;
}

function runOption(id, input, figures, f, foreignWages) {
  const base = { ...input.ret, foreignTaxCredit: 0 };
  const exclude = id !== 'B';
  base.excludedForeignEarnedIncome = exclude ? f.excludedForeignEarnedIncome : 0;
  base.foreignIncomeExclusionForMagi = exclude ? incomeExclusionForMagi(f) : 0;
  const first = computeReturn(base, figures);
  let form1116 = null;
  let final = first;
  if (id !== 'A' && (input.israeliTax > 0 || input.ftcCarryover > 0)) {
    const ctx = {
      foreignWages,
      excluded: base.excludedForeignEarnedIncome,
      grossIncomeAllSources: (input.ret.wages || 0) + (input.ret.taxableInterest || 0),
      foreignTax: input.israeliTax,
      carryover: input.ftcCarryover
    };
    form1116 = computeForm1116(first, ctx);
    final = computeReturn({ ...base, foreignTaxCredit: form1116.credit, amtForeignTax: ctx }, figures);
  }
  const net = final.lines['33'] - final.lines['24c'];
  return { id, labelKey: 'option.' + id, available: true, net, refund: final.lines['35a'], owed: final.lines['37'],
    totalTax: final.lines['24c'], credit: form1116 ? form1116.credit : 0,
    carryoverOut: form1116 ? form1116.carryoverOut : (input.ftcCarryover || 0),
    additionalChildTaxCreditAllowed: !exclude, form2555: exclude ? f : null, form1116, result: final };
}

function checkAmount(v, name) {
  if (v === undefined || v === null) return 0;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(name + ' must be a number');
  if (v < 0) throw new RangeError(name + ' cannot be negative');
  return v;
}


function whole(n) {
  return Math.floor(n + 0.5);
}

// Form 2555 line 42 less the part of line 44 that belongs to it (line 43 = lines 36 + 42): the amount Form 8960 adds
// back to MAGI. The housing exclusion (line 36) is not added back.
function incomeExclusionForMagi(f) {
  const l = f.lines || {};
  const all = l['43'] || 0;
  if (all <= 0) return 0;
  return Math.max(0, (l['42'] || 0) - whole(((l['44'] || 0) * (l['42'] || 0)) / all));
}

function coupleOption(id, input, figures, fY, fS, fwY, fwS) {
  const exY = id === 'Y' || id === 'YS';
  const exS = id === 'S' || id === 'YS';
  const eY = exY ? fY.excludedForeignEarnedIncome : 0;
  const eS = exS ? fS.excludedForeignEarnedIncome : 0;
  // Each Form 2555 is in whole dollars, so two rounded amounts can add up to $1 more than the joint pay. A line that
  // adds two amounts rounds only the total (docs/tax-rules-2026.md 4.1a), so that extra $1 is dropped.
  // A larger difference is a wrong input and keeps its INPUT_INVALID flag.
  const jointPay = wholeDollars(input.ret.wages, 'wages');
  const joint = (a, b) => (a + b === jointPay + 1 ? jointPay : a + b);
  const excluded = joint(eY, eS);
  const base = { ...input.ret, foreignTaxCredit: 0, excludedForeignEarnedIncome: excluded,
    foreignIncomeExclusionForMagi: joint(exY ? incomeExclusionForMagi(fY) : 0, exS ? incomeExclusionForMagi(fS) : 0),
    spouseStatusUnclearForNiit: !!input.spouse.residencyUnclear,
    spouseStatusKnownUsForNiit: !!input.spouse.statusKnownUs };
  const first = computeReturn(base, figures);
  const taxY = input.israeliTax;
  const taxS = input.spouse.israeliTax;
  let form1116 = null;
  let final = first;
  if (taxY + taxS > 0 || input.ftcCarryover > 0) {
    // One joint Form 1116. Line 12 (foreign tax on excluded pay) is worked out for each spouse on his or her own pay.
    const allocable = (eY > 0 && fwY > 0 ? whole((taxY * eY) / fwY) : 0) + (eS > 0 && fwS > 0 ? whole((taxS * eS) / fwS) : 0);
    const ctx = {
      foreignWages: joint(fwY, fwS),
      excluded,
      grossIncomeAllSources: (input.ret.wages || 0) + (input.ret.taxableInterest || 0),
      foreignTax: taxY + taxS,
      carryover: input.ftcCarryover,
      taxAllocableToExcluded: allocable
    };
    form1116 = computeForm1116(first, ctx);
    final = computeReturn({ ...base, foreignTaxCredit: form1116.credit, amtForeignTax: ctx }, figures);
  }
  for (const code of ['SPOUSE_RESIDENCY_UNCLEAR', 'HOUSING_SHARED_NOT_SPLIT']) {
    const on = code === 'SPOUSE_RESIDENCY_UNCLEAR' ? input.spouse.residencyUnclear : input.spouse.housingSharedBothAbroad;
    if (on && !final.flags.some((f) => f.code === code)) final.flags.push({ code, level: 'review' });
  }
  if (form1116 && !final.flags.some((f) => f.code === 'JOINT_FORM_1116_ESTIMATED')) {
    final.flags.push({ code: 'JOINT_FORM_1116_ESTIMATED', level: 'estimated' });
  }
  final.needsReview = final.flags.some((f) => f.level === 'review');
  const net = final.lines['33'] - final.lines['24c'];
  return { id, labelKey: 'option.couple.' + id, available: true, net, refund: final.lines['35a'], owed: final.lines['37'],
    totalTax: final.lines['24c'], credit: form1116 ? form1116.credit : 0,
    carryoverOut: form1116 ? form1116.carryoverOut : (input.ftcCarryover || 0),
    additionalChildTaxCreditAllowed: eY + eS === 0, form2555: exY ? fY : null, spouseForm2555: exS ? fS : null, form1116, result: final };
}

function optimizeCouple(input, figures) {
  const sp = { ...input.spouse, israeliTax: checkAmount(input.spouse.israeliTax, 'spouse israeliTax') };
  input = { ...input, spouse: sp };
  const fY = computeForm2555({ ...input.feie, wages: input.youWages }, figures);
  const fS = computeForm2555({ ...sp.feie, wages: sp.wages }, figures);
  const fwY = fY.qualified ? fY.foreignEarnedIncome : fY.foreignWagesBeforeTests;
  const fwS = fS.qualified ? fS.foreignEarnedIncome : fS.foreignWagesBeforeTests;
  const options = ['B', 'Y', 'S', 'YS'].map((id) => {
    const needY = id === 'Y' || id === 'YS';
    const needS = id === 'S' || id === 'YS';
    if ((needY && !fY.qualified) || (needS && !fS.qualified)) {
      return { id, labelKey: 'option.couple.' + id, available: false, reasonKey: needY && !fY.qualified ? 'reason.testsNotMetYou' : 'reason.testsNotMetSpouse', net: null };
    }
    return coupleOption(id, input, figures, fY, fS, fwY, fwS);
  });
  const usable = options.filter((o) => o.available);
  const winner = best(usable);
  const explanation = [];
  explanation.push({ key: winner.net >= 0 ? 'explain.bestRefund' : 'explain.bestOwe', params: { label: winner.labelKey, amount: Math.abs(winner.net) } });
  for (const o of usable) {
    if (o.id !== winner.id) explanation.push({ key: 'explain.worse', params: { label: o.labelKey, amount: Math.abs(winner.net - o.net) } });
  }
  explanation.push({ key: 'explain.coupleForms' });
  if (winner.id !== 'B') {
    explanation.push({ key: 'explain.revokeCouple' });
  }
  if (winner.id === 'B' && winner.carryoverOut > 0) {
    explanation.push({ key: 'explain.carryover', params: { amount: winner.carryoverOut } });
  }
  if (winner.id === 'B' && usable.length > 1) {
    explanation.push({ key: 'explain.actcCouple' });
  }
  return { winner: winner.id, options, explanation, qualification: fY, spouseQualification: fS };
}

export function optimize(rawInput, figures) {
  if (rawInput.spouse) return optimizeCouple({ ...rawInput, israeliTax: checkAmount(rawInput.israeliTax, 'israeliTax'),
    ftcCarryover: checkAmount(rawInput.ftcCarryover, 'ftcCarryover') }, figures);
  const input = { ...rawInput, israeliTax: checkAmount(rawInput.israeliTax, 'israeliTax'),
    ftcCarryover: checkAmount(rawInput.ftcCarryover, 'ftcCarryover') };
  const f = computeForm2555({ ...input.feie, wages: input.ret.wages }, figures);
  const foreignWages = f.qualified ? f.foreignEarnedIncome : f.foreignWagesBeforeTests;
  const options = ORDER.map((id) => {
    if (id !== 'B' && !f.qualified) {
      return { id, labelKey: 'option.' + id, available: false, reasonKey: 'reason.testsNotMet', net: null };
    }
    return runOption(id, input, figures, f, foreignWages);
  });
  const usable = options.filter((o) => o.available);
  const winner = best(usable);
  const explanation = [];
  explanation.push({ key: winner.net >= 0 ? 'explain.bestRefund' : 'explain.bestOwe', params: { label: winner.labelKey, amount: Math.abs(winner.net) } });
  for (const o of usable) {
    if (o.id !== winner.id) explanation.push({ key: 'explain.worse', params: { label: o.labelKey, amount: Math.abs(winner.net - o.net) } });
  }
  if (winner.id !== 'B' && usable.some((o) => o.id === 'B')) {
    explanation.push({ key: 'explain.revoke' });
  }
  if (winner.id === 'B' && winner.carryoverOut > 0) {
    explanation.push({ key: 'explain.carryover', params: { amount: winner.carryoverOut } });
  }
  if (usable.some((o) => o.id !== 'B' && o.net !== null) && winner.id === 'B') {
    explanation.push({ key: 'explain.actc' });
  }
  return { winner: winner.id, options, explanation, qualification: f };
}
