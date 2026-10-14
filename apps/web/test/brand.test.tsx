import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { Brand, Card } from "@aynik/ui";
test("AYNIK brand is accessible text", () =>
  assert.match(renderToStaticMarkup(<Brand />), /AYNIK/));
test("cards preserve their heading and content", () => {
  const html = renderToStaticMarkup(<Card title="Comunidad">Tu voz</Card>);
  assert.ok(html.includes("<h2>Comunidad</h2>"));
  assert.ok(html.includes("Tu voz"));
});
