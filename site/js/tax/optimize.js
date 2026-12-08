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

import { computeReturn } from './federal.js';
import { computeForm2555 } from './feie.js';
import { computeForm1116 } from './ftc.js';

const ORDER = ['B', 'A', 'C'];
const LABEL = {
  B: 'Foreign tax credit only (no exclusion)',
  A: 'Foreign earned income exclusion only',
  C: 'Exclusion plus foreign tax credit on the rest'
};

function money(n) {
  return '$' + Math.abs(n).toLocaleString('en-US');
}

function runOption(id, input, figures, f, foreignWages) {
  const base = { ...input.ret, foreignTaxCredit: 0 };
  const exclude = id !== 'B';
  base.excludedForeignEarnedIncome = exclude ? f.excludedForeignEarnedIncome : 0;
  const first = computeReturn(base, figures);
  let form1116 = null;
  let final = first;
  if (id !== 'A' && (input.israeliTax > 0 || input.ftcCarryover > 0)) {
    form1116 = computeForm1116(first, {
      foreignWages,
      excluded: base.excludedForeignEarnedIncome,
      grossIncomeAllSources: (input.ret.wages || 0) + (input.ret.taxableInterest || 0),
      foreignTax: input.israeliTax,
      carryover: input.ftcCarryover
    });
    final = computeReturn({ ...base, foreignTaxCredit: form1116.credit }, figures);
  }
  const net = final.lines['33'] - final.lines['24c'];
  return { id, label: LABEL[id], available: true, net, refund: final.lines['35a'], owed: final.lines['37'],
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

const COUPLE_LABEL = {
  B: 'Foreign tax credit only (no exclusion for either of you)',
  Y: 'Exclusion for you, foreign tax credit on the rest',
  S: 'Exclusion for your spouse, foreign tax credit on the rest',
  YS: 'Exclusion for both of you, foreign tax credit on the rest'
};
const COUPLE_FLAG_TEXT = {
  SPOUSE_RESIDENCY_UNCLEAR: 'Your spouse is neither a US citizen nor a green card holder (or you are not sure). I did not guess whether your spouse can use the exclusion, so only the foreign tax credit was tried for your spouse. Ask a tax professional about your spouse\'s status before filing.',
  HOUSING_SHARED_NOT_SPLIT: 'You both live and work abroad in the same home. The housing costs are counted on one Form 2555 only, as you chose. I did not work out whether sharing them between the two forms would lower your tax. Ask a tax professional.'
};

function whole(n) {
  return Math.floor(n + 0.5);
}

function coupleOption(id, input, figures, fY, fS, fwY, fwS) {
  const exY = id === 'Y' || id === 'YS';
  const exS = id === 'S' || id === 'YS';
  const eY = exY ? fY.excludedForeignEarnedIncome : 0;
  const eS = exS ? fS.excludedForeignEarnedIncome : 0;
  const base = { ...input.ret, foreignTaxCredit: 0, excludedForeignEarnedIncome: eY + eS };
  const first = computeReturn(base, figures);
  const taxY = input.israeliTax;
  const taxS = input.spouse.israeliTax;
  let form1116 = null;
  let final = first;
  if (taxY + taxS > 0 || input.ftcCarryover > 0) {
    // One joint Form 1116. Line 12 (foreign tax on excluded pay) is worked out for each spouse on his or her own pay.
    const allocable = (eY > 0 && fwY > 0 ? whole((taxY * eY) / fwY) : 0) + (eS > 0 && fwS > 0 ? whole((taxS * eS) / fwS) : 0);
    form1116 = computeForm1116(first, {
      foreignWages: fwY + fwS,
      excluded: eY + eS,
      grossIncomeAllSources: (input.ret.wages || 0) + (input.ret.taxableInterest || 0),
      foreignTax: taxY + taxS,
      carryover: input.ftcCarryover,
      taxAllocableToExcluded: allocable
    });
    final = computeReturn({ ...base, foreignTaxCredit: form1116.credit }, figures);
  }
  for (const code of ['SPOUSE_RESIDENCY_UNCLEAR', 'HOUSING_SHARED_NOT_SPLIT']) {
    const on = code === 'SPOUSE_RESIDENCY_UNCLEAR' ? input.spouse.residencyUnclear : input.spouse.housingSharedBothAbroad;
    if (on && !final.flags.some((f) => f.code === code)) final.flags.push({ code, level: 'review', message: COUPLE_FLAG_TEXT[code] });
  }
  if (form1116 && !final.flags.some((f) => f.code === 'JOINT_FORM_1116_ESTIMATED')) {
    final.flags.push({ code: 'JOINT_FORM_1116_ESTIMATED', level: 'estimated', message: 'ESTIMATED: for a married couple I work out one foreign tax credit on one Form 1116 that adds both of your foreign pay and taxes. I found fewer than three IRS documents that say so in plain words, so this is marked estimated. Check it against the Form 1116 instructions.' });
  }
  final.needsReview = final.flags.some((f) => f.level === 'review');
  const net = final.lines['33'] - final.lines['24c'];
  return { id, label: COUPLE_LABEL[id], available: true, net, refund: final.lines['35a'], owed: final.lines['37'],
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
      return { id, label: COUPLE_LABEL[id], available: false, reason: 'The exclusion tests are not met for ' + (needY && !fY.qualified ? 'you' : 'your spouse') + '.', net: null };
    }
    return coupleOption(id, input, figures, fY, fS, fwY, fwS);
  });
  const usable = options.filter((o) => o.available);
  let winner = usable[0];
  for (const o of usable) if (o.net > winner.net) winner = o;
  const explanation = [];
  explanation.push('Best choice: ' + winner.label + '. ' + (winner.net >= 0
    ? 'It leaves a refund of ' + money(winner.net) + ' (before any amount you already owe elsewhere).'
    : 'It leaves ' + money(winner.net) + ' to pay.'));
  for (const o of usable) {
    if (o.id !== winner.id) explanation.push(o.label + ' would be ' + money(winner.net - o.net) + ' worse.');
  }
  explanation.push('Each of you works out the exclusion on your own Form 2555. The foreign tax credit is one credit for the two of you, on one Form 1116.');
  if (winner.id !== 'B') {
    explanation.push('The exclusion stays in effect for later years until it is revoked, for each of you who takes it, and after a revocation that person cannot use it again for 5 years without IRS approval.');
  }
  if (winner.id === 'B' && winner.carryoverOut > 0) {
    explanation.push('Unused foreign tax of ' + money(winner.carryoverOut) + ' can be carried forward 10 years (and back 1).');
  }
  if (winner.id === 'B' && usable.length > 1) {
    explanation.push('With the credit you may still claim the refundable additional child tax credit; with an exclusion you cannot.');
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
      return { id, label: LABEL[id], available: false, reason: 'The exclusion tests are not met.', net: null };
    }
    return runOption(id, input, figures, f, foreignWages);
  });
  const usable = options.filter((o) => o.available);
  let winner = usable[0];
  for (const o of usable) if (o.net > winner.net) winner = o;
  const explanation = [];
  explanation.push('Best choice: ' + winner.label + '. ' + (winner.net >= 0
    ? 'It leaves a refund of ' + money(winner.net) + ' (before any amount you already owe elsewhere).'
    : 'It leaves ' + money(winner.net) + ' to pay.'));
  for (const o of usable) {
    if (o.id !== winner.id) explanation.push(o.label + ' would be ' + money(winner.net - o.net) + ' worse.');
  }
  if (winner.id !== 'B' && usable.some((o) => o.id === 'B')) {
    explanation.push('The exclusion stays in effect for later years until you revoke it, and after a revocation you cannot use it again for 5 years without IRS approval.');
  }
  if (winner.id === 'B' && winner.carryoverOut > 0) {
    explanation.push('Unused foreign tax of ' + money(winner.carryoverOut) + ' can be carried forward 10 years (and back 1).');
  }
  if (usable.some((o) => o.id !== 'B' && o.net !== null) && winner.id === 'B') {
    explanation.push('With the credit you may still claim the refundable additional child tax credit; with the exclusion you cannot.');
  }
  return { winner: winner.id, options, explanation, qualification: f };
}
