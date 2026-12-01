import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMoney,
  allocateProportionally,
  divideEvenlyWithFinalAdjustment,
  formatMinorUnits,
  parseMoneyToMinorUnits,
  subtractMoney,
} from './money.util';

test('parseMoneyToMinorUnits avoids IEEE-754 float drift', () => {
  assert.equal(parseMoneyToMinorUnits('0.10'), 10);
  assert.equal(parseMoneyToMinorUnits('0.20'), 20);
  assert.equal(addMoney('0.10', '0.20'), '0.30');
  assert.equal(subtractMoney('100000.00', '33333.33'), '66666.67');
  assert.equal(parseMoneyToMinorUnits('12,500.55'), 1250055);
  assert.equal(formatMinorUnits(1250055), '12500.55');
});

test('divideEvenlyWithFinalAdjustment preserves exact sum', () => {
  const parts = divideEvenlyWithFinalAdjustment(10000000, 3); // 100,000.00 XAF across 3
  assert.deepEqual(parts, [3333333, 3333333, 3333334]);
  assert.equal(
    parts.reduce((a, b) => a + b, 0),
    10000000,
  );
});

test('allocateProportionally preserves exact total using largest remainder', () => {
  const allocations = allocateProportionally(10000, [1, 1, 1]);
  assert.deepEqual(allocations, [3334, 3333, 3333]);
  assert.equal(
    allocations.reduce((a, b) => a + b, 0),
    10000,
  );
});
