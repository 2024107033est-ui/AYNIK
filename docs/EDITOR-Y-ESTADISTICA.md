# Editor y estadística descriptiva

## Editor

- Objetivo de consulta: destaca formatos adecuados para aprendizaje/investigación, satisfacción, preferencias o recomendación. Es una ayuda local; no modifica las preguntas ni se guarda como propiedad de la encuesta.
- Duplicar inserta una copia junto a la original y conserva opciones, obligatoriedad y límites. La copia no reutiliza el identificador guardado. Límite de 20 preguntas.
- Subir/bajar conserva el contenido y devuelve el foco al título de la pregunta movida.
- Quitar permite deshacer la última eliminación mientras se permanezca en el editor. No es un historial ni un autoguardado. Guardar sigue siendo necesario.

## Resultados

- Tablas de frecuencias: alternativa, número de selecciones y porcentaje sobre personas que respondieron esa pregunta. Una selección múltiple puede superar el 100 %. Sin respuestas, se muestra porcentaje no definido.
- Número, estrellas, satisfacción numérica y NPS: n válido, media, mediana, mínimo, máximo y desviación estándar muestral. Se calculan en PostgreSQL sobre todas las respuestas, independientemente de la paginación.
- Desviación muestral: denominador n−1; n menor que dos produce valor no disponible. Sin datos, los estadísticos son no disponibles, no ceros.
- En escalas, las medidas describen los códigos numéricos. No se interpretan como unidades físicas ni se convierten escalas de texto automáticamente.
- Lectura de los resultados: descripción automática de la opción más elegida o empates, recuentos y medidas numéricas. No establece causalidad, representatividad ni significación estadística.
- Los resúmenes CSV añaden columnas estadísticas. Excel añade la hoja Estadística descriptiva. PDF incorpora las medidas por pregunta. No se exportan textos ni identidades.
- La lectura narrativa se muestra en la web; las exportaciones contienen tablas/medidas, no esa narrativa.

## Alcance y siguiente etapa posible

No se implementaron correlaciones, ANOVA, pruebas de hipótesis ni cruces entre variables. RStudio es opcional para análisis avanzados. Antes de habilitar esos análisis se necesitan variables y diseño adecuados; los resúmenes agregados actuales no conservan el emparejamiento por respuesta. Una futura exportación de microdatos requiere definir acceso y privacidad; no se añadió en esta entrega.

## Validación

- Pruebas unitarias para duplicación independiente, límite, orden, recomendaciones y lectura descriptiva.
- Prueba con 12 respuestas y paginación (10/2): media y mediana 6,5; desviación sqrt(13); mismos resultados en ambas páginas. Casos vacío, único valor decimal negativo y escala constante. Excel y PDF verificados.
- Revisión del editor en navegador con cuenta temporal: recomendación, añadir, duplicar, mover, eliminar/deshacer y guardar dos preguntas conservando el orden. La cuenta y el borrador se retiran al acabar la revisión.
