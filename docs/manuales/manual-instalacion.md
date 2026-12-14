<!-- manual: instalacion -->

## 1. Propósito y alcance

Este manual documenta la instalación de AYNIK, aplicación de encuestas colaborativas, en su MVP web versión 0.1.0. Se cubren dos escenarios: el entorno de desarrollo sobre Windows y el despliegue en Linux con proxy inverso. El documento abarca la preparación del sistema, la ejecución local, la publicación del servicio, la verificación y la retirada ordenada del software.

El repositorio es un monorepo pnpm con tres paquetes: `apps/web` (Next.js 16), `apps/api` (NestJS 12 con Prisma 6) y `packages/ui` para componentes compartidos. PostgreSQL 17 y Mailpit se ejecutan con Docker Compose, mientras que la API y la web se ejecutan en el sistema operativo; por esa razón no existe un Dockerfile para las aplicaciones y el despliegue se resuelve con systemd y Nginx. Quedan fuera del alcance el cliente de escritorio, la contratación de un proveedor SMTP real, la obtención de certificados TLS ante una autoridad certificadora y los respaldos alojados fuera del servidor. Los valores citados provienen de los archivos del repositorio. El código, los manuales y el guion se publican en [github.com/2024107033est-ui/AYNIK](https://github.com/2024107033est-ui/AYNIK).

## 2. Requisitos del sistema

Las versiones mínimas de la siguiente tabla se deducen de `package.json`, del flujo de integración continua y de `compose.yaml`. No conviene rebajarlas, porque el árbol de dependencias y el lockfile pueden no resolverse.

| Software | Versión mínima | Uso |
| --- | --- | --- |
| Node.js | 24.15.0 | Ejecuta la web, la API y los scripts del repositorio. |
| pnpm | 11.25.0 | Gestiona los paquetes del workspace y el lockfile. |
| Docker Desktop con Compose v2 | Compose v2 | Ejecuta PostgreSQL y Mailpit en Windows. |
| Docker Engine con docker-compose-plugin | Compose v2 | Ejecuta la infraestructura en Linux. |
| Git | Sin versión fijada | Obtiene el código fuente. |
| PostgreSQL 17 | 17 | Alternativa nativa al contenedor en Linux. |
| Nginx | Sin versión fijada | Proxy inverso y terminación TLS en Linux. |

En Windows se requiere 64 bits con virtualización habilitada; en Linux, Ubuntu o Debian de 64 bits con `sudo` y salida a Internet. `package.json` declara `"node": ">=24.15.0"` y `"packageManager": "pnpm@11.25.0"`, y la integración continua instala Node 24 con `pnpm install --frozen-lockfile`; el lockfile versionado es la referencia de dependencias.

## 3. Arquitectura de la instalación

Una petición típica recorre cuatro tramos: el navegador solicita la página a Next.js en el puerto 3000; la web consulta la API en `http://localhost:3001/api` mediante `API_URL`; NestJS accede a PostgreSQL con `DATABASE_URL`; y la base responde desde el puerto interno 5432, publicado como 55432. Mailpit no participa del tráfico web: captura los correos de verificación y recuperación.

`compose.yaml` declara PostgreSQL con la imagen `postgres:17-alpine` y el volumen `postgres_data`, y Mailpit con la imagen `axllent/mailpit:v1.27.4` y un límite de 200 mensajes. Ambos se reinician salvo detención manual y comprueban su salud cada cinco segundos. La API escucha en `127.0.0.1` con el puerto de `PORT` y el prefijo global `/api`; la web también se enlaza a `127.0.0.1`, por lo que la instalación móvil de la sección 7 exige `localhost` o un proxy con HTTPS.

| Componente | Puerto | Uso |
| --- | --- | --- |
| Web (Next.js) | 3000 | Interfaz web y renderizado en servidor. |
| API (NestJS) | 3001 | Endpoints REST bajo el prefijo `/api`. |
| PostgreSQL | 55432 | Puerto publicado en `127.0.0.1`; el contenedor escucha en 5432. |
| Mailpit (SMTP) | 1025 | Recepción de correos de prueba. |
| Mailpit (interfaz) | 8025 | Consulta de los mensajes capturados. |

La configuración se reparte en tres archivos: `.env` alimenta la interpolación de Compose; `apps/api/.env` contiene `DATABASE_URL`, `PORT` y `CORS_ORIGIN`; y `apps/web/.env.local` contiene `API_URL` y `SESSION_COOKIE_SECURE`. `.gitignore` excluye `.env` y `.env.*` salvo `.env.example`, por lo que las credenciales no deben incorporarse al repositorio.

## 4. Instalación en Windows (entorno de desarrollo)

El procedimiento se ejecuta en PowerShell con una cuenta normal y desde la raíz del repositorio, salvo la clonación. Docker Desktop debe estar iniciado.

1. **Comprobar las herramientas.** Se confirma que Node, pnpm, Compose y Git respondan.

   ```sh
   node -v
   pnpm -v
   docker compose version
   git --version
   ```

   Se espera Node igual o superior a 24.15.0, pnpm 11.25.0, Compose v2 y una versión reciente de Git. Si `pnpm` no se reconoce, se activa con `corepack enable` y `corepack prepare pnpm@11.25.0 --activate`.

2. **Clonar el repositorio.** Se descarga el código y se entra en la carpeta.

   ```sh
   git clone https://github.com/2024107033est-ui/AYNIK.git Aynik
   cd Aynik
   ```

   El resultado contiene `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` y `compose.yaml`.

3. **Instalar las dependencias.** Se resuelven los tres paquetes del workspace y se enlaza `@aynik/ui`.

   ```sh
   pnpm install
   ```

   Se crean los `node_modules` de cada paquete; no se genera entorno ni se inician servicios.

4. **Generar la configuración local.** Se crean los tres archivos de entorno con una contraseña de 64 caracteres hexadecimales.

   ```sh
   pnpm env:setup
   ```

   El script escribe `.env` (usuario, base, contraseña y puerto `55432`), `apps/api/.env` (`DATABASE_URL`, `PORT=3001`, `CORS_ORIGIN=http://localhost:3000`) y `apps/web/.env.local` (`API_URL=http://localhost:3001/api`, `SESSION_COOKIE_SECURE=false`), sin imprimir credenciales. Si algún archivo existe, se detiene con `Existing environment detected; preserve it and configure manually.`

5. **Iniciar la infraestructura.** Se descargan las imágenes y se levantan PostgreSQL y Mailpit en segundo plano.

   ```sh
   docker compose up -d --wait
   ```

   Se crean la red y el volumen `postgres_data`, y el comando espera a que ambos servicios estén `healthy`. Si falta `.env` o no define la contraseña, Compose aborta con `Run pnpm env:setup first`.

6. **Generar el cliente de Prisma.** Se produce el cliente tipado de Prisma para la API.

   ```sh
   pnpm db:generate
   ```

   Se ejecuta `prisma generate` sobre `apps/api/prisma/schema.prisma`, que declara el proveedor `postgresql` y lee `DATABASE_URL`. Sin este paso la API no compila.

7. **Aplicar las migraciones.** Se crea el esquema con las migraciones versionadas.

   ```sh
   pnpm db:migrate
   ```

   Se ejecuta `prisma migrate deploy` y se aplican las nueve migraciones incluidas. El resultado son las doce tablas del modelo —`Survey`, `User`, `Session`, `Question`, `Response`, `Answer`, `Team`, `TeamMember`, `AccountToken`, `RewardCampaign`, `RewardEntry` y `RewardEvent`— con sus enums e índices. El comando es repetible y omite lo ya aplicado.

8. **Cargar los ejemplos públicos.** Se insertan las cinco encuestas de muestra con respuestas ficticias y resultados completos.

   ```sh
   pnpm --filter @aynik/api examples:seed
   ```

   El script crea una cuenta propietaria y cinco participantes ficticios, y publica las muestras. Es idempotente por título: si una muestra existe, se conserva y no se duplica. Requiere la base migrada y disponible.

9. **Arrancar los procesos de desarrollo.** Se inician la web y la API en paralelo.

   ```sh
   pnpm dev
   ```

   La raíz ejecuta `pnpm -r --parallel dev`. La web queda en `http://localhost:3000` con `next dev --hostname 127.0.0.1`, la API en `http://localhost:3001/api` con recarga automática y Mailpit en `http://localhost:8025`. `Ctrl+C` detiene los dos procesos, no los contenedores.

## 5. Instalación en Linux (entorno de despliegue)

Se aplica a Ubuntu o Debian de 64 bits con `sudo` y se documenta como procedimiento verificable; la comprobación final está en la sección 6.

1. **Instalar utilidades básicas.** Se instalan Git, curl y los certificados raíz.

   ```sh
   sudo apt-get update
   sudo apt-get install -y git curl ca-certificates
   ```

2. **Instalar Node.js 24 desde NodeSource.** Se registra la rama 24 y se instala el paquete.

   ```sh
   curl -fsSL https://deb.nodesource.com/setup_24.x -o /tmp/nodesource_setup.sh
   sudo -E bash /tmp/nodesource_setup.sh
   sudo apt-get install -y nodejs
   node -v
   ```

   Se espera `v24.x`, igual o superior a 24.15.0.

3. **Activar pnpm 11.25.0 con corepack.** Se fija la versión exacta del repositorio.

   ```sh
   sudo corepack enable
   sudo corepack prepare pnpm@11.25.0 --activate
   pnpm -v
   ```

   La salida debe ser `11.25.0`. Si corepack no está disponible, se instala con `sudo npm install -g pnpm@11.25.0`.

4. **Instalar Docker Engine y Compose.** El script oficial instala el motor y el complemento de Compose.

   ```sh
   curl -fsSL https://get.docker.com -o /tmp/get-docker.sh
   sudo sh /tmp/get-docker.sh
   sudo systemctl enable --now docker
   ```

   Luego se ejecuta `sudo usermod -aG docker USUARIO` y se vuelve a iniciar sesión; la comprobación es `docker compose version`.

5. **Obtener el código en el servidor.** Se adopta `/opt/aynik` como ruta de instalación.

   ```sh
   sudo mkdir -p /opt/aynik
   sudo chown "$USER":"$USER" /opt/aynik
   git clone https://github.com/2024107033est-ui/AYNIK.git /opt/aynik
   cd /opt/aynik
   ```

6. **Instalar dependencias, generar entorno y preparar la base.** Se reproduce la secuencia de desarrollo.

   ```sh
   pnpm install --frozen-lockfile
   pnpm env:setup
   docker compose up -d --wait
   pnpm db:generate
   pnpm db:migrate
   ```

   El lockfile congelado impide alterar dependencias y `pnpm env:setup` genera los tres archivos; la base queda migrada. El sembrado es opcional: `pnpm --filter @aynik/api examples:seed`.

7. **Compilar los paquetes.** Se generan los artefactos de la API y de la web.

   ```sh
   pnpm build
   ```

   La raíz ejecuta `pnpm -r build`: la API compila a `apps/api/dist` y la web genera la compilación de producción con `next build --webpack`.

8. **Alternativa: PostgreSQL 17 nativo.** Para prescindir del contenedor de base de datos, se instala el paquete oficial del proyecto PostgreSQL y se crean el rol y la base.

   ```sh
   sudo apt-get install -y postgresql-common
   sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
   sudo apt-get install -y postgresql-17
   sudo -u postgres psql -c "CREATE ROLE aynik LOGIN PASSWORD 'CAMBIAR_ESTA_CLAVE';"
   sudo -u postgres psql -c "CREATE DATABASE aynik OWNER aynik;"
   ```

   Después se edita `apps/api/.env` para que `DATABASE_URL` apunte a `postgresql://aynik:CAMBIAR_ESTA_CLAVE@127.0.0.1:5432/aynik?schema=public` y se levanta solo Mailpit con `docker compose up -d --wait mailpit`; el puerto 5432 sustituye al 55432 del contenedor.

9. **Configurar la API como servicio systemd.** Se crea una unidad que arranca la API con el archivo de entorno del repositorio.

   ```sh
   sudo tee /etc/systemd/system/aynik-api.service > /dev/null <<'EOF'
   [Unit]
   Description=AYNIK API (NestJS)
   After=network.target

   [Service]
   Type=simple
   User=aynik
   WorkingDirectory=/opt/aynik
   EnvironmentFile=/opt/aynik/apps/api/.env
   ExecStart=/usr/bin/pnpm --filter @aynik/api start
   Restart=on-failure

   [Install]
   WantedBy=multi-user.target
   EOF
   sudo systemctl daemon-reload
   sudo systemctl enable --now aynik-api
   ```

   El script `start` ejecuta `node dist/main.js`; la ruta de `pnpm` se ajusta a `command -v pnpm` y el usuario `aynik` debe existir. Se verifica con `systemctl status aynik-api` y `journalctl -u aynik-api`.

10. **Configurar la web como servicio systemd.** Se aplica el mismo esquema al servidor de Next.js.

    ```sh
    sudo tee /etc/systemd/system/aynik-web.service > /dev/null <<'EOF'
    [Unit]
    Description=AYNIK Web (Next.js)
    After=network.target aynik-api.service

    [Service]
    Type=simple
    User=aynik
    WorkingDirectory=/opt/aynik
    EnvironmentFile=/opt/aynik/apps/web/.env.local
    ExecStart=/usr/bin/pnpm --filter @aynik/web start
    Restart=on-failure

    [Install]
    WantedBy=multi-user.target
    EOF
    sudo systemctl daemon-reload
    sudo systemctl enable --now aynik-web
    ```

    El script `start` ejecuta `next start --hostname 127.0.0.1`; ambos servicios se reinician si fallan.

11. **Publicar con Nginx y habilitar TLS.** Se configura un servidor virtual que reenvía el tráfico a los procesos internos.

    ```sh
    sudo apt-get install -y nginx
    sudo tee /etc/nginx/sites-available/aynik > /dev/null <<'EOF'
    server {
      listen 80;
      server_name encuestas.ejemplo.org;

      location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
      }

      location /api/ {
        proxy_pass http://127.0.0.1:3001;
      }
    }
    EOF
    sudo ln -s /etc/nginx/sites-available/aynik /etc/nginx/sites-enabled/aynik
    sudo nginx -t
    sudo systemctl reload nginx
    ```

    El bloque conserva `/api` al reenviar hacia la API. Para TLS se instalan `certbot` y `python3-certbot-nginx` y se ejecuta `sudo certbot --nginx -d encuestas.ejemplo.org`; después se ajustan `API_URL=https://encuestas.ejemplo.org/api` y `SESSION_COOKIE_SECURE=true` en la web, y `CORS_ORIGIN=https://encuestas.ejemplo.org` en la API. Solo se publican 80 y 443; los puertos 3000, 3001 y 55432 permanecen en `127.0.0.1`.

## 6. Verificación de la instalación

El diagnóstico integrado reúne el estado de archivos, contenedores y rutas HTTP principales.

```sh
pnpm run doctor
```

Imprime la versión de Node, marca `OK` o `MISSING` para `.env`, `apps/api/.env` y `apps/web/.env.local`, muestra estado y salud de `postgres` y `mailpit`, y consulta `http://localhost:3000/`, `http://localhost:3001/api/ready` y `http://localhost:8025/readyz`. Devuelve código 1 si algo falta o no responde.

Después se ejecutan las comprobaciones estáticas y las pruebas.

```sh
pnpm typecheck
pnpm test
pnpm format:check
pnpm --filter @aynik/api test:integration
```

`typecheck` verifica los tres paquetes sin emitir archivos; `test` ejecuta las pruebas unitarias; `format:check` valida Prettier; y la prueba de integración cubre autenticación, encuestas, respuestas, equipos, seguridad de cuenta, funciones web, ejemplos y estadística contra la base migrada. Los recorridos HTTP con cuentas temporales se validan con la prueba web, que espera a que ambos servicios respondan.

```sh
pnpm --filter @aynik/api test:web
```

Con los procesos en marcha se comprueban los endpoints de salud: `/api/health` confirma el proceso de la API y `/api/ready` confirma también PostgreSQL. Una respuesta distinta de 200 en el segundo indica un problema de base o de migraciones.

```sh
curl -fsS http://localhost:3001/api/health
curl -fsS http://localhost:3001/api/ready
```

La comprobación se cierra con `pnpm build`, que debe terminar sin errores, y con `pnpm db:backup`, que genera un volcado en `backups/` y lo restaura en una base temporal aislada antes de informar el nombre del archivo. Un respaldo previo puede verificarse con `pnpm db:backup:verify backups/ARCHIVO.dump`.

## 7. Instalación de la aplicación móvil (PWA)

La aplicación móvil no es un paquete nativo: es una aplicación web progresiva servida por Next.js. El manifiesto `apps/web/public/manifest.json` declara el nombre `AYNIK - Encuestas colaborativas`, el nombre corto `AYNIK`, el idioma `es`, el modo `standalone`, la URL de inicio `/` y los iconos de 192 y 512 píxeles. Esas declaraciones permiten instalar la web y abrirla sin la barra del navegador.

La instalación solo funciona sobre la compilación de producción. El componente `ServiceWorker` registra `/sw.js` únicamente cuando `NODE_ENV` es `production`; el servidor de desarrollo no habilita el trabajador de servicio ni el modo sin conexión. Primero se compila y después se arranca la web.

```sh
pnpm --filter @aynik/web build
pnpm --filter @aynik/web start
```

El trabajador almacena en caché la raíz `/`, el manifiesto y los iconos, y excluye las peticiones a `/api/`, de modo que los datos de encuestas y resultados siempre se solicitan a la red. El requisito de contexto seguro es estricto: la instalación se ofrece en `http://localhost` o en un origen HTTPS válido, no en una dirección IP por HTTP. Como los procesos se enlazan a `127.0.0.1`, el acceso desde un teléfono exige publicar la web con Nginx y certificado. En Android, con Chrome, se abre el sitio, se despliega el menú y se elige «Instalar aplicación». En iOS, con Safari, se abre el sitio, se pulsa Compartir y se elige «Añadir a pantalla de inicio». La aplicación se abre a pantalla completa y se actualiza al recargar con conexión.

## 8. Solución de problemas

**Docker Desktop apagado o `docker` no reconocido.** El diagnóstico imprime `Docker Compose is unavailable or not running.` y la base no arranca. Se abre Docker Desktop, se espera al motor y se repite `docker compose up -d --wait`. En Windows, `doctor` usa `C:\Program Files\Docker\Docker\resources\bin\docker.exe` si existe.

**Puerto ocupado en 3000, 3001 o 55432.** El síntoma es un error de enlace o un contenedor que no inicia. En Windows se consultan los procesos con `Get-NetTCPConnection -LocalPort 3000,3001,55432 -State Listen`; en Linux, con `sudo ss -ltnp | grep -E ':(3000|3001|55432)'`. Si el ocupado es 55432, se cambia `POSTGRES_PORT` en `.env`, se actualiza el puerto en `DATABASE_URL` y se recrea el contenedor. Si es 3001 o 3000, se cambia `PORT` o el puerto de la web y se ajustan `CORS_ORIGIN` y `API_URL`.

**Error de conexión con Prisma.** Los códigos `P1001` o `P1000` indican base inalcanzable o credenciales incorrectas. Se comprueba con `docker compose ps` que `postgres` esté `healthy`, que `DATABASE_URL` use `127.0.0.1:55432` y que la contraseña coincida con `.env`; usuario y base son `aynik`. Los registros se consultan con `docker compose logs postgres`.

**Migraciones pendientes.** Tras `git pull`, la API puede devolver errores de tablas o columnas inexistentes. Se aplican con `pnpm db:migrate` y se inspeccionan con `pnpm --filter @aynik/api exec prisma migrate status`. La validación del esquema es `pnpm --filter @aynik/api db:validate` y la comprobación funcional, `pnpm --filter @aynik/api db:check`.

**Archivos de entorno existentes al repetir `env:setup`.** El script detecta cualquiera de los tres archivos y aborta con `Existing environment detected; preserve it and configure manually.`; no sobrescribe credenciales. Para regenerarlos se respalda la base con `pnpm db:backup`, se eliminan los tres archivos y se repite el comando; como la contraseña cambia, la base existente deja de aceptar la conexión salvo que se recree el volumen con `docker compose down -v`, operación que borra todos los datos.

**Qué hace `pnpm run doctor`.** Ejecuta `scripts/doctor.cjs`, que no modifica nada. Comprueba la versión de Node; la presencia de `.env`, `apps/api/.env` y `apps/web/.env.local`; el estado de Compose y la salud de `postgres` y `mailpit`; y la respuesta HTTP de la web, de la API y de Mailpit. Devuelve cero si todo responde y uno si algo falla. Con PostgreSQL nativo señalará la infraestructura de contenedores como ausente aunque la API funcione; en ese caso se valida con `curl` y `systemctl`.

## 9. Desinstalación y mantenimiento

La detención habitual no elimina datos. `Ctrl+C` interrumpe los procesos de desarrollo y `docker compose down` detiene y elimina contenedores y red, pero conserva el volumen `postgres_data`. No debe añadirse `-v` salvo que se pretenda una eliminación total, porque suprime el volumen y con él las encuestas, las cuentas y los resultados.

```sh
docker compose down
```

Para retirar el software de un equipo de desarrollo se eliminan los archivos de entorno, los artefactos de compilación y las dependencias descargadas. Los respaldos de `backups/` deben trasladarse antes si contienen datos necesarios, porque el directorio está excluido de Git. En Linux se deshabilitan y eliminan las unidades de systemd, se retira el sitio de Nginx y, si se usó PostgreSQL nativo, se eliminan la base y el rol.

```sh
sudo systemctl disable --now aynik-web aynik-api
sudo rm /etc/systemd/system/aynik-web.service /etc/systemd/system/aynik-api.service
sudo rm /etc/nginx/sites-enabled/aynik /etc/nginx/sites-available/aynik
sudo systemctl reload nginx
```

El mantenimiento sigue un orden fijo. Antes de actualizar se genera un respaldo y se verifica; después se ejecutan `pnpm install --frozen-lockfile`, `pnpm db:migrate`, `pnpm build` y el reinicio de los servicios, sin editar las migraciones. Periódicamente conviene ejecutar `pnpm run doctor`, `pnpm audit --prod --audit-level high` y `pnpm format:check`, y revisar los registros con `journalctl -u aynik-api` y `journalctl -u aynik-web`. Las imágenes se actualizan con `docker compose pull` y `docker compose up -d --wait`; la etiqueta mayor de PostgreSQL, fijada en 17, no debe cambiarse sin un procedimiento de actualización de la base y un respaldo verificado.
