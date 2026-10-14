import { test } from "node:test";
import assert from "node:assert/strict";
import { surveySchema, updateSurveySchema } from "../src/surveys/survey.schema";

test("survey validation prevents ownership/state injection and enforces question limits", () => {
  const valid = {
    title: "Nuestra comunidad",
    questions: [{ title: "¿Qué te importa?", type: "TEXT", options: [] }],
  };
  assert.equal(surveySchema.safeParse(valid).success, true);
  assert.equal(
    surveySchema.safeParse({ ...valid, ownerId: "other-owner" }).success,
    false,
  );
  assert.equal(
    surveySchema.safeParse({ ...valid, status: "PUBLISHED" }).success,
    false,
  );
  assert.equal(
    surveySchema.safeParse({
      ...valid,
      questions: Array(21).fill(valid.questions[0]),
    }).success,
    false,
  );
  assert.equal(updateSurveySchema.safeParse(valid).success, false);
  assert.equal(
    surveySchema.safeParse({ ...valid, title: "Pregunta\u0000inválida" })
      .success,
    false,
  );
});
test("choice questions require distinct bounded options and text questions reject options", () => {
  const base = {
    title: "Una pregunta",
    questions: [
      {
        title: "Elige una opción",
        type: "SINGLE_CHOICE",
        options: ["Uno", "Dos"],
      },
    ],
  };
  assert.equal(surveySchema.safeParse(base).success, true);
  for (const options of [
    ["Uno"],
    ["Uno", " UNO "],
    ["Uno", ""],
    Array(11).fill("Uno"),
  ]) {
    assert.equal(
      surveySchema.safeParse({
        ...base,
        questions: [{ ...base.questions[0], options }],
      }).success,
      false,
    );
  }
  assert.equal(
    surveySchema.safeParse({
      ...base,
      questions: [{ ...base.questions[0], type: "TEXT" }],
    }).success,
    false,
  );
});
