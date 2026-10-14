import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { responseSchema } from "../src/responses/response.schema";
test("response bodies reject extra identity fields, invalid IDs and unbounded text", () => {
  const answer = { questionId: randomUUID(), text: "Una idea" };
  assert.equal(responseSchema.safeParse({ answers: [answer] }).success, true);
  assert.equal(
    responseSchema.safeParse({ answers: [answer], respondentId: randomUUID() })
      .success,
    false,
  );
  assert.equal(
    responseSchema.safeParse({
      answers: [{ ...answer, questionId: "invalid" }],
    }).success,
    false,
  );
  assert.equal(
    responseSchema.safeParse({
      answers: [{ ...answer, text: "x".repeat(2001) }],
    }).success,
    false,
  );
  assert.equal(
    responseSchema.safeParse({
      answers: [{ ...answer, text: "idea\u0000invalid" }],
    }).success,
    false,
  );
});
