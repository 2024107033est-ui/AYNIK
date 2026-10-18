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
- Revisión visual pendiente: la política de seguridad del navegador rechazó acceder a la pestaña existente por protocolo no permitido (página de error). No evadir el bloqueo; el usuario puede abrir de nuevo http://localhost:3000/ejemplos. No afirmar que se verificó visualmente.

## Próxima ejecución

Comprobar git status y este documento. Completar únicamente verificaciones pendientes, revisión visual si está autorizada/disponible, commit/push y CI. No volver a sembrar muestras ni modificar datos. La automatización ya está activa y comprueba cuota antes de reanudar. Al completar el alcance, pausarla.
