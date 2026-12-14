# Manuales de AYNIK

Documentación operativa del sistema, preparada para impresión y entrega. Los documentos se generan a partir de los archivos Markdown de esta carpeta y se distribuyen en dos tamaños de página:

- `A4/`: tamaño carta de oficina (210 × 297 mm), para lectura en pantalla o impresión convencional.
- `A5/`: tamaño de libreta pequeña (148 × 210 mm), para encuadernar en un archivador «pioner» pequeño.

| Código | Documento | Fuente | Contenido |
| --- | --- | --- | --- |
| AYNIK-MAN-01 | Manual de instalación | [`manual-instalacion.md`](manual-instalacion.md) | Requisitos, instalación en Windows y Linux, verificación, instalación de la PWA y solución de problemas. |
| AYNIK-MAN-02 | Manual de configuración | [`manual-configuracion.md`](manual-configuracion.md) | Arquitectura, variables de entorno, base de datos, correo, seguridad, copias de seguridad e integración continua. |
| AYNIK-MAN-03 | Manual de uso | [`manual-uso.md`](manual-uso.md) | Perfiles, creación de encuestas, publicación, resultados, exportaciones, equipos, recompensas y uso desde el teléfono. |

Cada manual se entrega en `.docx` (editable) y `.pdf` (impresión), en las carpetas `A4` y `A5`. Las capturas de la interfaz y el diagrama de arquitectura están en `figuras/` y se tomaron de la aplicación en ejecución.

## Regenerar los documentos

Los archivos Markdown son la fuente única. Para reconstruir el DOCX y el PDF se usa el mismo procedimiento:

1. Exportar el Markdown a DOCX con la plantilla institucional (portada, índice automático, encabezado y pie con numeración).
2. Actualizar el índice y exportar el PDF desde el procesador de texto.

El generador mantiene el estilo del proyecto: Arial 11 pt en cuerpo, títulos en verde azulado `#0d9488`, tablas con cabecera coloreada y bloques de código en Consolas.

## Nota de entrega

Antes de imprimir, complete en la portada los campos de docente e integrantes. Los documentos no incluyen capturas de pantalla: describen la interfaz por ruta y nombre de sección para evitar figuras desactualizadas.
