import assert from "node:assert/strict";
import { validCount, pickIndex, spinTarget } from "../games/number-wheel/wheel.mjs";

for (const bad of [1, 13, 3.5, "4", NaN]) {
  assert.equal(validCount(bad), false);
  assert.throws(() => pickIndex(bad, () => 0), RangeError);
}
for (let count = 2; count <= 12; count++) {
  const limit = 2 ** 32 - 2 ** 32 % count;
  if (limit < 2 ** 32) {
    const samples = [limit, 2 ** 32 - 1, 0];
    assert.equal(pickIndex(count, () => samples.shift()), 0);
    assert.equal(samples.length, 0);
  }
  for (let index = 0; index < count; index++) {
    assert.equal(pickIndex(count, () => limit - count + index), index);
    for (const previous of [0, 90, 127.125, 359.99]) {
      const final = spinTarget(previous, index, count);
      assert.ok(final >= previous + 1800 && final < previous + 2160);
      const turns = (final + index * 360 / count) / 360;
      assert.ok(Math.abs(turns - Math.round(turns)) < 1e-10);
    }
  }
}
console.log("Number Wheel: all ranges, rejection sampling, and pointer alignment pass.");
