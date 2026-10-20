# Hito 4: participación y resultados

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

## Alcance

Las personas con sesión pueden responder encuestas publicadas una sola vez por cuenta. El creador no puede responder su propia encuesta. Se admiten texto, selección única y selección múltiple, con validación de preguntas obligatorias y opciones en el servidor. Las respuestas enviadas no se pueden editar.

El creador consulta el total de participaciones, respuestas y omisiones por pregunta, recuentos y porcentajes por opción y textos paginados de diez en diez por pregunta. Los porcentajes usan como denominador las personas que respondieron esa pregunta; en selección múltiple la suma puede superar 100 %. El resumen mantiene los totales completos al cambiar de página.

## Rutas

- `/encuestas/[id]`: formulario, acceso a registro o ingreso, confirmación de participación y estado de cierre.
- `/panel/encuestas/[id]/resultados`: resultados exclusivos del propietario.
- `GET /api/surveys/:id/participation`: estado de participación de la cuenta autenticada.
- `POST /api/surveys/:id/responses`: envío atómico de respuestas.
- `GET /api/surveys/:id/results?page=1`: resultados privados.

## Integridad y privacidad

La identidad del participante procede de la sesión, nunca del cuerpo enviado. Una restricción única en PostgreSQL impide respuestas duplicadas por encuesta y cuenta. Una transacción guarda el envío completo o lo revierte; un bloqueo de la encuesta ordena los envíos concurrentes respecto al cierre. Las encuestas cerradas no admiten nuevas respuestas.

Los resultados no exponen nombres, correos ni identificadores de participantes. La base de datos conserva la relación interna con la cuenta para controlar la participación; esto no constituye anonimización de los datos almacenados. El texto libre puede contener información que el participante decida escribir.

Una cuenta no equivale a una persona verificada: verificación de correo y recuperación de contraseña siguen pendientes. No se incluyen todavía equipos, permisos de colaboración, exportación ni recompensas.

## Comprobaciones

```sh
pnpm db:migrate
pnpm --filter @aynik/api db:validate
pnpm typecheck
pnpm test
pnpm --filter @aynik/api test:integration
pnpm build
pnpm format:check
# Con API y frontend iniciados:
pnpm --filter @aynik/api test:web
```

Las pruebas cubren autorización, validación, ausencia de escrituras parciales, doble envío concurrente, carrera entre cierre y envío, resultados privados, porcentajes, omisiones, paginación y recorrido HTTP a través del frontend. Las cuentas y encuestas de prueba son temporales y se eliminan al finalizar.

La migración `20261013000400_responses` agrega las tablas de participación y respuestas. GitHub Actions incluye estas pruebas en los comandos existentes.
