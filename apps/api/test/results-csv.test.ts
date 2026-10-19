import { test } from "node:test";
import assert from "node:assert/strict";
import { csvCell, summaryCsv } from "../src/responses/results-csv";
test("CSV quotes delimiters and neutralizes formulas, including leading whitespace", () => {
  assert.equal(csvCell('A,"B"'), '"A,""B"""');
  assert.equal(csvCell(-2.5), '"-2.5"');
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.ok(csvCell("  @SUM(A1)").startsWith("\"'"));
  assert.ok(csvCell("-1+1").startsWith("\"'"));
  const csv = summaryCsv({
    total: 2,
    questions: [
      { title: "Texto", type: "TEXT", answered: 1, skipped: 1, options: [] },
      {
        title: "Tema",
        type: "SINGLE_CHOICE",
        answered: 2,
        skipped: 0,
        options: [{ label: "Cultura", count: 1, percentage: 50 }],
      },
    ],
  });
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /Resumen sin textos/);
  assert.match(csv, /"Cultura","2","0","1","50","2"/);
});
