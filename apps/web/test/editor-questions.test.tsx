import { test } from "node:test";
import assert from "node:assert/strict";
import {
  duplicateQuestion,
  moveQuestion,
  surveyObjectives,
  type EditorQuestion,
} from "../lib/editor-questions";
import { questionTemplates } from "../lib/question-templates";
const original: EditorQuestion = {
  id: "saved-id",
  key: "one",
  title: "Elige actividades",
  type: "MULTIPLE_CHOICE",
  options: ["A", "B", "C"],
  optionText: "A\nB\nC",
  required: false,
  minSelections: 1,
  maxSelections: 2,
};
test("duplicate preserves edited settings, adds beside source and has an independent identity", () => {
  const list = [original, { ...original, key: "two" }];
  const next = duplicateQuestion(list, "one", "copy");
  assert.deepEqual(
    next.map((q) => q.key),
    ["one", "copy", "two"],
  );
  assert.equal(next[1].id, undefined);
  assert.equal(next[1].optionText, original.optionText);
  assert.equal(next[1].required, false);
  assert.equal(next[1].maxSelections, 2);
  next[1].options.push("D");
  assert.equal(original.options.length, 3);
  assert.equal(list.length, 2);
});
test("duplicate enforces the limit and ignores missing sources", () => {
  const full = Array.from({ length: 20 }, (_, i) => ({
    ...original,
    key: String(i),
  }));
  assert.equal(duplicateQuestion(full, "0", "copy"), full);
  assert.equal(
    duplicateQuestion(full.slice(0, 1), "missing", "copy").length,
    1,
  );
});
test("reorder keeps contents and does not cross list boundaries", () => {
  const list = [original, { ...original, key: "two" }];
  assert.equal(moveQuestion(list, "one", -1), list);
  assert.equal(moveQuestion(list, "two", 1), list);
  assert.equal(moveQuestion(list, "missing", 1), list);
  assert.deepEqual(
    moveQuestion(list, "one", 1).map((q) => q.key),
    ["two", "one"],
  );
  assert.equal(list[0], original);
});
test("all objective recommendations point to usable templates", () => {
  for (const objective of Object.values(surveyObjectives)) {
    for (const id of objective.templates)
      assert.ok(
        questionTemplates.some((t) => t.id === id),
        id,
      );
  }
});
