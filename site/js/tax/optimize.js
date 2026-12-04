// Picks the lowest US tax among: (B) foreign tax credit only, (A) foreign earned
// income exclusion only, (C) exclusion plus the credit on the income left over.
// Pure ES module. Tie order: B, then A, then C (the fewest elections wins).
//
// input: { ret, feie, israeliTax, ftcCarryover }
//   ret   = computeReturn input without excludedForeignEarnedIncome and foreignTaxCredit
//   feie  = computeForm2555 input (its wages must be the W-2 wages in ret)
//   israeliTax = Israeli tax on the foreign wages in US dollars (0 when none)
//   ftcCarryover = unused general category foreign taxes from other years (0 when none)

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

export function optimize(rawInput, figures) {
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
