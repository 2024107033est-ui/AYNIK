# Hito 7: descubrimiento, exportación y experiencia visual

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

## Funciones

- Búsqueda por título y descripción en el catálogo público y en el panel. Hasta 100 caracteres, con validación en el servidor.
- Filtros de borradores, publicadas y cerradas en el panel, siempre limitados a encuestas propias o compartidas. La paginación conserva la búsqueda y el estado.
- Descarga del resumen CSV desde resultados, con autorización idéntica a la consulta. Incluye recuentos, omisiones, selección por opción y porcentajes; excluye textos recibidos e identidades.
- El CSV usa UTF-8 con marca de codificación y comillas escapadas. Los valores de usuario que podrían convertirse en fórmulas llevan un prefijo de texto.
- Portada actualizada con una encuesta ilustrativa identificada como ejemplo, pasos de uso y acceso a equipos.
- Enlace para saltar al contenido, navegación con página activa, controles de foco, adaptación a móvil y respeto a preferencia de movimiento reducido.

## Rutas y comprobaciones

`/encuestas?q=tema`, `/panel?q=tema&status=DRAFT` y `/api/surveys/[id]/export`.

La API entrega el archivo mediante `GET /api/surveys/:id/results.csv`. No requiere ni revela identificadores de participantes.

Las pruebas verifican aislamiento en búsquedas, consultas inválidas, permisos del CSV, conservación de UTF-8 al pasar por el frontend y neutralización de fórmulas. La compilación, tipos y los recorridos de los hitos anteriores se vuelven a comprobar.

## Límites

El buscador utiliza coincidencias en texto, sin relevancia semántica ni índices especializados. El CSV es un resumen agregado; para leer textos se utiliza la página de resultados. No se incluyen exportaciones individuales ni archivos con datos personales.
