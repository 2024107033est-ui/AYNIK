# Hito 6: verificación de correo y recuperación de acceso

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

## Recorridos

- `/panel/cuenta`: estado del correo y solicitud de verificación para la cuenta autenticada.
- `/verificar-correo`: confirmación explícita desde el enlace recibido. Visitar la página no consume el enlace.
- `/recuperar-contrasena`: solicitud pública de recuperación con respuesta genérica para correos existentes y desconocidos.
- `/restablecer-contrasena`: nueva contraseña y confirmación; cierra todas las sesiones previas, sin iniciar sesión automáticamente.

La verificación es informativa en esta etapa: las cuentas anteriores mantienen el acceso y no se bloquean publicaciones existentes. El registro conserva su comportamiento; la persona solicita el correo desde «Seguridad de mi cuenta».

## Protecciones

Enlaces aleatorios de 256 bits, con resumen SHA-256 almacenado en PostgreSQL. Verificación: 24 horas. Recuperación: 30 minutos. Un solo uso y una solicitud por minuto para cada cuenta y propósito. Los endpoints limitan intentos por IP. Los mensajes públicos no incluyen enlaces ni tokens.

El token viaja en el fragmento del enlace (`#token`), no en la consulta HTTP. El navegador lo retira de la barra al cargar y solo lo envía en un POST explícito. Todas las mutaciones del frontend comprueban el origen. Los cambios de contraseña y la creación de sesiones se serializan para evitar que un ingreso iniciado con la contraseña anterior sobreviva a un restablecimiento.

La recuperación responde con el mismo mensaje para cuentas existentes y ausentes, con un tiempo mínimo para solicitudes rápidas. No garantiza indistinguibilidad temporal ante fallos o retrasos SMTP. Un fallo de entrega elimina el token generado; no se registra su contenido ni se afirma al cliente público que la dirección existe. No hay cola persistente ni reintentos de correo en segundo plano.

## Correo de desarrollo

`docker compose up -d --wait` inicia PostgreSQL y Mailpit. El buzón está en <http://localhost:8025> y SMTP escucha en `127.0.0.1:1025`. Los mensajes quedan en el equipo; no se envían a proveedores externos. No se configura relay. Se conservan hasta 200 mensajes, sin volumen persistente de correo.

La API usa `MAIL_MODE=local` por defecto fuera de producción. El origen de los enlaces procede de `WEB_ORIGIN`, nunca de cabeceras enviadas por el visitante.

## Configuración externa pendiente

Para correos reales, configurar fuera del repositorio:

```dotenv
MAIL_MODE=smtp
WEB_ORIGIN=https://tu-dominio.example
MAIL_FROM=cuentas@tu-dominio.example
SMTP_HOST=smtp.tu-proveedor.example
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=CONFIGURAR_EN_GESTOR_DE_SECRETOS
SMTP_PASSWORD=CONFIGURAR_EN_GESTOR_DE_SECRETOS
```

SMTP externo exige TLS/STARTTLS, credenciales y enlaces HTTPS. `NODE_ENV=production` rechaza el buzón local. No desactivar validación de certificados. Configurar además dominio remitente, SPF/DKIM/DMARC y límites del proveedor antes de uso público. No se han creado ni contratado servicios externos.

## Verificación

Pruebas unitarias para configuración SMTP, integración PostgreSQL para caducidad, uso único concurrente, revocación de sesiones, contraseña anterior y fallo de entrega. La prueba HTTP usa SMTP real contra Mailpit, consulta únicamente los mensajes de la cuenta temporal y los elimina por identificador al terminar.

Ejecutar los comandos habituales `pnpm test`, `pnpm --filter @aynik/api test:integration`, `pnpm build` y, con ambos servicios iniciados, `pnpm --filter @aynik/api test:web`. Esta última prueba requiere Mailpit local.

Referencias de implementación: [SMTP de Nodemailer](https://nodemailer.com/smtp), [Docker de Mailpit](https://mailpit.axllent.org/docs/install/docker/) y [API de Mailpit](https://mailpit.axllent.org/docs/api-v1/).
