# AYNIK

Encuestas colaborativas · Crea, comparte, participa y consulta resultados.

## Estado del proyecto

- **Hito 1 completo:** monorepositorio, identidad AYNIK, frontend, API, PostgreSQL 17, Prisma y pruebas automáticas.
- **Hito 2 implementado:** registro, ingreso, cierre de sesión, cuentas persistentes, sesiones revocables y panel privado.
- **Hito 3 implementado:** encuestas propias, editor de preguntas, borradores privados, publicación, cierre y catálogo público.
- **Hito 4 implementado:** participación por cuenta, respuestas validadas y resultados privados para el creador.
- **Hito 5 implementado:** equipos, invitaciones revocables, roles de lector/editor y encuestas compartidas.
- **Hito 6 implementado:** verificación de correo, recuperación de contraseña y buzón SMTP local.
- **Hito 7 implementado:** búsqueda, filtros, resumen CSV y mejoras visuales y de accesibilidad.
- **Hito 8 implementado:** diagnóstico local, respaldo verificado, cabeceras y revisión de dependencias.
- **Pendiente externo:** proveedor SMTP real, dominio/TLS y despliegue público.

Consulta [el alcance y las comprobaciones del Hito 2](docs/HITO-2.md).
Consulta [el alcance y las comprobaciones del Hito 3](docs/HITO-3.md).
Consulta [el alcance y las comprobaciones del Hito 4](docs/HITO-4.md).
Consulta [el alcance y las comprobaciones del Hito 5](docs/HITO-5.md).
Consulta [el alcance y las comprobaciones del Hito 6](docs/HITO-6.md).
Consulta [el alcance y las comprobaciones del Hito 7](docs/HITO-7.md).
Consulta [el alcance y las comprobaciones del Hito 8](docs/HITO-8.md).

## Arquitectura

- apps/web: Next.js 16, TypeScript, Tailwind CSS 4; puerto 3000.
- apps/api: NestJS 12, TypeScript; puerto 3001; Prisma 6.
- packages/ui: identidad y componentes compartidos AYNIK; primaria #0D9488.
- compose.yaml: PostgreSQL 17, volumen persistente, healthcheck y puerto restringido a localhost.

Requisitos: Node >=24.15, pnpm 11.25, Docker Desktop con Compose v2, Git. VS Code recomendado.

## Inicio

```sh
pnpm install
pnpm env:setup
docker compose up -d --wait
pnpm db:generate
pnpm db:migrate
pnpm dev
```

El generador crea contraseñas aleatorias solo en archivos locales ignorados y no sobrescribe entornos existentes. Nunca subas .env. No hay secretos predeterminados utilizables. DATABASE_URL pertenece al backend y API_URL se usa solo en el servidor del frontend.

## Comprobaciones

```sh
pnpm typecheck
pnpm test
pnpm --filter @aynik/api test:integration
pnpm build
pnpm format:check
pnpm --filter @aynik/api db:validate
docker compose exec postgres pg_isready -U aynik -d aynik
```

Rutas: http://localhost:3000/ , /encuestas, /encuestas/[id], /registrarse, /ingresar, /panel, /panel/encuestas/nueva, /panel/encuestas/[id] y /panel/encuestas/[id]/editar, /panel/encuestas/[id]/resultados, /panel/equipos y /panel/equipos/[id]. El panel requiere una sesión válida y las encuestas privadas requieren ser creador o integrante del equipo asignado. API: http://localhost:3001/api/health. Health comprueba vida del proceso, no conexión a PostgreSQL; database=not_checked evita reportar una conexión no verificada.

Las cuentas, sesiones, encuestas, preguntas y respuestas usan PostgreSQL real. Los equipos permiten consultar resultados y editar borradores según el rol asignado. Prisma Client se genera con db:generate y las migraciones están versionadas. La API incorpora cabeceras Helmet, CORS de origen único, límites de solicitudes y validación estricta. No exponer estos servicios de desarrollo a Internet.

## Datos locales

docker compose down conserva el volumen. No uses down -v salvo que quieras borrar los datos. Antes de producción configura TLS, gestor de secretos y backups; usa SESSION_COOKIE_SECURE=true. La recuperación y verificación funcionan con Mailpit local (http://localhost:8025). El envío externo requiere configurar un proveedor SMTP; quedan pendientes la operación pública y sus controles de despliegue.

La ruta /api/ready verifica PostgreSQL mediante Prisma: responde 200 si conecta y 503 si está inaccesible. GitHub Actions ejecuta tipos, pruebas, esquema y compilación en cada push y pull request.

Después de migrar, ejecuta pnpm --filter @aynik/api db:check para verificar escritura, lectura y eliminación dentro de una transacción.

El puerto local de PostgreSQL es 55432 (internamente el contenedor usa 5432), para evitar puertos reservados de Windows. Las APIs y el frontend escuchan en localhost.

Para probar el recorrido del frontend, inicia ambos servicios con pnpm dev o con sus comandos start después de compilar, y ejecuta pnpm --filter @aynik/api test:web. Esa prueba usa cuentas temporales y las elimina al terminar.

Seguridad de cuenta: /panel/cuenta, /recuperar-contrasena, /restablecer-contrasena y /verificar-correo. Los enlaces se entregan en el buzón local durante desarrollo.

Operación local: `pnpm run doctor`, `pnpm db:backup` y `pnpm db:backup:verify backups/ARCHIVO.dump`. Las copias contienen datos privados y están excluidas de Git.

Reutilización: [duplicar encuestas como borradores privados](docs/MEJORAS-REUTILIZACION.md).

## Escritorio conectado

Cliente Windows: `pnpm desktop:start`. Para generar el instalador: `pnpm desktop:dist`. Consulta [la guía de escritorio](docs/ESCRITORIO.md). Necesita el servidor web activo; el despliegue remoto y la firma del instalador están pendientes.

## Ampliación de la versión web

Consulta [la etapa web 1–10](docs/WEB-ETAPA-1-10.md) para conocer tipos de preguntas, participación pública, límites de recepción, vista previa interactiva, QR y exportaciones Excel/PDF. La versión de escritorio queda en pausa; la identidad definitiva sigue pendiente.

## Ejemplos públicos e incentivos

Visita `/ejemplos` para cinco muestras completas con datos simulados, resultados y descargas. Para cargarlas tras las migraciones: `pnpm --filter @aynik/api examples:seed`. En la gestión de un borrador puedes añadir sorteos o pagos manuales con plazos; el seguimiento está en `/panel/recompensas`. Consulta [la guía de ejemplos y recompensas](docs/EJEMPLOS-Y-RECOMPENSAS.md) para los recorridos, condiciones y límites. No hay custodia ni pagos automáticos.
