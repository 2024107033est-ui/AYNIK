const web = process.env.WEB_TEST_URL ?? "http://localhost:3000";
const api = process.env.API_TEST_URL ?? "http://localhost:3001/api";
(async () => {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const results = await Promise.all([
        fetch(`${api}/ready`, { signal: AbortSignal.timeout(2000) }),
        fetch(`${web}/ingresar`, { signal: AbortSignal.timeout(2000) }),
      ]);
      if (results.every((r) => r.ok)) {
        console.log("API, database and frontend are ready.");
        return;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(
    "API or frontend did not become ready within the test startup window.",
  );
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
