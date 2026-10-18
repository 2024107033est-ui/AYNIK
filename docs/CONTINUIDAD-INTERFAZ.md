# Continuidad de interfaz · 18 de octubre de 2026

## Alcance autorizado

Interacciones, navegación móvil, botones, descargas CSV/Excel/PDF y presentación de ejemplos/resultados. Conservar verde AYNIK, datos y permisos. Sin escritorio, nueva identidad, pagos automáticos ni publicación externa.

## Implementado

- Navegación adaptable con botón Menú, estado expandido, cierre con Escape y pulsación fuera, retorno de foco al botón con Escape y páginas activas anidadas.
- Panel común de exportaciones en muestras públicas y resultados privados: tres formatos, descripciones, estado de preparación, bloqueo de doble descarga, aviso de finalización y errores de conexión/sesión/permisos. Tiempo máximo de 60 segundos; rechaza HTML/JSON y archivos vacíos.
- Enlaces directos a preguntas/resultados en ejemplos; catálogo con jerarquía visual y acciones alineadas.
- Confirmación visible al copiar enlaces, tamaños táctiles, estados deshabilitados y respeto de movimiento reducido.
- Texto de publicación corregido para encuestas con recompensas: condiciones y preguntas se bloquean al publicar.

## Verificaciones

- Cinco pruebas unitarias web pasan, incluyendo archivos binarios y errores de exportación.
- TypeScript y compilación final correctos. 33 pruebas HTTP/SMTP pasan, incluyendo permisos y descargas reales CSV/Excel/PDF. Formato completo correcto. Se reinició el servidor web con la compilación actual.
- Servicios frontend, API/PostgreSQL y correo local responden HTTP 200.
- Revisión visual completada después de que el usuario volvió a cargar la web: menú a 390 px, Escape con retorno de foco, salida con Tab, enlaces a resultados y panel de formatos a 1280 px. CSV descargado con nombre por encuesta; Excel y PDF confirmados en la interfaz. Se restableció el tamaño del navegador. Evidencia local ignorada: backups/rewards-qa/interfaz-exportaciones.png.

## Próxima ejecución

Alcance implementado y revisión visual completada. Verificar el commit/push y CI de esta entrega; si pasan, pausar la automatización y no añadir tareas nuevas. No volver a sembrar muestras ni modificar datos.

## Ajustes tras revisión de código

- Descargas cancelables; se abortan al salir de la página y una petición antigua no cambia el estado de una descarga nueva. Archivos identificados por encuesta.
- Menú móvil se cierra al salir con Tab; Mi espacio permanece seleccionado en las páginas del equipo, sin marcar varias secciones a la vez.
- Seis pruebas web unitarias pasan. La prueba nueva cubre rutas anidadas y límites de segmentos.
- El usuario volvió a abrir la web y se pudo realizar la revisión visual sin eludir ninguna restricción.
- Compilación, tipos y formato correctos. 33 pruebas HTTP/SMTP pasan tras el reinicio de la versión actual. No se probaron manualmente cancelación y tiempo de espera con una conexión lenta; su control de solicitudes se revisó en código.
