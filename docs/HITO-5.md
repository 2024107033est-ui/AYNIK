# Hito 5: equipos y colaboración

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

## Flujo

Desde `/panel/equipos` se puede crear un equipo o aceptar un código. La página `/panel/equipos/[id]` muestra integrantes y encuestas compartidas. Cada creador asigna su encuesta a un equipo desde «Colaboración» en la gestión de la encuesta; el valor inicial es «Solo yo».

## Permisos

| Acción                                             | Creador de encuesta               | Propietario del equipo    | Editor | Lector |
| -------------------------------------------------- | --------------------------------- | ------------------------- | ------ | ------ |
| Consultar una encuesta compartida y sus resultados | Sí                                | Sí                        | Sí     | Sí     |
| Editar el borrador compartido                      | Sí                                | Sí                        | Sí     | No     |
| Publicar, cerrar o cambiar el equipo asignado      | Sí                                | No, salvo que sea creador | No     | No     |
| Invitar, cambiar roles y retirar integrantes       | Solo si es propietario del equipo | Sí                        | No     | No     |
| Salir del equipo                                   | Si es integrante                  | No                        | Sí     | Sí     |

El creador conserva sus encuestas aunque salga del equipo. La asignación existente sigue vigente hasta que el creador seleccione «Solo yo». Para cambiar a otro equipo hay que dejar de compartir primero. El propietario del equipo no puede transferir su propiedad ni salir en este hito.

Los resultados no incluyen nombres ni correos de participantes, pero el texto libre puede contener información que alguien haya escrito. El formulario informa de que tanto el creador como su equipo pueden consultar las respuestas. La asignación de un equipo incluye respuestas recibidas anteriormente.

## Invitaciones y límites

- Códigos aleatorios de 256 bits, almacenados únicamente como resumen SHA-256; no se incluyen en URLs ni listados. Se muestran una sola vez al generarse.
- Válidos durante siete días y reutilizables para incorporar integrantes hasta su revocación. Cualquier cuenta con el código puede aceptarlo con el rol elegido por el propietario. No se envían correos automáticamente.
- Generar un nuevo código invalida el anterior. Revocar o retirar un integrante también invalida el código vigente, sin expulsar a otros integrantes.
- Aceptar otra vez no duplica membresías ni cambia el rol de quien ya pertenece al equipo.
- Hasta 100 equipos por cuenta y 50 integrantes adicionales por equipo. La página del equipo muestra sus 100 encuestas más recientes; el panel permite recorrer el resto por páginas.
- Los roles se comprueban en el servidor en cada petición. Las mutaciones de encuesta bloquean la encuesta y el equipo para ordenar ediciones frente a retiradas o cambios de rol; la versión del borrador evita sobrescrituras.

## API

Todas las rutas requieren sesión. La interfaz añade comprobación de origen antes de modificar datos.

- `GET/POST /api/teams`: listar o crear.
- `GET /api/teams/:id`: detalle privado.
- `POST /api/teams/:id/invite`: generar invitación con rol `VIEWER` o `EDITOR`.
- `DELETE /api/teams/:id/invite`: revocar invitación.
- `POST /api/teams/join`: aceptar código.
- `PUT/DELETE /api/teams/:id/members/:userId`: cambiar rol o retirar/salir.
- `POST /api/surveys/:id/team`: asignar equipo o `null`, con versión de encuesta.

## Validación

```sh
pnpm db:generate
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

Las pruebas con PostgreSQL incluyen aceptación concurrente, invitaciones rotadas/caducadas, aislamiento entre cuentas, roles, edición concurrente con retirada, resultados compartidos y revocación de acceso. Las pruebas HTTP verifican además cookies, origen, páginas privadas y controles según rol. Los datos de prueba se eliminan al finalizar.

La migración `20261014000500_teams` es aditiva: las encuestas existentes conservan su propietario y no se comparten automáticamente.

## Siguiente etapa

Preparar las cuentas para uso público: verificación de correo y recuperación segura de contraseña. Quedan pendientes el proveedor de correo, auditoría detallada de acciones, transferencia/eliminación de equipos, invitaciones dirigidas a una dirección y edición en tiempo real. La colaboración actual guarda borradores con control de versión.
