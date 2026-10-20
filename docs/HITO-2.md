# Hito 2: cuentas y acceso

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

El siguiente paso a partir de los fundamentos es que cada persona pueda crear una cuenta y entrar a su propio espacio. Las pantallas de acceso dejan de ser marcadores: usan la API de NestJS y PostgreSQL mediante Prisma.

## Alcance

- Registro con nombre, correo y contraseña; correo normalizado y único.
- Ingreso con mensaje genérico cuando el correo o la contraseña son incorrectos.
- Cuenta visible en el panel y navegación con el nombre de la persona.
- Panel protegido en el servidor, incluyendo sesiones inválidas o vencidas.
- Cierre de sesión que revoca el acceso en la base de datos y elimina la cookie.
- Estado de envío, mensajes accesibles y errores de conexión en los formularios.
- Diseño adaptable con la identidad AYNIK y primaria #0D9488.

## Persistencia y seguridad

La migración `20261013000200_accounts` añade `User` y `Session` sin eliminar `Survey` ni sus datos. Las contraseñas usan scrypt con sal aleatoria, N=131072, r=8 y p=1. Se comparan con timingSafeEqual y también se realiza el trabajo de derivación para correos inexistentes.

Cada sesión recibe un token aleatorio de 256 bits. PostgreSQL almacena solo su resumen SHA-256, la cuenta asociada y una fecha de expiración de siete días. El token no aparece en la respuesta JSON que recibe el navegador ni en el HTML del panel. Cada ingreso genera una sesión independiente; cerrar una sesión no cierra otros dispositivos. Las sesiones vencidas se eliminan al siguiente ingreso de esa cuenta.

Next.js actúa como intermediario de autenticación: conserva el token en una cookie HttpOnly, SameSite=Lax y con expiración. Las operaciones que cambian cookies exigen el mismo Origin que la petición. API_URL es configuración de servidor. SESSION_COOKIE_SECURE es true por defecto; el generador la establece en false únicamente para el HTTP local. En HTTPS usa true.

NestJS valida los cuerpos con esquemas estrictos, rechaza propiedades adicionales y limita el registro a 5 intentos y el ingreso a 8 intentos por minuto y origen de red. El límite reside en memoria de una instancia; como Next.js llama a la API desde localhost, los usuarios locales comparten ese presupuesto. Un despliegue con múltiples instancias necesitará almacenamiento compartido y una política de IP confiable.

## Rutas

| Servicio | Ruta                      | Comportamiento                                    |
| -------- | ------------------------- | ------------------------------------------------- |
| Web      | `/registrarse`            | Crear cuenta e iniciar sesión                     |
| Web      | `/ingresar`               | Ingresar; si hay sesión válida redirige al panel  |
| Web      | `/panel`                  | Mostrar la cuenta; sin sesión redirige al ingreso |
| Web      | `POST /api/auth/register` | Intermediario para registrar y establecer cookie  |
| Web      | `POST /api/auth/login`    | Intermediario para ingresar y establecer cookie   |
| Web      | `POST /api/auth/logout`   | Revocar sesión y borrar cookie                    |
| API      | `POST /api/auth/register` | Registrar cuenta y emitir sesión                  |
| API      | `POST /api/auth/login`    | Validar credenciales y emitir sesión              |
| API      | `GET /api/auth/me`        | Cuenta pública de la sesión Bearer                |
| API      | `POST /api/auth/logout`   | Revocar la sesión Bearer                          |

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

La prueba de integración de la API usa PostgreSQL real para comprobar registro, duplicados, credenciales incorrectas, separación de cuentas, revocación y vencimiento. Genera contraseñas aleatorias en memoria y elimina solo las cuentas creadas por la prueba.

Con frontend y API iniciados:

```sh
pnpm --filter @aynik/api test:web
```

La prueba HTTP del frontend comprueba la redirección del panel, rechazo de otros orígenes, cookie protegida, ausencia de tokens en JSON/HTML, ingreso, cierre de sesión y expiración. GitHub Actions ejecuta estas comprobaciones con servicios reales.

## Continuidad

El próximo hito funcional es vincular las encuestas a sus propietarios y permitir crear, editar, publicar y cerrar encuestas. La colaboración y los equipos pueden construirse después sobre esa propiedad. La recuperación de contraseña y la verificación de correo todavía no están implementadas; no se envían correos ni se considera el correo una identidad verificada.

Fuentes de implementación: [cookies de Next.js](https://nextjs.org/docs/app/api-reference/functions/cookies), [límites de NestJS](https://docs.nestjs.com/security/rate-limiting) y [almacenamiento de contraseñas de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
