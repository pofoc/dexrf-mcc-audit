import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculate } from './tool.mjs';

const example = JSON.parse(readFileSync(new URL('./example.json', import.meta.url), 'utf8'));

test('per-purchase rounding followed by a shared cap', () => {
  const result = calculate(example);
  assert.deepEqual(result.rows.map(r => r.expectedRub),[35,50,15]);
  assert.deepEqual(result.rows.map(r => r.differenceRub),[0,5,0]);
  assert.equal(result.rows[2].limitedRub,5);
  assert.equal(result.differenceRub,5);
});
test('unknown MCC must not silently become zero', () => {
  const transactions = [{mcc:'0001',amount:200,credited:0}];
  assert.throws(() => calculate({...example,transactions}));
  assert.equal(calculate({...example,ratesBps:{'0001':0},transactions}).expectedRub,0);
});
test('nothing left under the cap', () => {
  assert.equal(calculate({...example,capRub:0}).expectedRub,0);
});
