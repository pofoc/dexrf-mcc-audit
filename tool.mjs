function integer(value, max = 10_000_000) {
  if (!Number.isSafeInteger(value) || value < 0 || value > max) throw new RangeError();
  return value;
}

// Money is stored as integer kopecks until the final output.
function kopecks(value) {
  if (typeof value !== 'number' || !/^\d+(?:\.\d{1,2})?$/.test(String(value)) || value > 10_000_000) {
    throw new RangeError();
  }
  return Math.round(value * 100);
}

export function calculate({capRub, ratesBps, transactions}) {
  const cap = integer(capRub);
  if (!Array.isArray(transactions) || transactions.length > 10000) throw new RangeError();
  let left = cap, actual = 0;
  const rows = transactions.map(({mcc,amount,credited},i) => {
    if (typeof mcc !== 'string' || !/^\d{4}$/.test(mcc) || !Object.hasOwn(ratesBps,mcc))
      throw new TypeError();
    const rate = integer(ratesBps[mcc],10000);
    const beforeCap = Math.floor(kopecks(amount) * rate / 1_000_000);
    const expectedRub = Math.min(beforeCap,left);
    const paid = kopecks(credited);
    left -= expectedRub;
    actual += paid;
    return {row:i+1, mcc, expectedRub, limitedRub:beforeCap-expectedRub,
      differenceRub:(expectedRub*100-paid)/100, remainingRub:left};
  });
  return {expectedRub:cap-left, creditedRub:actual/100, differenceRub:((cap-left)*100-actual)/100, rows};
}

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const file = process.argv[2] || new URL('./example.json', import.meta.url);
    const input = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    const output = calculate(input);
    console.log(typeof output === 'string' ? output : JSON.stringify(output, null, 2));
  } catch {
    console.error('Проверьте путь к JSON и формат полей по example.json.');
    process.exitCode = 1;
  }
}
