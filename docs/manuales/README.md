# Manuales de AYNIK

Documentación operativa del sistema, preparada para impresión y entrega. Los documentos se generan a partir de los archivos Markdown de esta carpeta y se distribuyen en dos tamaños de página:

- `A4/`: tamaño de oficina (210 × 297 mm), para lectura en pantalla o impresión convencional.
- `A5/`: tamaño de libreta pequeña (148 × 210 mm), para encuadernar en un archivador «pioner» pequeño.

## Datos de la entrega

| Campo | Valor |
| --- | --- |
| Curso | Gestión de TI |
| Equipo | AYNIK |
| Líder y analista | Cáceres Pacuri Jhoselynne Franzsheszka |
| Arquitecto y coordinador técnico | Mamani Ojeda Brayan Omar |
| Frontend y UX/UI | Sánchez Moreno Mamani Danna |
| Backend y base de datos | Yucra Humpire Jhon Gary |
| Docente | Completar antes de imprimir |

## Documentos

| Código | Documento | Fuente | Contenido |
| --- | --- | --- | --- |
| AYNIK-MAN-01 | Manual de instalación | [`manual-instalacion.md`](manual-instalacion.md) | Requisitos, instalación en Windows y Linux, verificación, instalación de la PWA y solución de problemas. |
| AYNIK-MAN-02 | Manual de configuración | [`manual-configuracion.md`](manual-configuracion.md) | Arquitectura, variables de entorno, base de datos, correo, seguridad, copias de seguridad e integración continua. |
| AYNIK-MAN-03 | Manual de uso | [`manual-uso.md`](manual-uso.md) | Perfiles, creación de encuestas, publicación, resultados, exportaciones, equipos, recompensas y uso desde el teléfono. |
| AYNIK-GUION-01 | Guion de sustentación | [`guion-sustentacion.md`](guion-sustentacion.md) | Demostración de siete minutos, preguntas previsibles, encendido y apagado, y comportamiento de la app instalada en el teléfono. |

Cada manual se entrega en `.docx` (editable) y `.pdf` (impresión), en las carpetas `A4` y `A5`. Las capturas de la interfaz y el diagrama de arquitectura están en `figuras/` y se tomaron de la aplicación en ejecución.

## Regenerar los documentos

Los archivos Markdown son la fuente única. Para reconstruir el DOCX y el PDF se usa el mismo procedimiento:

1. Exportar el Markdown a DOCX con la plantilla del proyecto (portada institucional, índice automático, encabezado y pie con numeración de páginas).
2. Actualizar los campos del índice y exportar el PDF desde el procesador de texto.

El generador mantiene el estilo del proyecto: Arial en el cuerpo, títulos en verde azulado `#0d9488`, tablas con cabecera coloreada y bloques de código en Consolas.

## Nota de entrega

Antes de imprimir, complete el nombre del docente en la portada. Los documentos incluyen seis capturas de la interfaz y el diagrama de arquitectura; no incorporan datos de usuarios reales: las encuestas de demostración usan información ficticia.
