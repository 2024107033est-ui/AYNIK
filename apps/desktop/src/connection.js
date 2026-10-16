const form = document.getElementById("connection-form");
const input = document.getElementById("server");
const button = document.getElementById("connect");
const status = document.getElementById("status");
window.aynikConnection
  .settings()
  .then((settings) => {
    input.value = settings.url || "";
    status.textContent = settings.message || "";
  })
  .catch(() => {
    status.textContent = "No pudimos leer la configuración. Reinicia AYNIK.";
  });
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = "Conectando…";
  try {
    const result = await window.aynikConnection.connect(input.value);
    if (!result.ok) status.textContent = result.message;
  } catch {
    status.textContent =
      "No se pudo conectar. Revisa la dirección e intenta nuevamente.";
  } finally {
    button.disabled = false;
  }
});
