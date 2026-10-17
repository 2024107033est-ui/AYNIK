# AYNIK web: revisión y ampliación funcional

Fecha: 17 de octubre de 2026. Alcance autorizado: puntos 1 a 10; escritorio en pausa. La identidad visual definitiva y la identificación de participantes quedan pendientes.

## Funciones

1. Flujo de registro, ingreso, creación, publicación, respuesta, cierre y resultados. Pruebas HTTP y de base de datos con usuarios temporales; no se eliminan datos de usuarios existentes.
2. Editor con plantillas de educación, servicios y comunidad; biblioteca de preguntas, recomendaciones, orden, obligatoriedad y límites de selección múltiple.
3. Texto largo (2000 caracteres), corto (300), opción única, selección múltiple, satisfacción 1–5, estrellas 1–5, recomendación 0–10, números y fechas. Las escalas antiguas se conservan sin reinterpretar sus datos.
4. Vista previa interactiva en ventana modal y en la gestión de la encuesta, con ancho de computadora o celular. El botón de prueba no envía datos.
5. Encuestas públicas sin cuenta o con cuenta obligatoria. Las existentes conservan ACCOUNT; el creador puede elegir PUBLIC. Cierre opcional por fecha/hora o máximo de respuestas. Las validaciones y el cupo se comprueban en una transacción con bloqueo, también ante envíos simultáneos.
6. Enlace copiable y QR PNG generado localmente, sin servicios de terceros. Un enlace localhost solo sirve en el equipo del servidor.
7. Resultados privados con barras, porcentajes, omisiones, promedio de escalas nuevas y NPS. NPS = % promotores (9–10) − % detractores (0–6); los valores 7–8 son pasivos. Las preguntas de selección múltiple pueden sumar más de 100%.
8. CSV, Excel y PDF de resumen agregado, con acceso autenticado y autorizado. No exportan nombres, correos ni textos individuales. El PDF incluye barras; el Excel incluye hojas de resumen y preguntas.
9. Propietario del equipo administra miembros e invitaciones. Editor modifica borradores y consulta resultados; lector consulta resultados. Solo el creador de la encuesta publica, cierra, duplica o cambia con quién comparte. La guía de roles aclara estos permisos.
10. Organización de formularios, ventanas modales con foco y Escape, controles táctiles, vista móvil, estados de envío y mensajes en español. Se conserva el estilo existente hasta definir la identidad definitiva.

## Integridad y límites

- Antes de migrar se generó un respaldo y se restauró en una base temporal para verificarlo.
- Migración aditiva `20261017000700_web_surveys`; las respuestas previas mantienen sus relaciones.
- El creador puede editar una encuesta publicada solo mientras no tenga respuestas. Después se bloquea el contenido; puede duplicarla para obtener un nuevo borrador sin participaciones ni equipo.
- Los editores del equipo solo modifican borradores. Cambiar roles o retirar miembros revoca su acceso.
- El cierre por fecha se materializa al consultar la encuesta o los listados; el servidor rechaza envíos vencidos aunque todavía no se haya actualizado el estado visual. Alcanzar el cupo cierra la encuesta dentro de la transacción.
- La participación sin cuenta usa una cookie HttpOnly limitada a la encuesta y guarda solo su hash, separado por encuesta. Cambiar navegador o borrar cookies puede permitir repetir; no equivale a una identificación personal. El servidor limita también la frecuencia de solicitudes.
- La base conserva la relación con la cuenta en encuestas autenticadas para impedir duplicados. Los resultados no exponen esa relación. No se ofrece anonimato criptográfico.
- La vista previa móvil sirve para comprobar el formulario a un ancho reducido; no emula todo el sistema operativo del teléfono.
- No se configura dominio, acceso externo ni SMTP real en esta etapa.

## Comprobaciones

Ejecutar desde la raíz:

```powershell
pnpm db:generate
pnpm db:migrate
pnpm typecheck
pnpm test
pnpm --filter @aynik/api test:integration
pnpm build
# Con API y web en ejecución:
pnpm --filter @aynik/api test:web
pnpm run doctor
```

Pruebas nuevas: `web-features.integration.ts` y `web-features.web.ts`. Cubren tipos, validación, deduplicación, permisos de exportación, edición antes/después de respuestas, cierres, cupos concurrentes y cookies del proxy.

## Resultado de la revisión local

16 pruebas unitarias API/web, 47 de integración y 32 web correctas. Compilación y formato correctos; auditoría de producción sin vulnerabilidades conocidas. Vista previa, resultados móviles y PDF revisados visualmente con datos temporales posteriormente retirados.
