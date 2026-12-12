import test from "node:test";
import assert from "node:assert/strict";
import {runningTotal} from "../src/joshua-fury-model.ts";

const card = [{number: 1, score: [10, 9]}, {number: 2, score: [8, 10]}, {number: 3}];
test("the selected round limits the running unofficial score", () => {
  assert.deepEqual(runningTotal(card, 1), [10, 9]);
  assert.deepEqual(runningTotal(card, 2), [18, 19]);
  assert.equal(runningTotal(card, 3), null);
});
test("no score for a gap, missing points, invalid values or an out-of-range round", () => {
  for (const through of [0, 13, 2.5, NaN]) assert.equal(runningTotal(card, through), null);
  assert.equal(runningTotal([], 1), null);
  assert.equal(runningTotal([card[1]], 1), null);
  assert.equal(runningTotal([card[0], card[0]], 2), null);
  for (const score of [[10], [9, 11], [0, 10], [10, 8.5]]) {
    assert.equal(runningTotal([{number: 1, score}], 1), null);
  }
});
