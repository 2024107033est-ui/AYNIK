# Sustentación de AYNIK

## Guion de exposición y respuestas

Ingeniería de Software · Semanas 1 a 8 · 20 de octubre de 2026

Duración prevista 12 minutos. Practicar y ajustar al tiempo que indique el docente.

## 1 Idea principal

AYNIK permite demostrar cómo una necesidad se transforma en requisitos, reglas, modelos y comportamiento verificable. El propósito de la exposición es justificar decisiones, no enumerar tecnologías. Cada afirmación importante debe acompañarse de una pantalla, una relación del modelo o una evidencia del código.

## 2 Exposición de doce minutos

### Minuto 0 a 1 Problema y alcance

“Presento AYNIK, un MVP web para gestionar encuestas colaborativas. El problema que abordamos es coordinar creación, participación y resultados con reglas claras. El creador necesita controlar su formulario y los permisos; el participante necesita comprender qué responde; el colaborador necesita trabajar dentro de su rol.”

“La propuesta reúne esas tareas. Su utilidad para instituciones y empresas todavía debe validarse con usuarios reales. Hoy demostraré el funcionamiento y las decisiones de análisis y diseño, sin presentar las muestras ficticias como una investigación de mercado.”

Mostrar portada y delimitar web local. Evitar invertir este minuto en nombres de librerías.

### Minuto 1 a 2 Fundamentos y proceso

“Aplicamos ingeniería de software al mantener coherencia entre requisitos, código y pruebas. Por ejemplo, impedir cambios en preguntas que ya tienen respuestas protege el significado de los datos.”

“El proceso fue incremental: primero acceso y encuestas, después participación y equipos, y luego exportaciones y mejoras. El historial Git permite localizar esas entregas. No lo denominamos Scrum formal porque no documentamos todos sus roles y ceremonias.”

Mostrar tres entregas, no toda la lista de commits.

### Minuto 2 a 3 Requisitos

“Diferenciamos una función de una cualidad. Consultar resultados es RF13; exigir autorización en servidor es RNF01. Ambos se necesitan: una pantalla de resultados sin control de acceso cumpliría una parte del comportamiento y fallaría en seguridad.”

“Los requisitos tienen identificador y criterio observable. Los objetivos aún no medidos, como rendimiento bajo carga, aparecen expresamente como pendientes.”

Mostrar dos filas del SRS. Explicar cómo se probaría permiso y denegación.

### Minuto 3 a 4 Casos de uso

“Los actores son roles: creador, participante y colaborador. Una persona puede asumir varios. Responder incluye validar preguntas y guardar de forma consistente; también contempla encuesta cerrada, duplicado y cupo agotado.”

“La inscripción en un incentivo es opcional y condicionada. Por eso se modela como extensión del envío, no como obligación de toda respuesta.”

Mostrar figura 1 y CU03. No confundir autenticación con una inclusión obligatoria si ya existe sesión.

### Minuto 4 a 5 Clases y objetos

“Survey representa encuesta, Question pregunta, Response una participación completa y Answer cada contestación. Una participación agrupa varias contestaciones. Separarlas evita confundir el número de personas con el número de respuestas a preguntas.”

“Las clases definen estructura. El diagrama de objetos muestra una encuesta y una participación ficticias con valores concretos. La lógica no reside en las tablas: está en servicios.”

Mostrar figuras 2 y 3; explicar una multiplicidad y una composición.

### Minuto 5 a 6 Arquitectura

“La interfaz recibe acciones; la API aplica reglas; PostgreSQL conserva datos. Separar responsabilidades ayuda a modificar presentación sin reescribir todas las reglas.”

“El servidor vuelve a validar el cupo al enviar. Dos personas podrían ver el último cupo, pero la transacción ordena la recepción. La interfaz no decide por sí sola.”

Mostrar arquitectura y señalar la responsabilidad del servicio.

### Minuto 6 a 7 Patrones y decisiones

“NestJS gestiona proveedores compartidos por defecto, como PrismaService. Es alcance singleton dentro de la aplicación, no una instancia universal entre servidores.”

“MailService adapta nuestra operación de correo a Nodemailer. Factory Method no está implementado como jerarquía formal; no se añadió solo para nombrarlo. La arquitectura se describe mejor como web con API por capas que como MVC clásico.”

No afirmar que utilizar un framework demuestra automáticamente todos los patrones.

### Minuto 7 a 9 Demostración

Abrir borrador preparado; añadir una pregunta y mostrar guardar. Abrir vista previa, introducir un dato y cerrar. Explicar que no genera participación. Publicar y responder desde otra cuenta o sesión preparada. Si el tiempo no permite el envío completo, mostrar una encuesta de prueba cerrada y explicar qué pasos se han preparado.

Mostrar un rechazo significativo, preferiblemente una pregunta obligatoria vacía o un acceso no autorizado. No manipular datos privados para producir un error. Mantener una captura de respaldo si la conexión local falla.

“No evaluamos únicamente el camino feliz. El rechazo correcto también forma parte del requisito.”

### Minuto 9 a 10 Resultados e interpretación

Abrir la muestra de tienda. Mostrar frecuencia, media, mediana y tabla. “Estos datos son ficticios. Cinco respuestas sirven para demostrar cálculo, no para concluir que todos los clientes están satisfechos.”

“En selección múltiple una persona elige varias alternativas; por ello los porcentajes pueden sumar más de cien. Las exportaciones son resúmenes sin identidades ni textos individuales.”

Pulsar una descarga preparada. No confundir un resumen agregado con una base de microdatos para ANOVA.

### Minuto 10 a 11 Interfaz y trazabilidad

“La vista previa previene errores; los estados de botones informan; la navegación por teclado y el diálogo nativo aportan accesibilidad. No declaramos una auditoría WCAG completa.”

“La matriz conecta RF14 con el servicio de resultados y una prueba con valores conocidos. Esto permite verificar la afirmación sin depender de una impresión visual.”

Mostrar una fila de trazabilidad.

### Minuto 11 a 12 Conclusión

“El aporte es un recorrido funcional respaldado por requisitos y modelos. El MVP permite crear, publicar, responder y revisar resultados con restricciones de acceso.”

“Las siguientes validaciones son usuarios reales, rendimiento y accesibilidad completa. La versión no procesa dinero ni está desplegada públicamente. Las limitaciones forman parte de una especificación responsable.”

Cerrar con la idea principal y abrir preguntas.

## 3 Preguntas que puede plantear el docente

### Por qué no basta con una aplicación que funcione

Porque el funcionamiento visible no explica necesidad, alcance, errores posibles ni decisiones. El informe permite contrastar lo pedido con lo construido y mantenerlo cuando cambie. Mostrar RF13, CU05 y la prueba de permisos.

### Qué diferencia un requisito funcional de uno no funcional

El funcional describe una capacidad, como exportar. El no funcional establece una cualidad o restricción, como preservar confidencialidad. Un requisito no funcional debe poder verificarse; “ser rápido” resulta ambiguo sin escenario y umbral.

### Cómo obtuvieron los requisitos

Mediante conversaciones de definición y revisión del producto, contrastadas con el repositorio. No hubo entrevistas formales documentadas con empresas. El informe incluye instrumentos preparados para esa validación.

### Por qué eligieron desarrollo incremental

Las necesidades se ajustaron durante el uso y revisión. Entregas funcionales permitieron ampliar capacidades y corregirlas. Git demuestra la evolución, pero no prueba por sí mismo una metodología Scrum.

### Qué significa composición en el modelo

Una parte depende del todo en su ciclo de vida. Las preguntas pertenecen a una encuesta y las contestaciones a una participación. No toda clave foránea se representa como composición; se debe justificar la dependencia.

### Dónde están los métodos de las clases

Las entidades del esquema representan datos. Las operaciones están en servicios como SurveyService y ResponseService. El diagrama de aplicación muestra esos métodos sin inventarlos dentro de entidades.

### Qué diferencia clase y objeto

Survey es la definición; encuestaA es una instancia con título y estado concretos. La multiplicidad describe posibles vínculos entre instancias, no cantidades fijas de registros existentes.

### Por qué no crearon herencia para estudiantes y empresas

Esos segmentos pueden utilizar las mismas operaciones. La herencia no se introduce por etiquetar usuarios; requeriría diferencias de comportamiento justificadas. La herencia técnica PrismaService y PrismaClient sí existe.

### Es realmente MVC

Hay separación de presentación, recepción y datos, pero el servidor API no renderiza las vistas. Por precisión se describe como cliente web y API por capas, con afinidad a responsabilidades de MVC.

### Dónde está Factory Method

No se implementó formalmente. Crear objetos con una función no demuestra el patrón. Una futura familia de exportadores podría justificarlo, pero el diseño actual debe explicarse tal como existe.

### Cómo evitan respuestas duplicadas

Por restricciones asociadas a cuenta o identificador del navegador. Cambiar navegador o borrar cookies puede permitir repetir en modo público. No se ofrece identificación de persona única.

### Cómo protegen los resultados

El servidor valida sesión y relación con encuesta o equipo. Ocultar un botón no es suficiente. Solo los ejemplos ficticios tienen resultados públicos; conocer el identificador de una encuesta normal no concede permiso.

### Puede el creador modificar una encuesta con respuestas

No puede cambiar su contenido después de recibir respuestas. Las incentivadas bloquean condiciones desde publicación. La alternativa es duplicar como nuevo borrador, sin copiar participaciones.

### Por qué la selección múltiple puede superar cien por ciento

Se divide cada alternativa entre personas que respondieron, y una persona puede seleccionar varias. El denominador debe mostrarse para evitar interpretaciones incorrectas.

### Media y mediana significan lo mismo

No. La media suma valores y divide entre su cantidad; la mediana representa el centro del orden. En una escala se interpretan códigos numéricos, no unidades físicas. Coincidir en un ejemplo no las convierte en la misma medida.

### Las recompensas están garantizadas

No. El sistema registra compromisos, plazos y estados de entrega manual. No recibe dinero ni arbitra disputas. La restricción de nuevas campañas ante incumplimientos es seguimiento, no garantía económica.

### Qué falta para producción

Dominio, TLS, correo real, operación de respaldos, observabilidad y validaciones adicionales. El MVP local y sus pruebas no demuestran disponibilidad ni capacidad para una cantidad de usuarios no medida.

### Cómo demuestran calidad

Con criterios observables y pruebas pertinentes, sin convertir su cantidad en cobertura. Mostrar el caso de 12 valores y las medidas esperadas. Explicar qué verificó y qué no.

## 4 Estructura sugerida de diapositivas

| Diapositiva | Contenido               | Evidencia                                 |
| ----------- | ----------------------- | ----------------------------------------- |
| 1           | Problema y alcance      | Objetivos y límites                       |
| 2           | Proceso incremental     | Tres entregas Git                         |
| 3           | Requisitos              | RF13 y RNF01                              |
| 4           | Casos de uso            | Figura 1                                  |
| 5           | Clases y objetos        | Figuras 2 y 3                             |
| 6           | Arquitectura y patrones | Figura 5 y límites                        |
| 7           | Demostración            | Editor, respuesta y rechazo               |
| 8           | Resultados              | Tabla y exportación                       |
| 9           | Trazabilidad y UI       | RF14 y evidencia                          |
| 10          | Conclusiones            | Alcance logrado y validaciones pendientes |

Esta es una estructura para elaborar diapositivas; no se presenta como un archivo de presentación ya creado.

## 5 Ensayo y preparación final

Completar nombres y revisar fechas. Ensayar con cronómetro sin leer párrafos completos. Guardar accesos y cuentas de prueba de forma privada. Probar arranque antes de exponer. Mantener disponibles informe, diagramas y captura de resultados.

Cada integrante debe poder explicar al menos una decisión con necesidad, solución, evidencia y límite. Preparar relevo entre quienes exponen sin repetir la introducción. Si una pregunta supera el alcance, reconocerlo y explicar cómo se verificaría.

No afirmar entrevistas, estadísticas de mercado, certificaciones, patrones o mediciones que no se realizaron. El uso de herramientas y la autoría deben declararse conforme a las reglas de la universidad. La sustentación exige comprender las decisiones y poder reproducir las comprobaciones.
