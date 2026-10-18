import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchExportBlob } from "../lib/export-download";

test("exports preserve binary files and reject session/error documents", async (t) => {
  const original = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = original;
  });
  const signal = new AbortController().signal;
  for (const [format, type] of [
    ["csv", "text/csv"],
    [
      "xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    ["pdf", "application/pdf"],
  ]) {
    globalThis.fetch = async (input, init) => {
      assert.equal(input, `/api/examples/demo/export?format=${format}`);
      assert.equal(init?.cache, "no-store");
      assert.equal(init?.signal, signal);
      return new Response(new Uint8Array([0, 1, 255]), {
        headers: { "content-type": type },
      });
    };
    assert.deepEqual(
      new Uint8Array(
        await (
          await fetchExportBlob("/api/examples/demo/export", format, signal)
        ).arrayBuffer(),
      ),
      new Uint8Array([0, 1, 255]),
    );
  }
  for (const status of [401, 403, 500]) {
    globalThis.fetch = async () => new Response("error", { status });
    await assert.rejects(
      fetchExportBlob("/api/surveys/demo/export", "csv", signal),
    );
  }
  for (const type of ["text/html", "application/json"]) {
    globalThis.fetch = async () =>
      new Response("not a file", { headers: { "content-type": type } });
    await assert.rejects(
      fetchExportBlob("/api/surveys/demo/export", "csv", signal),
    );
  }
  globalThis.fetch = async () => new Response("");
  await assert.rejects(
    fetchExportBlob("/api/surveys/demo/export", "csv", signal),
  );
});
