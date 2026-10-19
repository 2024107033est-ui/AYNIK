import { test } from "node:test";
import assert from "node:assert/strict";
import { interpretResult } from "../lib/result-interpretation";
test("interpretation distinguishes empty results, leaders and ties without inventing causes", () => {
  assert.match(interpretResult(0, [])[0], /Todavía no/);
  const one = interpretResult(5, [
    { label: "A", count: 3 },
    { label: "B", count: 2 },
  ]).join(" ");
  assert.match(one, /«A»/);
  assert.match(one, /60/);
  const tie = interpretResult(4, [
    { label: "A", count: 3 },
    { label: "B", count: 3 },
  ]).join(" ");
  assert.match(tie, /empate/);
  assert.match(tie, /varias opciones/);
  const single = interpretResult(1, [], {
    count: 1,
    mean: -2,
    median: -2,
    min: -2,
    max: -2,
    standardDeviation: null,
  }).join(" ");
  assert.match(single, /Una sola observación/);
  assert.doesNotMatch(one, /causa|significativa/);
});
