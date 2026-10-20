# Hito 3: creación y gestión de encuestas

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

Cada cuenta puede preparar sus propias preguntas, guardarlas como borrador y publicar la encuesta para que aparezca en Explorar. Todos los datos proceden de PostgreSQL; no se incluyen encuestas de demostración permanentes.

## Alcance

- Crear encuestas con título y descripción opcional.
- Gestionar desde el panel únicamente las encuestas propias, con paginación.
- Añadir, quitar y reordenar hasta 20 preguntas.
- Preguntas de texto, selección única y selección múltiple, obligatorias u opcionales.
- Guardar y editar borradores privados.
- Publicar una encuesta con al menos una pregunta válida.
- Catálogo público paginado y enlace de vista pública.
- Cerrar una encuesta, retirándola del catálogo y conservando su vista compartida con una indicación de cierre.

## Reglas

El ciclo es **DRAFT → PUBLISHED → CLOSED**. Solo los borradores se editan. La publicación congela las preguntas y sus opciones; el cierre no se puede deshacer en este hito. Antes de publicar o cerrar, la interfaz explica el efecto y permite cancelar.

El título admite entre 3 y 200 caracteres, la descripción hasta 2000, y cada pregunta entre 3 y 300. Las preguntas de selección requieren entre 2 y 10 opciones distintas de hasta 120 caracteres. Los cuerpos son estrictos: no aceptan ownerId, status ni otros campos para cambiar permisos. La propiedad se obtiene de la sesión. Los visitantes nunca pueden consultar un borrador, ni siquiera con su identificador.

Los guardados y cambios de estado incluyen el número de versión. Una actualización solo puede modificar la versión esperada, mediante una operación condicional y una transacción de Prisma. Un guardado desactualizado devuelve 409 sin reemplazar las preguntas. La interfaz conserva el formulario cuando falla una petición.

Las peticiones del navegador pasan por Next.js, que recupera la sesión de la cookie HttpOnly y exige el mismo origen para los cambios. Las rutas de gestión también verifican la propiedad en la API. Las consultas públicas seleccionan solo datos de encuesta y preguntas; no exponen correos ni credenciales de cuentas.

## Persistencia

La migración `20261013000300_surveys` añade propietario y versión a Survey y crea Question con orden único por encuesta. El propietario admite null únicamente para conservar posibles registros del Hito 1; no se asignan registros antiguos a ninguna cuenta. Todas las encuestas nuevas se crean con un propietario. El borrado de una cuenta con encuestas se restringe para no eliminar estudios accidentalmente.

## Rutas

| Web                            | Función                              |
| ------------------------------ | ------------------------------------ |
| `/panel`                       | Mis encuestas y acceso a creación    |
| `/panel/encuestas/nueva`       | Editor para nueva encuesta           |
| `/panel/encuestas/[id]`        | Gestión y vista previa propia        |
| `/panel/encuestas/[id]/editar` | Editar borrador propio               |
| `/encuestas`                   | Catálogo de encuestas publicadas     |
| `/encuestas/[id]`              | Vista compartida publicada o cerrada |

| API                             | Función                         |
| ------------------------------- | ------------------------------- |
| `GET /api/surveys/public`       | Catálogo público; query page    |
| `GET /api/surveys/public/:id`   | Vista compartida                |
| `GET /api/surveys/mine`         | Encuestas propias; query page   |
| `POST /api/surveys`             | Crear borrador                  |
| `GET /api/surveys/:id`          | Leer encuesta propia            |
| `PUT /api/surveys/:id`          | Actualizar borrador con versión |
| `POST /api/surveys/:id/publish` | Publicar con versión            |
| `POST /api/surveys/:id/close`   | Cerrar con versión              |

Las páginas contienen hasta 12 encuestas; orden descendente por fecha y desempate por identificador. La API devuelve total, page y pages. La recepción de respuestas no está incluida: la vista pública muestra preguntas y opciones sin simular envíos o participantes.

## Comprobaciones

```sh
pnpm db:generate
pnpm db:migrate
pnpm typecheck
pnpm test
pnpm --filter @aynik/api test:integration
pnpm build
pnpm format:check
```

Con frontend y API iniciados:

```sh
pnpm --filter @aynik/api test:web
```

Las pruebas de PostgreSQL comprueban propiedad entre dos cuentas, borradores privados, publicación sin preguntas, integridad y orden de preguntas, inyección de propietario/estado, versiones obsoletas, dos guardados simultáneos, publicación, cierre y paginación. Las pruebas HTTP del frontend comprueban las páginas protegidas, el editor, el catálogo, la vista compartida y los estados. Las cuentas y encuestas temporales se eliminan al terminar.

La revisión visual añade y reordena preguntas, cambia tipos y guarda el borrador desde el navegador. GitHub Actions ejecuta la compilación y todas las pruebas con PostgreSQL real.

El próximo hito será recibir respuestas, validar preguntas obligatorias y opciones, evitar duplicados según una política definida y mostrar resultados de las encuestas propias. Los equipos, fondos colaborativos y créditos requieren pasos posteriores sobre esta base.

Referencia técnica: [transacciones y control de concurrencia de Prisma 6](https://www.prisma.io/docs/orm/v6/prisma-client/queries/transactions).
