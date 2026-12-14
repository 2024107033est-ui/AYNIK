<!-- manual: configuracion -->

## 1. Propósito y alcance

Este manual describe la configuración del MVP web de AYNIK, versión 0.1.0, un monorepo de encuestas colaborativas con Next.js 16, NestJS 12, Prisma 6 y PostgreSQL 17. Reúne los pasos para reproducir el entorno local y adaptar los parámetros a una instalación HTTPS.

Se destina a impresión: los valores y comandos aparecen en tablas y bloques de código, y la explicación se limita a la función de cada parámetro. La configuración corresponde al desarrollo local; las diferencias de producción se resumen en la tabla final.

Quedan fuera del alcance el dominio, los certificados TLS, el proveedor SMTP, los respaldos externos, la aplicación de escritorio y la personalización visual salvo iconos y color de tema de la PWA.

Requisitos: Node.js 24.15 o superior, pnpm 11.25, Docker Desktop con Compose v2 y Git. La instalación inicial ejecuta `pnpm install`, `pnpm env:setup`, `docker compose up -d --wait`, `pnpm db:generate`, `pnpm db:migrate` y `pnpm dev` desde la raíz.

El repositorio del proyecto, con el código y los manuales, es [github.com/2024107033est-ui/AYNIK](https://github.com/2024107033est-ui/AYNIK).

## 2. Arquitectura y componentes

La solución se compone de cinco piezas. La web y la API son procesos independientes; PostgreSQL y Mailpit son contenedores de `compose.yaml`. `pnpm-workspace.yaml` declara `apps/*` y `packages/*`, con la web en `apps/web`, la API en `apps/api` y los componentes compartidos en `packages/ui`.

| Componente | Tecnología | Puerto local | Responsabilidad |
| --- | --- | --- | --- |
| Web | Next.js 16.4.0, React 19, Tailwind CSS 4 | 3000 | Interfaz y route handlers que median entre la cookie de sesión y la API. |
| API | NestJS 12.1.3, Prisma Client 6.19.3 | 3001, prefijo `/api`, escucha en `127.0.0.1` | Autenticación, validación, correo y cálculo de resultados. |
| PostgreSQL | Imagen `postgres:17-alpine` | 55432 en el host; 5432 en el contenedor | Persistencia del dominio. |
| Mailpit | Imagen `axllent/mailpit:v1.27.4` | 1025 SMTP; 8025 interfaz web | Captura local de correo. |
| PWA | `manifest.json` y service worker servidos por Next.js | 3000 | Instalación y uso básico sin conexión. |

El flujo de una petición se inicia en el navegador, que solicita una ruta a Next.js en `http://localhost:3000`. La web no consulta la API desde el cliente: los componentes de servidor y los route handlers de `app/api/...` llaman a `apiFetch`, que concatena `API_URL` (por defecto `http://localhost:3001/api`), desactiva la caché y aplica diez segundos de espera. La API recibe la solicitud bajo el prefijo `api`, la valida con Zod y el `ValidationPipe` y delega en los servicios de dominio. Prisma Client traduce cada operación a SQL y la ejecuta contra PostgreSQL. El token de sesión no llega al JavaScript del navegador porque viaja en una cookie `httpOnly`.

![Figura 1. Arquitectura de AYNIK: navegador, web, API, PostgreSQL y Mailpit.](figuras/fig-arquitectura.png)

## 3. Variables de entorno

La configuración vive en `.env` (raíz), `apps/api/.env` y `apps/web/.env.local`, excluidos por `.gitignore` con los patrones `.env` y `.env.*`, salvo `.env.example`. Los ejemplos están en `apps/api/.env.example` y `apps/web/.env.example`.

### 3.1 Archivo `.env` de la raíz

Alimenta la sustitución de variables de Docker Compose.

| Variable | Valor por defecto | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `POSTGRES_USER` | `aynik` | No | Usuario del clúster. |
| `POSTGRES_DB` | `aynik` | No | Base de datos inicial. |
| `POSTGRES_PASSWORD` | Generada por `pnpm env:setup` | Sí | Compose detiene el arranque si falta. |
| `POSTGRES_PORT` | `55432` | No | Puerto publicado en `127.0.0.1`; el contenedor usa 5432. |

### 3.2 Archivo `apps/api/.env`

Se carga con `dotenv/config` y se valida con Zod en `readConfig` y `mailConfig`.

| Variable | Valor por defecto | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `DATABASE_URL` | Ninguno | Sí | URL de conexión; debe empezar por `postgresql://` o `postgres://`. |
| `PORT` | `3001` | No | Puerto de escucha, entre 1 y 65535. |
| `CORS_ORIGIN` | `http://localhost:3000` | No | Origen exacto autorizado para peticiones cruzadas. |
| `NODE_ENV` | Sin definir | No | Con `production`, el correo local impide el arranque. |
| `MAIL_MODE` | `local` | No | Admite `local` o `smtp`; otro valor impide iniciar. |
| `MAIL_FROM` | `aynik@example.invalid` | No | Remitente; se valida como dirección de correo. |
| `WEB_ORIGIN` | `http://localhost:3000` | No | Origen de los enlaces de los mensajes; con `smtp` debe ser HTTPS. |
| `SMTP_HOST` | `127.0.0.1` en modo local | Condicional | Obligatorio y no vacío con `MAIL_MODE=smtp`. |
| `SMTP_PORT` | `1025` en local; `587` en `smtp` | No | Puerto entre 1 y 65535. |
| `SMTP_SECURE` | `false` | No | Solo activa TLS implícito con `true` en modo `smtp`. |
| `SMTP_USER` | Ninguno | Condicional | Obligatorio con `MAIL_MODE=smtp`. |
| `SMTP_PASSWORD` | Ninguno | Condicional | Obligatorio con `MAIL_MODE=smtp`. |

### 3.3 Archivo `apps/web/.env.local`

| Variable | Valor por defecto | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `API_URL` | `http://localhost:3001/api` | No | Base de la API usada por `apiFetch`. |
| `SESSION_COOKIE_SECURE` | `true` implícito | No | La cookie se marca `secure` salvo que valga exactamente `false`. |

### 3.4 Generación automática con `pnpm env:setup`

El script `scripts/setup-env.cjs` comprueba primero los tres archivos y, si alguno existe, aborta con `Existing environment detected; preserve it and configure manually.` sin escribir nada. En caso contrario genera una contraseña con `crypto.randomBytes(32).toString("hex")`, es decir, 64 caracteres hexadecimales, y escribe el `.env` raíz con las cuatro variables de PostgreSQL, `apps/api/.env` con `DATABASE_URL`, `PORT=3001` y `CORS_ORIGIN`, y `apps/web/.env.local` con `API_URL` y `SESSION_COOKIE_SECURE=false`. La contraseña no se imprime; la salida es `Local environment created. Credentials were not printed.` El script no sobrescribe ni repara configuraciones existentes.

## 4. Configuración de la base de datos

### 4.1 Servicio PostgreSQL en Compose

El servicio `postgres` usa la imagen `postgres:17-alpine`, la política `restart: unless-stopped` y el volumen `postgres_data` montado en `/var/lib/postgresql/data`. Publica el puerto solo en la interfaz local: `127.0.0.1:${POSTGRES_PORT:-55432}:5432`. El chequeo de salud usa `pg_isready` cada cinco segundos con diez reintentos, de modo que `docker compose up -d --wait` espera al motor. `docker compose down` conserva los datos; `docker compose down -v` elimina el volumen y con él la base completa.

### 4.2 Cambio de usuario, contraseña y puerto

El servicio toma `POSTGRES_USER`, `POSTGRES_DB`, `POSTGRES_PASSWORD` y `POSTGRES_PORT` de `.env`, aunque los valores pueden escribirse literalmente en `compose.yaml`. Las variables solo se aplican al inicializar el volumen: con un volumen existente, editar `.env` no altera el clúster. Para aplicar un cambio real se respalda, se ejecuta `docker compose down -v`, se edita `.env` y se restaura la copia; o bien se altera el usuario dentro del contenedor:

```sh
docker compose exec postgres psql -U aynik -d aynik -c "ALTER USER aynik WITH PASSWORD 'nueva-contrasena';"
```

Todo cambio debe reflejarse en `DATABASE_URL`, con forma `postgresql://USUARIO:CONTRASENA@127.0.0.1:PUERTO/BASE?schema=public`. Cambiar `POSTGRES_PORT` solo ajusta la publicación del host y exige actualizar el puerto de la URL.

### 4.3 Esquema, migraciones y comprobaciones

`schema.prisma` declara el generador `prisma-client-js`, el proveedor `postgresql` y `env("DATABASE_URL")`. Contiene los modelos `Survey`, `User`, `Session`, `Question`, `Response`, `Answer`, `Team`, `TeamMember`, `AccountToken`, `RewardCampaign`, `RewardEntry` y `RewardEvent`, y los enumerados `SurveyStatus`, `QuestionType`, `TeamRole` y `AccountTokenKind`. Las migraciones versionadas están en `apps/api/prisma/migrations`, de `20261013000100_init` a `20261018000900_demo_examples`, y `migration_lock.toml` fija el proveedor `postgresql`.

| Comando | Ejecuta | Efecto |
| --- | --- | --- |
| `pnpm db:generate` | `prisma generate` | Regenera Prisma Client a partir del esquema. |
| `pnpm db:migrate` | `prisma migrate deploy` | Aplica en orden las migraciones pendientes. |
| `pnpm --filter @aynik/api db:validate` | `prisma validate` | Verifica sintaxis y coherencia del esquema. |
| `pnpm --filter @aynik/api db:check` | `node scripts/check-db.cjs` | Crea, lee y elimina una encuesta de prueba. |

El flujo es acumulativo: se modifica `schema.prisma`, se genera una carpeta de migración con Prisma, se revisa el SQL y se versiona. Ninguna migración aplicada se edita. `pnpm db:migrate` reconstruye el esquema en un entorno nuevo y aplica solo las pendientes en uno existente, registrando el avance en `_prisma_migrations`.

## 5. Configuración del correo electrónico

La API usa nodemailer y decide el transporte en `mailConfig` según `MAIL_MODE`. En ambos modos, `MAIL_FROM` debe ser una dirección válida y el remitente se presenta con el nombre visible `AYNIK`.

### 5.1 Modo local con Mailpit

Con `MAIL_MODE=local`, valor por defecto, el transporte usa `127.0.0.1`, puerto 1025, sin autenticación ni TLS y sin `requireTLS`; el puerto se cambia con `SMTP_PORT`. Mailpit muestra los mensajes en `http://localhost:8025` y retiene hasta 200 mediante `MP_MAX_MESSAGES`. No autentica, no cifra y no entrega fuera de la máquina.

### 5.2 Modo SMTP para producción

Con `MAIL_MODE=smtp` cambian las exigencias. `NODE_ENV=production` con modo local impide el arranque. `WEB_ORIGIN` debe ser un origen HTTP válido, sin credenciales, parámetros, fragmento ni ruta distinta de `/`, y debe usar `https:`; de lo contrario la API rechaza la configuración. `SMTP_HOST`, `SMTP_USER` y `SMTP_PASSWORD` son obligatorios. El puerto predeterminado es 587; `SMTP_SECURE=true` se reserva para 465 con TLS implícito y, con `false`, el transporte exige STARTTLS. Los tiempos de espera son de tres segundos para conexión y saludo y cinco para el socket.

| Parámetro | Modo local | Modo SMTP |
| --- | --- | --- |
| `MAIL_MODE` | `local` | `smtp` |
| `SMTP_HOST` | Forzado a `127.0.0.1` | Obligatorio |
| `SMTP_PORT` | 1025 | 587, o 465 con TLS implícito |
| `SMTP_SECURE` | No se aplica | `true` solo con 465 |
| Credenciales SMTP | No se usan | Obligatorias |
| `WEB_ORIGIN` | `http://localhost:3000` | HTTPS obligatorio |
| `MAIL_FROM` | `aynik@example.invalid` | Dirección verificada del dominio |

### 5.3 Enlaces y vigencia

Los enlaces apuntan a `WEB_ORIGIN/verificar-correo#token=...`, con 24 horas de vigencia, y a `WEB_ORIGIN/restablecer-contrasena#token=...`, con 30 minutos. Son de un solo uso y el token viaja en el fragmento, que no se remite al servidor.

## 6. Configuración de la aplicación web y la PWA

### 6.1 Manifiesto de instalación

`manifest.json` declara `id` y `start_url` en `/`, `scope` en `/`, `name` como `AYNIK - Encuestas colaborativas`, `short_name` como `AYNIK`, `display` como `standalone`, `orientation` como `any`, `background_color` en `#ffffff`, `theme_color` en `#0d9488`, idioma `es` y dirección `ltr`. Declara tres iconos PNG: `icon-192.png` de 192 por 192, `icon-512.png` de 512 por 512 y `icon-maskable-512.png` de 512 por 512 con propósito `maskable`.

### 6.2 Metadatos y viewport

`layout.tsx` enlaza el manifiesto con `manifest: "/manifest.json"`, declara la aplicación Apple, registra los iconos de 192 y 512 y el táctil `apple-touch-icon.png` de 180 por 180. El `viewport` fija `themeColor` en `#0d9488`, ancho según dispositivo, escala inicial 1 y `viewportFit: "cover"`; el documento usa `lang="es"`.

### 6.3 Registro del service worker

El componente `ServiceWorker` registra `/sw.js` solo cuando `NODE_ENV` es `production`. En desarrollo no registra nada; si el navegador no admite service workers o el registro falla, el error se descarta. El registro ocurre al completar la carga o en el evento `load`.

### 6.4 Precarga y estrategia de caché

`sw.js` define la versión `aynik-v1` y las cachés `aynik-v1-shell` y `aynik-v1-runtime`. La instalación precarga `/`, `/manifest.json`, `/icons/icon-192.png`, `/icons/icon-512.png` y `/icons/apple-touch-icon.png`, y activa la nueva versión con `skipWaiting` aunque la precarga falle. La activación borra las cachés ajenas a la versión y toma el control con `clients.claim`. Solo se interceptan `GET` del mismo origen; `/api/` queda excluido y sus respuestas nunca se almacenan. Las navegaciones usan red primero y, si falla, caché de la URL, luego `/` y, por último, `Response.error()`. Los recursos de `/_next/static/` y `/icons/` usan caché primero y se guardan al descargarse.

### 6.5 Build de producción y actualización

La PWA solo se prueba con build de producción: `pnpm --filter @aynik/web build` y `pnpm --filter @aynik/web start`, que sirve en `127.0.0.1:3000`. Todo cambio en los recursos precargados exige incrementar `VERSION` en `sw.js`; sin ese incremento, las cachés antiguas persisten y la comprobación debe hacerse con la caché del sitio borrada.

### 6.6 Cambio de color de tema e iconos

El color de tema se define en dos lugares que deben coincidir: `theme_color` de `manifest.json` y `themeColor` del `viewport` de `layout.tsx`. Los iconos se reemplazan conservando rutas y tamaños: 192, 512, 512 maskable y 180 para el táctil. El icono maskable debe mantener el contenido dentro de la zona segura central.

## 7. Configuración de seguridad

### 7.1 Sesiones y cookies

La sesión es un token de 32 bytes hexadecimales, 64 caracteres, que se guarda en `Session` solo como hash SHA-256 en `tokenHash`. Dura siete días según `expiresAt`. La API autentica con `Authorization: Bearer` y la web la traduce a la cookie `aynik_session`, `httpOnly`, `sameSite: "lax"`, ruta `/`, expiración tomada de la API y atributo `secure` controlado por `SESSION_COOKIE_SECURE`, activo salvo que valga exactamente `false`. El cierre de sesión elimina el registro y borra la cookie; los route handlers rechazan orígenes distintos del propio.

### 7.2 Origen permitido y CORS

`CORS_ORIGIN` fija el origen que la API acepta con `enableCors` y debe coincidir en esquema, host y puerto con la web. En producción corresponde al origen HTTPS público; una diferencia de protocolo o de `www` produce errores de red. Sin definir, adopta `http://localhost:3000`.

### 7.3 Cabeceras de seguridad

La API aplica `helmet()` y limita el cuerpo JSON a 256 kB. La web añade `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` sin cámara, micrófono ni geolocalización, y `Content-Security-Policy` con `frame-ancestors`, `base-uri` y `object-src` restringidos; además desactiva `poweredByHeader`.

### 7.4 Límite de peticiones

El limitador global usa `ttl` de 60 000 ms y 60 peticiones por ventana. El controlador de autenticación aplica 5 por minuto al registro y 8 al ingreso. Al superar el umbral la API responde 429 y la web muestra el mensaje de espera.

### 7.5 Contraseñas y validación

Las contraseñas se derivan con `scrypt`, con `N` de 131 072, `r` de 8, `p` de 1 y 256 MB de memoria máxima, sal de 16 bytes y clave de 64 bytes. Se almacenan como `scrypt-v1$sal$clave` y se comparan con `timingSafeEqual`, incluso sin usuario, para no filtrar información por tiempo. La validación global usa `whitelist`, `forbidNonWhitelisted` y `transform`; la API escucha solo en `127.0.0.1`.

### 7.6 Secretos y control de versiones

Los archivos `.env` no se versionan. `.gitignore` excluye `.env`, `.env.*` salvo `.env.example`, `*.log` y `/backups/`. Las credenciales de `pnpm env:setup` son locales; producción usa el gestor de secretos. No se incluyen valores de entorno en capturas ni incidencias, y se rotan las credenciales ante sospecha de exposición.

## 8. Copias de seguridad y restauración

`pnpm db:backup` ejecuta `scripts/backup.cjs`, que invoca `pg_dump` dentro del contenedor con `docker compose exec -T`, en formato personalizado y con `--no-owner --no-privileges`. El archivo se guarda en `backups/` como `aynik-FECHA_HEX.dump`, con modo 0600 y opción `wx`, que impide sobrescribir; si falla, el parcial se elimina.

Cada copia se verifica de inmediato: se crea la base temporal `aynik_verify_` con 16 caracteres hexadecimales, se restaura con `pg_restore --exit-on-error --no-owner --no-privileges`, se comprueba que existan al menos diez tablas y que sean consultables `User.id`, `Survey.id` y `AccountToken.tokenHash`, y se elimina la base temporal. `pnpm db:backup:verify backups/ARCHIVO.dump` repite el procedimiento y exige un archivo `.dump` dentro de `backups`.

La restauración completa se hace sobre una base nueva y después se ajusta `DATABASE_URL` o se renombra la base:

```sh
docker compose cp backups/ARCHIVO.dump postgres:/tmp/restore.dump
docker compose exec postgres createdb -U aynik aynik_restore
docker compose exec postgres pg_restore --no-owner --no-privileges -U aynik -d aynik_restore /tmp/restore.dump
```

Las copias contienen datos privados, incluidos correos y hashes; permanecen fuera de Git y se guardan en medio cifrado. Una copia que no se restaura no es válida.

## 9. Integración continua

`.github/workflows/ci.yml` se activa en cada `push` y `pull_request`, solicita permiso de solo lectura y ejecuta un trabajo `checks` en `ubuntu-latest`. Los pasos son: checkout, pnpm, Node.js 24 con caché, `pnpm install --frozen-lockfile`, `pnpm env:setup`, `pnpm db:generate`, `docker compose up -d --wait`, `pnpm db:migrate`, `pnpm --filter @aynik/api db:check`, `pnpm --filter @aynik/api db:validate`, `pnpm db:backup`, `pnpm audit --prod --audit-level high`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm --filter @aynik/api test:integration` y `pnpm build`.

Después del build inicia la API y la web con `start`, espera los servicios y ejecuta `test:web`, que recorre los circuitos de cuenta, encuestas, equipos y SMTP. El paso final, con `if: always()`, ejecuta `docker compose down`. La copia forma parte del flujo porque demuestra que el volcado y la restauración funcionan.

La reproducción local sigue el mismo orden y parte de un checkout sin `.env`, porque el script aborta si los archivos existen. Los comandos son:

```sh
pnpm install --frozen-lockfile
pnpm env:setup
pnpm db:generate
docker compose up -d --wait
pnpm db:migrate
pnpm --filter @aynik/api db:check
pnpm --filter @aynik/api db:validate
pnpm db:backup
pnpm audit --prod --audit-level high
pnpm typecheck
pnpm format:check
pnpm test
pnpm --filter @aynik/api test:integration
pnpm build
```

Sin Docker, `pnpm typecheck`, `pnpm test` y `pnpm format:check` siguen siendo reproducibles; las comprobaciones de base de datos y la prueba web no lo son.

## 10. Parámetros de referencia rápida

La tabla concentra los valores recomendados para cada entorno. Los cambios se aplican en los archivos indicados y requieren reiniciar el proceso o el contenedor correspondiente.

| Parámetro | Desarrollo | Producción |
| --- | --- | --- |
| `POSTGRES_USER` | `aynik` | Usuario dedicado distinto de `aynik` |
| `POSTGRES_PASSWORD` | 64 caracteres hexadecimales generados | Secreto gestionado |
| `POSTGRES_PORT` | `55432` | Puerto no publicado en el host |
| `DATABASE_URL` | `postgresql://aynik:...@127.0.0.1:55432/aynik?schema=public` | URL del servicio gestionado, con TLS |
| `PORT` | `3001` | `3001`, detrás de proxy inverso |
| `CORS_ORIGIN` | `http://localhost:3000` | `https://dominio.example` |
| `MAIL_MODE` | `local` | `smtp` |
| `WEB_ORIGIN` | `http://localhost:3000` | `https://dominio.example` |
| `SMTP_HOST` | `127.0.0.1` forzado | Host del proveedor |
| `SMTP_PORT` | `1025` | `587` o `465` con `SMTP_SECURE=true` |
| `SMTP_SECURE` | `false` | `true` solo con TLS implícito |
| `MAIL_FROM` | `aynik@example.invalid` | Dirección verificada del dominio |
| `NODE_ENV` | Sin definir | `production` |
| `SESSION_COOKIE_SECURE` | `false` | `true` |
| `API_URL` | `http://localhost:3001/api` | URL interna de la API en el despliegue |
| Copias de seguridad | Manuales con `pnpm db:backup` | Programadas, cifradas y verificadas |
