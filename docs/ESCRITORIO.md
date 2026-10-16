# AYNIK para escritorio conectado

Cliente Windows x64 basado en Electron. Reutiliza la aplicación web, las cuentas y la API del servidor elegido. No incluye PostgreSQL, Docker ni una copia local de encuestas. El servidor puede estar en este equipo durante las pruebas o alojado en Internet para uso compartido.

## Probar desde el proyecto

1. Iniciar el servidor web/API y PostgreSQL como indica el README.
2. Ejecutar `pnpm desktop:start`.
3. Introducir `http://localhost:3000` y pulsar **Conectar a AYNIK**.
4. Ingresar con una cuenta existente. La sesión de escritorio es independiente de la del navegador.

En un despliegue real, introducir la dirección HTTPS del frontend. No usar la URL interna de la API ni añadir /panel. La aplicación recuerda el último servidor y permite cambiarlo desde **AYNIK → Cambiar servidor**. Al fallar la conexión muestra una pantalla para reintentar.

## Generar Windows

- `pnpm desktop:pack`: carpeta ejecutable `apps/desktop/release/win-unpacked/AYNIK.exe`.
- `pnpm desktop:dist`: instalador `apps/desktop/release/AYNIK-0.1.0-Windows-x64.exe`.
- El instalador permite elegir carpeta y crea accesos directos. No requiere Node.js ni Docker en el equipo del participante cuando usa un servidor remoto.
- Para trasladar la versión sin instalar, copiar toda la carpeta win-unpacked, no solo su EXE.
- Los binarios no se guardan en Git ni se publican automáticamente.

## Comportamiento y límites

La web se ejecuta sin Node.js, sin preload con acceso nativo, con sandbox, aislamiento de contexto y seguridad del navegador activados. El puente de configuración existe solo en la pantalla local y valida el emisor de cada mensaje. Se permiten HTTPS y, solo para pruebas locales, HTTP en loopback. No se aceptan credenciales ni tokens en la dirección del servidor.

Las sesiones se separan por origen. Cambiar servidor no cierra la sesión anterior; usar **Cerrar sesión** en AYNIK para revocarla. La configuración y las sesiones se conservan en el perfil local de la aplicación. La desinstalación conserva ese perfil. No se guardan contraseñas en connection.json, solo la URL base.

Se bloquean navegación fuera del origen, webviews y permisos de dispositivo. Los enlaces HTTPS externos requieren confirmación antes de abrirse en el navegador. El resumen CSV del mismo servidor usa el diálogo Guardar de Windows. Otros tipos de descarga se bloquean.

No hay modo sin conexión, sincronización offline, actualizaciones automáticas ni protocolos personalizados para abrir enlaces de recuperación directamente en la app. Los enlaces de correo pueden abrirse en el navegador; la contraseña actualizada sirve también para escritorio.

El instalador de esta etapa no tiene firma de código. Antes de distribuir públicamente faltan el servidor HTTPS, correo real, firma del instalador y una estrategia de actualizaciones. No se han contratado certificados ni servicios.

## Validación

`pnpm --filter @aynik/desktop test` comprueba políticas de URL, separación de sesiones, descargas y preferencias de seguridad.
`pnpm --filter @aynik/desktop test:smoke` requiere localhost:3000 y ejecuta la aplicación con un perfil temporal aislado: prueba conexión, navegación, configuración y ausencia de acceso nativo en la web. Capturas y perfil de prueba quedan en test-output, excluido de Git.

Fuentes de implementación: [seguridad de Electron](https://www.electronjs.org/docs/latest/tutorial/security), [eventos de navegación](https://www.electronjs.org/docs/latest/api/web-contents), [instaladores NSIS](https://www.electron.build/docs/nsis/).

El empaquetador reutiliza el binario local de Electron. En Windows copia las plantillas de electron-builder a build-cache para evitar el límite de rutas largas de NSIS; no modifica las dependencias instaladas. Esa caché está excluida de Git y del instalador.
