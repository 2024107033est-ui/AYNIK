# AYNIK

Encuestas colaborativas para proyectos académicos, empresas y comunidades.

**MVP web · Versión 0.1.0**

## Funciones

- Registro, ingreso, verificación de correo, recuperación de contraseña y gestión de sesiones.
- Creación de encuestas con plantillas, recomendaciones, preguntas editables, duplicación y vista previa.
- Texto, selección única y múltiple, escalas de satisfacción, estrellas, NPS, números y fechas.
- Publicación, participación con o sin cuenta, cierre por fecha o cupo y enlace compartible con QR.
- Equipos con permisos de lectura y edición.
- Resultados, tablas de frecuencias, estadística descriptiva y resúmenes CSV, Excel y PDF.
- Instalación como aplicación móvil (PWA) en Android e iOS, con funcionamiento sin conexión para la navegación básica.
- Cinco ejemplos públicos con datos ficticios y resultados completos.
- Sorteos y recompensas de pago manual con condiciones, plazos y seguimiento de entregas y reclamaciones.

## Requisitos

Node.js >=24.15, pnpm 11.25, Docker Desktop con Compose v2 y Git.

| Componente       | Tecnología                             | Dirección local           |
| ---------------- | -------------------------------------- | ------------------------- |
| Web              | Next.js 16, TypeScript, Tailwind CSS 4 | http://localhost:3000     |
| API              | NestJS 12, TypeScript, Prisma 6        | http://localhost:3001/api |
| Base de datos    | PostgreSQL 17                          | localhost:55432           |
| Buzón de pruebas | Mailpit                                | http://localhost:8025     |

El código web está en `apps/web`, la API en `apps/api` y los componentes compartidos en `packages/ui`.

## Primera instalación

Desde la raíz del repositorio:

```sh
pnpm install
pnpm env:setup
docker compose up -d --wait
pnpm db:generate
pnpm db:migrate
pnpm dev
```

La configuración inicial crea contraseñas aleatorias en archivos locales ignorados por Git y conserva los entornos existentes. No subas archivos `.env` ni credenciales al repositorio.

Para cargar las cinco muestras, ejecuta una vez:

```sh
pnpm --filter @aynik/api examples:seed
```

## Arranque habitual

Abre Docker Desktop y, desde la raíz del proyecto, ejecuta:

```sh
docker compose up -d --wait
pnpm dev
```

Abre http://localhost:3000. Mantén abierta la terminal mientras uses la aplicación. Para detener los procesos web y API pulsa `Ctrl+C`; `docker compose down` detiene los contenedores conservando los datos. No añadas `-v`, porque eliminaría el volumen de la base de datos.

## Rutas principales

| Ruta                               | Uso                             |
| ---------------------------------- | ------------------------------- |
| `/encuestas`                       | Encuestas publicadas            |
| `/ejemplos`                        | Muestras y resultados ficticios |
| `/registrarse`, `/ingresar`        | Acceso                          |
| `/panel`                           | Espacio personal                |
| `/panel/encuestas/nueva`           | Crear encuesta                  |
| `/panel/encuestas/[id]/editar`     | Editor                          |
| `/panel/encuestas/[id]/resultados` | Resultados autorizados          |
| `/panel/equipos`                   | Colaboración                    |
| `/panel/recompensas`               | Seguimiento de incentivos       |
| `/panel/cuenta`                    | Seguridad de la cuenta          |

## Aplicación móvil (PWA)

La versión móvil es una aplicación web progresiva servida por Next.js, no un paquete nativo. El manifiesto vive en `apps/web/public/manifest.json`, el trabajador de servicio en `apps/web/public/sw.js` y los iconos en `apps/web/public/icons`. El service worker solo se registra con `NODE_ENV=production`, por lo que la instalación se prueba con la compilación de producción:

```sh
pnpm --filter @aynik/web build
pnpm --filter @aynik/web start
```

Para abrir la aplicación a un dispositivo de la misma red se usa `start:lan`, que escucha en `0.0.0.0` y muestra la dirección del equipo:

```sh
pnpm --filter @aynik/web start:lan
```

La instalación exige contexto seguro. Hay tres formas de mostrarla:

| Escenario | Procedimiento | Instalación |
| --- | --- | --- |
| Mismo equipo | Chrome en `http://localhost:3000`, `Ctrl+Shift+M` para simular un teléfono; **Application** muestra el manifiesto y el service worker. | Desde el icono de la barra de direcciones, en ventana independiente. |
| Teléfono en la red local | `start:lan` y abrir `http://IP_DEL_EQUIPO:3000`. | Requiere habilitar el origen en `chrome://flags/#unsafely-treat-insecure-origin-as-secure`. |
| Teléfono con HTTPS | `cloudflared tunnel --url http://localhost:3000` y abrir la dirección `https://...trycloudflare.com`. | Directa: aparece «Instalar aplicación» en Chrome y «Añadir a pantalla de inicio» en Safari. |

La aplicación se abre a pantalla completa y las rutas de `/api/` nunca se almacenan en caché.

## Encendido y apagado

Para usar AYNIK hay que iniciar dos cosas: los contenedores con PostgreSQL y Mailpit, y los procesos de la web y la API.

```sh
docker compose up -d --wait   # base de datos y buzón de correo
pnpm dev                      # web en 3000 y API en 3001
```

Para apagar, se pulsa `Ctrl+C` en la terminal de `pnpm dev` y después:

```sh
docker compose down
```

`down` elimina los contenedores y conserva el volumen con las encuestas. No se usa `-v`: esa opción borra la base de datos. Los datos, las cuentas y las encuestas permanecen entre sesiones; solo hay que volver a levantar los contenedores para verlos.

## Manuales

La documentación operativa para entrega está en [`docs/manuales`](docs/manuales/README.md), en Markdown, DOCX y PDF:

- [Manual de instalación](docs/manuales/manual-instalacion.md): requisitos, instalación en Windows y Linux, verificación y solución de problemas.
- [Manual de configuración](docs/manuales/manual-configuracion.md): arquitectura, variables de entorno, base de datos, correo, seguridad y respaldos.
- [Manual de uso](docs/manuales/manual-uso.md): creación de encuestas, publicación, resultados, equipos y uso desde el teléfono.
- [Guion de sustentación](docs/manuales/guion-sustentacion.md): demostración de siete minutos, encendido, apagado y comportamiento de la app instalada.

## Verificación y mantenimiento

```sh
pnpm typecheck
pnpm test
pnpm --filter @aynik/api test:integration
pnpm --filter @aynik/api build
pnpm --filter @aynik/web build
pnpm format:check
pnpm --filter @aynik/api db:validate
pnpm run doctor
```

Con la web y la API en ejecución, `pnpm --filter @aynik/api test:web` verifica los recorridos HTTP con cuentas temporales. GitHub Actions ejecuta las comprobaciones en cada push y pull request.

`/api/health` comprueba el proceso de la API; `/api/ready` comprueba también PostgreSQL.

```sh
pnpm db:backup
pnpm db:backup:verify backups/ARCHIVO.dump
```

Las copias contienen datos privados y están excluidas de Git. Las migraciones están versionadas; aplícalas con `pnpm db:migrate` después de actualizar el proyecto.

## Guías

- [Funciones web y reglas de participación](docs/WEB-ETAPA-1-10.md).
- [Creador de preguntas](docs/CREADOR-GUIADO.md).
- [Editor, tablas e interpretación estadística](docs/EDITOR-Y-ESTADISTICA.md).
- [Ejemplos y recompensas](docs/EJEMPLOS-Y-RECOMPENSAS.md).
- [Duplicación de encuestas](docs/MEJORAS-REUTILIZACION.md).

## Alcance de la versión

El [informe académico y guion de sustentación](docs/academico/README.md) relacionan el MVP con requisitos, UML, arquitectura e interfaz para las semanas 1 a 8 de Ingeniería de Software.

La aplicación está configurada para uso local. La operación pública requiere dominio, TLS, un proveedor SMTP y configuración de respaldo y secretos; usa `SESSION_COOKIE_SECURE=true` con HTTPS. Mailpit captura los mensajes únicamente para pruebas locales.

Las recompensas se entregan manualmente: AYNIK registra compromisos y seguimiento, sin custodiar ni transferir dinero. Los resultados exportados son agregados; no incluyen identidades ni textos individuales. El análisis es descriptivo y no incluye correlaciones, ANOVA ni pruebas de hipótesis.

Los documentos `HITO-*` conservan el historial técnico y no definen el alcance actual. El cliente de escritorio existente queda fuera del MVP web.
