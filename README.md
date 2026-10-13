# AYNIK

Encuestas colaborativas · Hito 1 / Grupo 1: fundamentos.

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

El generador crea contraseñas aleatorias solo en archivos locales ignorados y no sobrescribe entornos existentes. Nunca subas .env. No hay secretos predeterminados utilizables. La URL DATABASE_URL solo pertenece al backend. NEXT_PUBLIC_API_URL es pública por definición.

## Comprobaciones

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @aynik/api db:validate
docker compose exec postgres pg_isready -U aynik -d aynik
```

Rutas: http://localhost:3000/ , /encuestas, /panel, /ingresar. API: http://localhost:3001/api/health. Health comprueba vida del proceso, no conexión a PostgreSQL; database=not_checked evita reportar una conexión no verificada.

Las pantallas iniciales no simulan autenticación ni datos reales. Cuentas, creación de encuestas, permisos, respuestas y colaboración quedan para próximos hitos. Survey es el modelo mínimo inicial; Prisma Client se genera con db:generate y la migración inicial está versionada. La API incorpora cabeceras Helmet, CORS de origen único y validación estricta. No exponer estos servicios de desarrollo a Internet.

## Datos locales

docker compose down conserva el volumen. No uses down -v salvo que quieras borrar los datos. Antes de producción configura TLS, gestor de secretos, backups y autenticación.


La ruta /api/ready verifica PostgreSQL mediante Prisma: responde 200 si conecta y 503 si está inaccesible. GitHub Actions ejecuta tipos, pruebas, esquema y compilación en cada push y pull request.

Después de migrar, ejecuta pnpm --filter @aynik/api db:check para verificar escritura, lectura y eliminación dentro de una transacción.

El puerto local de PostgreSQL es 55432 (internamente el contenedor usa 5432), para evitar puertos reservados de Windows. Las APIs y el frontend escuchan en localhost.
