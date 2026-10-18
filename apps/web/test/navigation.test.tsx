import { test } from "node:test";
import assert from "node:assert/strict";
import { isNavigationActive } from "../lib/navigation";

test("navigation selects exactly one section for nested survey and team pages", () => {
  const links = [
    "/encuestas",
    "/ejemplos",
    "/panel",
    "/panel/cuenta",
    "/panel/recompensas",
    "/ingresar",
  ];
  const cases = [
    ["/panel/equipos/123", "/panel"],
    ["/panel/encuestas/123/resultados", "/panel"],
    ["/panel", "/panel"],
    ["/panel/cuenta", "/panel/cuenta"],
    ["/panel/recompensas", "/panel/recompensas"],
    ["/ejemplos/123", "/ejemplos"],
    ["/encuestas/123", "/encuestas"],
    ["/ingresar", "/ingresar"],
  ];
  for (const [path, expected] of cases) {
    assert.deepEqual(
      links.filter((href) => isNavigationActive(path, href)),
      [expected],
    );
  }
  for (const path of [
    "/",
    "/ejemplos-extra",
    "/encuestas-extra",
    "/panelista",
  ]) {
    assert.deepEqual(
      links.filter((href) => isNavigationActive(path, href)),
      [],
    );
  }
});
