# Reutilización de encuestas

El creador puede duplicar una encuesta propia desde su detalle, tanto en borrador como publicada o cerrada. La copia se abre en el editor y contiene el título (con prefijo «Copia de», hasta 200 caracteres), descripción y preguntas ordenadas con sus tipos, opciones y obligatoriedad.

Cada copia empieza en DRAFT, versión 1, con identificadores nuevos y sin equipo, respuestas ni resultados. No se modifica la encuesta original. Los lectores y editores de un equipo no pueden duplicar encuestas ajenas.

La API exige sesión, cuerpo estricto con versión y autorización del creador. La transacción bloquea el origen y verifica la versión para evitar copiar silenciosamente preguntas modificadas por otro editor. El frontend exige origen propio y desactiva el botón durante la solicitud. Ante un fallo de red, revisar Mi espacio antes de reintentar: una repetición de la solicitud puede crear otra copia.

También se ajustaron los estados sin resultados de búsqueda para ofrecer limpiar los filtros, sin confundirlos con una cuenta o catálogo vacíos.

Verificación: integración con PostgreSQL (permisos, versión, independencia, encuestas publicadas/cerradas con respuestas) y recorrido HTTP del frontend (sesión, origen, rol y editor de la copia).
