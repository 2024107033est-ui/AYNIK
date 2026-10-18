/** Match complete route segments so sibling sections cannot appear selected. */
export function isNavigationActive(path: string, href: string): boolean {
  if (path === href) return true;
  if (href === "/panel") {
    return (
      path.startsWith("/panel/") &&
      !["/panel/cuenta", "/panel/recompensas"].some(
        (section) => path === section || path.startsWith(`${section}/`),
      )
    );
  }
  return (
    ["/encuestas", "/ejemplos", "/panel/cuenta", "/panel/recompensas"].includes(
      href,
    ) && path.startsWith(`${href}/`)
  );
}
