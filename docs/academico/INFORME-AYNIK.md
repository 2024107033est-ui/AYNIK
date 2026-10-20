# AYNIK

## Informe académico de análisis y diseño

Universidad Nacional de Juliaca · Ingeniería de Software y Sistemas

Curso Ingeniería de Software · Código 070164 · Ciclo VI · Semestre 2026 II

Docente Noe Wilber Tipo Mamani

Cobertura semanas 1 a 8 · Fecha 20 de octubre de 2026

Producto AYNIK web 0.1.0 · Base técnica 5034390

Autor o integrantes: completar antes de la presentación

## Resumen ejecutivo

AYNIK es una aplicación web de encuestas colaborativas orientada a usos académicos, empresariales y comunitarios. El MVP integra creación de formularios, publicación, participación, colaboración y resultados descriptivos. Incluye ejemplos ficticios y seguimiento de incentivos manuales, sin procesar dinero. Su valor propuesto consiste en reunir estas actividades en un recorrido coherente y con reglas de acceso explícitas.

Este informe documenta fundamentos, proceso incremental, requisitos, análisis mediante UML, arquitectura y diseño de interfaces. Los capítulos 3 a 10 constituyen la especificación de requisitos y su desarrollo de análisis y diseño. Los requisitos se identifican para relacionarlos con casos de uso, componentes y verificaciones. Los objetivos todavía no medidos se distinguen de los controles implementados.

La conclusión técnica es que el MVP proporciona un recorrido funcional suficiente para demostrar los contenidos de la primera unidad. La conclusión de producto es más limitada: la adopción por instituciones y empresas debe contrastarse con usuarios reales. La existencia de formularios y resultados no acredita demanda, representatividad estadística ni preparación para operación pública.

La primera unidad contempla un informe parcial y su sustentación en la semana 9. Este documento se concentra en las semanas 1 a 8; las pruebas existentes sirven como evidencia de requisitos, sin sustituir el estudio posterior de calidad, métricas, costos y riesgos. [1]

### Correspondencia con el sílabo

| Semana | Conceptos y evidencia del informe                                                         |
| ------ | ----------------------------------------------------------------------------------------- |
| 1      | Software, ingeniería y crisis del software: problema, objetivos y alcance en capítulo 1   |
| 2      | Cascada, incremental, Scrum y XP: comparación y proceso observado en capítulo 2           |
| 3      | Entrevista, encuesta, observación, RF y RNF: instrumentos y catálogo en capítulos 4 y 5   |
| 4      | Actores, casos, relaciones y alternos: diagrama y ocho fichas en capítulo 7               |
| 5      | Atributos, métodos, asociaciones, herencia, composición y objetos: capítulo 8             |
| 6      | Modularidad, cohesión, acoplamiento, Singleton, Factory Method, Adapter y MVC: capítulo 9 |
| 7      | Usabilidad, accesibilidad, prototipo y evaluación heurística: capítulo 10                 |
| 8      | Estructura SRS e integración de modelos y requisitos: capítulos 3 a 11                    |

## 1 Fundamentos y planteamiento del problema

### 1 1 Problema y contexto

Una encuesta requiere más que introducir preguntas. El responsable debe definir quién participa, conservar el significado de las preguntas, controlar la recepción, compartir trabajo y explicar los resultados. Sin reglas consistentes pueden aparecer cambios durante la recolección, acceso indebido o interpretaciones erróneas.

AYNIK aborda esa necesidad mediante un flujo integrado. El problema se plantea como hipótesis de diseño basada en las decisiones del proyecto, no como resultado de una investigación de mercado ejecutada. No se dispone de entrevistas documentadas con universidades o empresas ni de una comparación experimental con otras plataformas.

### 1 2 Objetivos

Objetivo general: desarrollar y documentar un MVP web que permita gestionar encuestas colaborativas desde la creación hasta los resultados, con permisos y reglas de participación verificables.

Objetivos específicos: ofrecer un editor con formatos adecuados; proteger operaciones según el rol; conservar respuestas consistentes; presentar frecuencias y medidas descriptivas; exportar resúmenes; facilitar la revisión antes de publicar; y registrar compromisos de incentivos manuales sin convertir la plataforma en un proveedor de pagos.

### 1 3 Ingeniería de software aplicada

El producto incluye programas, configuración, datos estructurados, pruebas y documentación. Aplicar ingeniería significa justificar decisiones y mantener coherencia entre esos elementos. La regla de que una encuesta con respuestas no pueda cambiar sus preguntas debe aparecer en la especificación, en el servicio que la actualiza y en su verificación.

La crisis del software se estudia como antecedente de problemas de alcance, calidad, costo y mantenimiento. En AYNIK su aplicación práctica es preventiva: delimitar el MVP, conservar versiones y evitar prometer funciones no comprobadas. Habilitar pagos, por ejemplo, ampliaría sustancialmente la operación; por eso la versión solo registra entregas manuales.

### 1 4 Justificación y límites

El proyecto combina actores, estados, relaciones y permisos observables. El tamaño permite explicar decisiones sin introducir una arquitectura distribuida innecesaria. Esto no demuestra superioridad frente a otros productos; demuestra una solución concreta y evaluable.

Se mantienen fuera del alcance despliegue público, escritorio, identidad visual definitiva, verificación de persona única, custodia de dinero, resolución administrativa de disputas, análisis inferenciales e integraciones institucionales. Se usa correo de pruebas local; no se garantiza entrega de mensajes por Internet.

## 2 Proceso de desarrollo y gestión de cambios

### 2 1 Modelo utilizado

El historial evidencia desarrollo incremental: cada entrega amplía una capacidad existente. Primero se construyeron fundamentos, acceso y encuestas; después participación, equipos, exportaciones e incentivos. La revisión de interfaz y estadística evoluciona capacidades ya integradas.

Cascada organiza fases secuenciales y ayuda a comprender dependencias entre requisitos, diseño, implementación y validación. Una ejecución estrictamente secuencial habría dificultado incorporar ajustes al editor y resultados. El enfoque incremental permitió revisar recorridos y corregirlos en entregas posteriores.

Scrum y XP se estudian como alternativas ágiles. No se atribuye a AYNIK Scrum formal porque no hay evidencia de roles, eventos y artefactos completos. Pruebas y cambios pequeños tampoco acreditan programación en parejas ni desarrollo guiado por pruebas. Se describe el proceso observado.

| Entrega                 | Evidencia Git              | Aporte                                |
| ----------------------- | -------------------------- | ------------------------------------- |
| Fundamentos             | 3c32ee3 · 13 oct           | Estructura inicial                    |
| Cuentas y encuestas     | d66ffd8 y 08be423 · 13 oct | Acceso y publicación                  |
| Participación y equipos | 8bfb1b1 y 9fa2ef2 · 13 oct | Respuestas y colaboración             |
| Correo y reutilización  | a207947 y d41bfaa · 14 oct | Recuperación y duplicación            |
| Ampliación web          | 8985cda · 17 oct           | Participación pública y exportaciones |
| Muestras e incentivos   | 7ebb2bc · 17 oct           | Ejemplos y seguimiento manual         |
| Interfaz y estadística  | 7437ad2 y 8143748 · 18 oct | Interacciones y medidas               |
| Presentación del MVP    | 5034390 · 19 oct           | Documentación vigente                 |

### 2 2 Procedimiento para nuevos cambios

Registrar la necesidad y el actor; asignar un requisito; evaluar impacto en datos, permisos e interfaz; definir un criterio observable; implementar; verificar el caso normal y el rechazo; actualizar documentación; guardar una versión. Este procedimiento se propone para futuras iteraciones y no se presenta como ceremonia histórica.

Un cambio termina cuando funciona para el actor autorizado, rechaza accesos incompatibles, conserva datos ajenos y tiene documentación y verificación apropiadas. Para cambios estadísticos deben añadirse ejemplos con resultado conocido. Las funciones futuras se mantienen separadas del alcance aceptado.

## 3 SRS propósito y descripción general

### 3 1 Identificación

SRS AYNIK 1.0, producto 0.1.0, base 5034390. Destinatarios: docente evaluador, responsables del proyecto, desarrolladores y personas que validen recorridos. Cubre el sistema web local y sus interfaces.

El sílabo incluye IEEE 830 y su actualización ISO/IEC/IEEE 29148. Se adopta una organización de propósito, alcance, descripción general, requisitos específicos, interfaces y trazabilidad. ISO/IEC/IEEE 29148 trata procesos e información de ingeniería de requisitos; se toma su orientación general, sin declarar cumplimiento certificado ni auditoría cláusula por cláusula. [2]

### 3 2 Convenciones

RF identifica requisitos funcionales; RNF, no funcionales; RN, reglas de negocio; CU, casos de uso; EV, evidencia técnica. Prioridad esencial significa necesaria para el recorrido principal; complementaria significa integrada, pero prescindible para demostrar el núcleo.

Implementado significa que existe comportamiento correspondiente en el código inspeccionado. Evidencia de prueba identifica una prueba automatizada; su existencia no equivale a una nueva ejecución. Objetivo pendiente identifica un criterio propuesto aún no medido. Los resultados históricos se acompañan de fecha y alcance.

### 3 3 Actores e interesados

| Actor o interesado       | Necesidad y responsabilidad                                                 |
| ------------------------ | --------------------------------------------------------------------------- |
| Visitante                | Consultar catálogo y muestras; responder cuando se permita acceso público   |
| Participante con cuenta  | Responder e inscribirse voluntariamente en incentivos si es elegible        |
| Creador                  | Diseñar, publicar, compartir y consultar; cumplir compromisos manuales      |
| Colaborador editor       | Modificar borradores compartidos y consultar resultados                     |
| Colaborador lector       | Consultar encuestas y resultados compartidos                                |
| Propietario de equipo    | Administrar miembros, invitaciones y roles                                  |
| Responsable de operación | Configurar servicios y respaldos; no existe un panel administrativo general |
| Docente evaluador        | Contrastar conceptos, decisiones y evidencia                                |

Una persona puede desempeñar varios roles. Pertenecer a un equipo no convierte al usuario en creador de sus encuestas. No se representa un administrador global como actor funcional existente.

Glosario: MVP es producto mínimo viable; SRS es especificación de requisitos de software; API es interfaz de programación; UML es lenguaje unificado de modelado; un borrador aún no recibe respuestas; una participación agrupa contestaciones de un envío; una muestra pública contiene datos ficticios; un incentivo registra un compromiso manual.

### 3 4 Entorno

Frontend Next.js y TypeScript; API NestJS y TypeScript; PostgreSQL 17; Prisma; contenedores para base y correo de pruebas. El repositorio agrupa web, API y componentes compartidos. Se requiere Node.js, pnpm y Docker. La conexión local no acredita disponibilidad pública ni capacidad para grandes volúmenes.

## 4 Elicitación y alcance

### 4 1 Fuentes disponibles

Las necesidades iniciales proceden de conversaciones de definición del producto y sus correcciones. Código, documentos e historial permiten reconstruir decisiones. Se distinguen de entrevistas formales y encuestas de mercado, que no se han documentado.

La revisión del MVP observa el sistema, no a usuarios reales en su contexto. Los cinco casos ficticios son escenarios de demostración y pruebas. No permiten afirmar porcentajes de satisfacción o intención de uso de una población.

### 4 2 Instrumentos de validación propuestos

Guion de entrevista: ¿qué decisión desea tomar con la encuesta?, ¿cómo crea y comparte formularios actualmente?, ¿quién necesita ver resultados?, ¿qué problemas ocurren al recibir respuestas?, ¿qué formatos utiliza?, ¿qué información considera sensible?, ¿cómo reconocería que una nueva herramienta le aporta valor?

Observación: pedir a una persona que cree tres preguntas, pruebe el formulario y localice una descarga. Registrar pasos, errores y ayuda sin guiar cada clic. Obtener permiso para registrar la sesión y utilizar identificadores en lugar de datos personales innecesarios.

Encuesta exploratoria: frecuencia de uso de formularios, contexto académico o empresarial, formatos requeridos y dificultad percibida. Una muestra por conveniencia no demuestra representatividad. Estos instrumentos están preparados para aplicarse; no contienen resultados inventados.

### 4 3 Priorización

Crear, publicar, responder y consultar resultados tiene prioridad esencial. Equipos, reutilización, muestras e incentivos complementan ese recorrido. Los incentivos se mantienen acotados para que obligaciones y límites sean comprensibles. Nuevas funciones requieren una necesidad validada y evaluación de impacto.

La aceptación funcional consiste en completar el recorrido y comprobar rechazos. La aceptación de producto requiere usuarios reales; la aceptación operativa pública exige controles adicionales.

## 5 Requisitos específicos

### 5 1 Requisitos funcionales

Todos los RF corresponden a capacidades existentes. Los criterios son una lista de comprobación y no resultados de una ejecución nueva.

| ID y prioridad      | Requisito y aceptación                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| RF01 esencial       | Registrar e ingresar cuentas. Aceptar datos válidos, rechazar inválidos y no aceptar privilegios enviados por el cliente. |
| RF02 esencial       | Cerrar sesión. Revocar sesión y cookie; no informar éxito si la API no completa la operación.                             |
| RF03 complementaria | Verificar correo y recuperar contraseña. Rechazar tokens vencidos o utilizados.                                           |
| RF04 esencial       | Crear borradores privados del creador. Denegar su contenido a visitantes.                                                 |
| RF05 esencial       | Editar hasta 20 preguntas con formato y obligatoriedad. Rechazar opciones duplicadas o incompatibles.                     |
| RF06 complementaria | Duplicar, ordenar y quitar preguntas; deshacer la última eliminación. Guardar conserva el orden.                          |
| RF07 esencial       | Previsualizar sin registrar participaciones. El contador no cambia al probar.                                             |
| RF08 esencial       | Publicar y cerrar conforme a reglas. No publicar sin preguntas válidas.                                                   |
| RF09 esencial       | Elegir modo de participación y límites. Rechazar envíos fuera del plazo o cupo.                                           |
| RF10 esencial       | Guardar respuestas de forma atómica. Un envío inválido no deja datos parciales.                                           |
| RF11 esencial       | Limitar duplicados por cuenta o identificador de navegador. Un reenvío no crea otra participación.                        |
| RF12 complementaria | Buscar encuestas y compartir enlace o QR. El QR codifica participación, no resultados privados.                           |
| RF13 esencial       | Consultar resultados con permiso. Denegar a cuentas ajenas las encuestas normales.                                        |
| RF14 esencial       | Calcular frecuencias, omisiones y medidas aplicables sobre todas las respuestas, no solo una página.                      |
| RF15 complementaria | Exportar CSV, Excel y PDF agregados con autorización, sin identidades ni textos individuales.                             |
| RF16 complementaria | Gestionar equipos, invitaciones y roles. Retirar un miembro revoca acceso derivado del equipo.                            |
| RF17 complementaria | Duplicar encuestas autorizadas como borradores independientes, sin respuestas, equipo ni incentivos.                      |
| RF18 complementaria | Ofrecer cinco ejemplos ficticios con resultados y vista de prueba. Copiar crea un borrador propio.                        |
| RF19 complementaria | Configurar incentivo manual con condiciones y fechas válidas. Bloquear cambios al publicar.                               |
| RF20 complementaria | Inscribir voluntariamente junto con la respuesta. Exigir correo verificado para la inscripción.                           |
| RF21 complementaria | Sortear una sola vez desde la fecha comprometida. Impedir repetición y concurrencia incompatible.                         |
| RF22 complementaria | Registrar entrega, confirmación o reclamación. El creador no resuelve unilateralmente una reclamación.                    |

### 5 2 Requisitos no funcionales

| ID                     | Criterio y estado                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| RNF01 seguridad        | Operaciones privadas requieren sesión y autorización en servidor. Implementado; verificar permisos y rechazos.               |
| RNF02 confidencialidad | Sin tokens en JSON público ni contraseñas en texto claro. Implementado mediante cookies y hashes.                            |
| RNF03 integridad       | Respuesta e inscripción opcional se confirman juntas o revierten. Implementado con transacciones.                            |
| RNF04 concurrencia     | Evitar superar cupos y sobrescribir versiones obsoletas. Implementado con bloqueo y versión.                                 |
| RNF05 usabilidad       | Estados y errores comprensibles; evitar doble descarga. Mecanismos presentes; validación de usuarios pendiente.              |
| RNF06 accesibilidad    | Teclado y foco visible en recorridos principales. Auditoría WCAG integral pendiente.                                         |
| RNF07 privacidad       | Exportar sin identidades ni textos individuales. Los datos internos no son anónimos criptográficamente.                      |
| RNF08 mantenimiento    | Separar responsabilidades y conservar tipos, pruebas y formato. Evidencia en estructura y automatización.                    |
| RNF09 recuperación     | Generar y verificar respaldos locales. Procedimiento disponible; periodicidad operativa por definir.                         |
| RNF10 rendimiento      | Meta propuesta: percentil 95 menor de 2 s al consultar resultados con 20 usuarios concurrentes y 1000 respuestas. No medido. |
| RNF11 adaptación       | Formularios utilizables en escritorio y pantalla estrecha. Hay estilos adaptables; matriz formal de navegadores pendiente.   |
| RNF12 instalación      | Arranque documentado sin secretos versionados. Implementado en README y scripts.                                             |

RNF10 es una meta para discusión, no una capacidad anunciada. Medirla requiere documentar hardware, versión, datos, operación, concurrencia, duración, errores y latencias. No hay un porcentaje de disponibilidad medido del servicio local.

## 6 Reglas e interfaces

### 6 1 Reglas de negocio

| ID   | Regla                                                                                                     |
| ---- | --------------------------------------------------------------------------------------------------------- |
| RN01 | Estados borrador, publicada y cerrada. Publicar exige contenido válido.                                   |
| RN02 | Solo el creador publica, cierra y asigna equipo. Editores modifican borradores compartidos.               |
| RN03 | Con respuestas no se cambian preguntas. Las incentivadas quedan bloqueadas desde publicación.             |
| RN04 | El creador no responde su encuesta. Deduplicación según modo de participación.                            |
| RN05 | Plazo y cupo se validan en servidor; el último cupo puede cerrar la encuesta en la transacción.           |
| RN06 | Selección ordinaria tiene 2 a 10 opciones distintas. NPS conserva su escala fija de 0 a 10.               |
| RN07 | Omitir preguntas opcionales no equivale a responder cero.                                                 |
| RN08 | Los permisos derivan del rol y asignación, no de conocer el enlace.                                       |
| RN09 | Incentivos exigen cuenta, cierre futuro, cupo y entrega; los pagos deben cubrir el cupo ofrecido.         |
| RN10 | Inscripción voluntaria con correo verificado al enviar. Una opinión negativa no excluye elegibilidad.     |
| RN11 | Sin cierre manual anticipado en campañas incentivadas. Sorteo único desde la fecha comprometida.          |
| RN12 | Incumplimientos definidos bloquean nuevas publicaciones incentivadas, sin arbitraje ni sanción económica. |

### 6 2 Interfaces externas

Interfaz humana: formularios en español, navegación pública y panel privado. Rutas: /encuestas, /ejemplos, /panel, /panel/encuestas/nueva, /panel/equipos y /panel/recompensas. Resultados privados: /panel/encuestas/[id]/resultados.

Web y API: el navegador usa páginas y rutas de Next.js; estas se comunican con NestJS. El servidor valida sesión, contenido y permisos. API_URL pertenece al servidor web. Las credenciales de conexión no son componentes públicos.

Persistencia: Prisma accede a PostgreSQL mediante DATABASE_URL. Puerto local 55432; dentro del contenedor 5432. Las migraciones describen el esquema; el volumen persiste al detener contenedores sin eliminarlo.

Correo: MailService encapsula Nodemailer. Mailpit captura mensajes locales; SMTP externo requiere configuración independiente. Exportación: CSV agregado, Excel con resumen, preguntas y estadística descriptiva, y PDF. QR: imagen del enlace de participación.

### 6 3 Supuestos y restricciones

Localhost solo funciona en el equipo del servidor. Acceso público significa sin cuenta dentro de la instalación accesible, no despliegue automático en Internet. Borrar cookies o cambiar navegador puede permitir repetir; no hay identificación infalible de persona única.

Los resultados no exponen identidades, pero respuestas autenticadas conservan una relación interna con la cuenta. No se promete anonimato frente al operador de la base. Inscripciones de incentivos se guardan separadas y tienen permisos específicos.

## 7 Casos de uso

![Figura 1 Casos de uso principales](figuras/casos.png)

El diagrama resume metas; las fichas precisan permisos y excepciones. Iniciar sesión es precondición de operaciones privadas, no inclusión obligatoria de cada caso. La participación pública puede prescindir de cuenta. La relación extend representa inscripción opcional y condicionada durante el envío.

En UML, include permite reutilizar un comportamiento requerido; extend añade comportamiento bajo una condición. No se añade include para cada validación interna: se mantiene la validación en los flujos para evitar un diagrama lleno de detalles técnicos. Las asociaciones de actores indican participación, no circulación de datos. Se emplea la notación UML como referencia de modelado. [3]

### CU01 Crear y editar encuesta

Actor: creador; editor autorizado para borradores compartidos. RF04 a RF06 y RF17. Precondición: sesión y permiso. Disparador: abrir nueva encuesta o borrador.

Flujo: introducir título y descripción; añadir preguntas; configurar opciones y obligatoriedad; ordenar o duplicar; guardar; el servidor valida y persiste. Resultado: borrador privado.

Alternos: datos inválidos requieren corrección; versión obsoleta exige recargar; sin permiso se deniega. Quitar una pregunta permite deshacer la última eliminación mientras se permanece en el editor, no un historial persistente.

### CU02 Previsualizar y publicar

Actor: creador. RF07 a RF09. Precondición: borrador válido y versión actual. Flujo: abrir vista previa; revisar formulario; cerrar sin registrar respuestas; confirmar configuración; solicitar publicación; validar reglas. Resultado: publicada.

Alternos: falta de preguntas o configuración inválida impide publicar; compromisos incumplidos pueden impedir nuevas campañas; versión obsoleta exige recarga. La vista previa no sustituye pruebas con usuarios.

### CU03 Responder encuesta

Actor: participante con cuenta o visitante permitido. RF09 a RF11. Precondición: publicada, dentro del plazo y cupo, identidad apropiada. Flujo: abrir enlace; leer; completar; enviar; validar estado, identidad y contenido; registrar atómicamente. Resultado: una participación.

Alternos: obligatoria omitida u opción inexistente produce rechazo; duplicado no se guarda; cierre o cupo alcanzado después de abrir impide recepción; el creador no participa. Ver el formulario no garantiza aceptación posterior.

### CU04 Inscribirse en incentivo

Actor: participante verificado. RF19 y RF20. Extiende CU03 si existe incentivo y se acepta inscripción. Flujo: leer condiciones; consentir; enviar respuestas; validar elegibilidad; guardar respuesta e inscripción juntas.

Alternos: sin consentimiento puede responder sin inscripción; pedir inscripción sin correo verificado se rechaza; no hay inscripción retrospectiva. La inscripción no acredita entrega ni exige opinión favorable.

### CU05 Consultar y exportar resultados

Actor: creador o colaborador autorizado; visitante solo en muestras. RF13 a RF15 y RF18. Flujo: abrir resultados; comprobar permiso; revisar tablas; elegir formato; generar resumen.

Alternos: acceso ajeno denegado; sin datos no se muestran medias cero; error de conexión o respuesta inválida se informa como fallo. En selección múltiple el porcentaje total puede superar 100.

### CU06 Gestionar colaboración

Actor: propietario de equipo; creador para asignación. RF16. Flujo: crear equipo, emitir invitación, incorporar miembro con rol, asignar encuesta y consultar acceso.

Alternos: invitación vencida o revocada no incorpora; retirar miembro revoca acceso; lector no edita; editor no publica. Propiedad de equipo y encuesta son responsabilidades distintas.

### CU07 Sortear y registrar entrega

Actor: creador. RF21 y RF22. Precondición: campaña publicada; para sorteo, fecha habilitada y sin selección previa. Flujo: ejecutar selección, registrar ganadores y declarar entrega con referencia textual.

Alternos: antes de fecha se rechaza; no se puede volver a sortear; concurrencia no produce selecciones independientes. Declarar entrega no confirma recepción ni resuelve reclamaciones.

### CU08 Confirmar o reclamar

Actor: participante inscrito con estado compatible. RF22. Flujo: abrir compromisos, revisar registro, confirmar recepción o reclamar. Resultado: estado e historial privados actualizados.

Alternos: estado incompatible o cuenta ajena produce rechazo. Solo la confirmación del participante resuelve la reclamación en esta versión; no hay arbitraje ni garantía de compensación.

## 8 Clases y objetos

### 8 1 Modelo del dominio

![Figura 2 Clases del núcleo de encuestas](figuras/clases.png)

Response representa una participación completa; Answer, cada contestación. Survey compone preguntas y participaciones; Response compone contestaciones. Las composiciones reflejan dependencia de ciclo de vida; claves y restricciones de borrado concretan esa dependencia. Question se asocia a Answer para identificar qué se respondió.

La propiedad de Survey es opcional en el esquema: multiplicidad hacia User 0..1, aunque la creación normal asigna propietario. Cada Question pertenece a una Survey; cada Answer a una Response y una Question.

Son clases de datos, no objetos con métodos inexistentes. Las operaciones create, update, transition, submit y results residen en servicios. La distinción evita atribuir comportamiento a una tabla.

### 8 2 Relaciones complementarias

| Relación                     | Multiplicidad                                                  |
| ---------------------------- | -------------------------------------------------------------- |
| User y Session               | Usuario con 0..* sesiones; sesión de 1 usuario                 |
| User y TeamMember            | Usuario con 0..* membresías; membresía de 1 usuario y 1 equipo |
| Team y Survey                | Equipo con 0..* encuestas; encuesta con 0..1 equipo            |
| Survey y RewardCampaign      | Encuesta con 0..1 campaña; campaña de 1 encuesta               |
| RewardCampaign y RewardEntry | Campaña con 0..* inscripciones; inscripción de 1 campaña       |
| User y RewardEntry           | Usuario con 0..* inscripciones sujetas a unicidad              |

La herencia técnica aparece en PrismaService, que extiende PrismaClient. No se fuerza una jerarquía Estudiante y Empresa: esos segmentos no necesitan clases distintas para responder. Asociación representa pertenencia; composición se reserva a partes dependientes.

### 8 3 Objetos de ejemplo

![Figura 3 Instancias ficticias de una participación](figuras/objetos.png)

Una clase define estructura; un objeto es una instancia concreta. encuestaA es Survey publicada, preguntaA es Question de satisfacción y respuestaA agrupa contestacionA con valor 4. Los identificadores son simbólicos, no registros reales. El ejemplo comprueba coherencia entre relaciones y datos.

### 8 4 Clases de aplicación

![Figura 4 Servicios y persistencia](figuras/servicios.png)

SurveyController delega en SurveyService; este usa PrismaService. ResponseService concentra recepción y resultados. La generalización de PrismaService hacia PrismaClient representa herencia real. Las dependencias se inyectan, no se crean manualmente en cada petición.

La organización es modular por responsabilidades y carpetas, pero los proveedores se registran principalmente en AppModule. No son microservicios ni numerosos módulos de dominio independientes.

## 9 Arquitectura y patrones

![Figura 5 Arquitectura local](figuras/arquitectura.png)

### 9 1 Responsabilidades y principios

La presentación captura y muestra. El servidor web enlaza navegador y API. Los controladores reciben operaciones; servicios aplican reglas; Prisma consulta PostgreSQL. MailService encapsula correo. Base y buzón local están en contenedores.

La modularidad separa responsabilidades; la cohesión agrupa operaciones de un dominio; el acoplamiento disminuye cuando la interfaz no conoce consultas internas. Sin embargo, los servicios dependen directamente de Prisma y algunos concentran varias tareas. No se afirma desacoplamiento perfecto.

### 9 2 Patrones del temario

| Concepto       | Evidencia y límite                                                                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Singleton      | Proveedores NestJS comparten instancia por defecto dentro de la aplicación; PrismaService está registrado. No hay getInstance manual ni instancia universal entre procesos. [4]   |
| Factory Method | No se identificó jerarquía de creadores con método sobrescrito. Plantillas y funciones de creación no bastan. Sería alternativa para exportadores si la variación lo justificara. |
| Adapter        | MailService traduce una operación del dominio a Nodemailer por composición. Es adaptación de interfaz, sin una jerarquía formal de adaptadores intercambiables.                   |
| MVC            | Hay afinidad de separación, pero la descripción precisa es cliente web con API por capas; NestJS no renderiza aquí vistas de MVC clásico.                                         |
| Inyección      | Constructores reciben servicios; las pruebas sustituyen PrismaService. No elimina todo acoplamiento.                                                                              |

No se añaden patrones solo para mencionarlos. La defensa profesional explica cuándo ayudan, qué evidencia existe y qué costo tendría introducirlos sin necesidad.

### 9 3 Decisiones y alternativas

PostgreSQL aporta relaciones, restricciones y transacciones. Prisma ofrece acceso tipado y migraciones a cambio de dependencia técnica. Next.js y NestJS separan interfaz y API a cambio de operar dos procesos. El monorepositorio coordina cambios, sin convertir por sí mismo el producto en microservicios.

Incentivos manuales reducen alcance operativo; pagos automáticos requerirían proveedor y conciliación. Cookies públicas facilitan participación a cambio de una garantía limitada contra duplicados. Son compromisos de diseño, no soluciones perfectas.

### 9 4 Secuencia de recepción

![Figura 6 Envío y validación transaccional](figuras/secuencia.png)

El servidor revalida el estado al enviar. La transacción ordena concurrencia: dos personas pueden ver el último cupo, pero solo una debe ocuparlo. Rechazar al segundo envío es correcto si se agotó. La interfaz espera confirmación antes de anunciar recepción.

## 10 Interfaz y accesibilidad

### 10 1 Diseño centrado en tareas

La interfaz organiza descubrir, diseñar, comprobar, publicar, responder y revisar. Las tarjetas reducen la necesidad de recordar configuraciones. La vista previa anticipa problemas; las descargas explican formato y estado.

El MVP es un prototipo ejecutable de alta fidelidad. Los esquemas siguientes documentan la intención actual, no prototipos históricos previos al desarrollo.

![Figura 7 Esquema funcional de editor y resultados](figuras/interfaces.png)

### 10 2 Inspección heurística preliminar

Inspección técnica basada en código y evidencia visual previa, no evaluación independiente ni medición con usuarios. Nombres resumidos de las heurísticas de Nielsen. [5]

| Heurística         | Aplicación o revisión                                      |
| ------------------ | ---------------------------------------------------------- |
| Estado visible     | ExportPanel informa preparación, error y terminación       |
| Lenguaje familiar  | Español; comprobar comprensión de mediana y NPS            |
| Control y libertad | Cierre de vista previa y deshacer; sin historial completo  |
| Consistencia       | Controles compartidos; revisar etiquetas del recorrido     |
| Prevención         | Validación y bloqueo de doble descarga                     |
| Reconocimiento     | Biblioteca de formatos y ejemplos                          |
| Eficiencia         | Duplicación y orden reducen repetición                     |
| Diseño conciso     | Tablas desplegables; validar densidad móvil                |
| Recuperación       | Errores y reintento; revisar fallos prolongados            |
| Ayuda              | Muestras y guías; comprobar suficiencia para principiantes |

### 10 3 Evaluación pendiente

Modal utiliza dialog, etiqueta accesible, foco inicial y cancelación. Los controles deben conservar nombres comprensibles y foco visible. WCAG 2.2 es referencia de revisión, sin afirmar conformidad AA verificada. [6]

Comprobar Tab y Shift+Tab, activación por teclado, Escape, orden y retorno del foco, ampliación y reflujo, contraste, lector de pantalla y errores no dependientes del color. Registrar pantalla, acción, esperado, observado y evidencia.

Plan exploratorio: cinco participantes, al menos dos académicos y dos empresariales. Tareas: crear tres preguntas, previsualizar, identificar un error y descargar. Registrar éxito sin ayuda, errores y tiempo. Cinco participantes orientan mejoras; no representan a toda la población.

Gravedad propuesta: 0 sin problema; 1 menor; 2 dificultad recuperable; 3 impide tarea importante; 4 bloquea uso. No se asignan puntuaciones inventadas a problemas no observados.

### 10 4 Evidencia visual

![Figura 8 Resultados ficticios revisados el 18 de octubre](figuras/resultados.png)

Cinco valores de escala tienen frecuencias 0, 0, 1, 3 y 1; media y mediana 4; mínimo 3, máximo 5; desviación muestral 0,7071. La tabla explica la medida sin presentar datos ficticios como satisfacción real.

## 11 Trazabilidad y verificación

### 11 1 Matriz

Las pruebas citadas son evidencia localizable, no una nueva ejecución. Se ubican en apps/api/test o apps/web/test.

| Requisitos    | Caso y componente            | Verificación                                                       |
| ------------- | ---------------------------- | ------------------------------------------------------------------ |
| RF01 a RF03   | Acceso; auth                 | auth.test.ts, auth.integration.ts, account-security.web.ts         |
| RF04 y RF05   | CU01; surveys y editor       | surveys.integration.ts y pruebas de validación                     |
| RF06          | CU01; editor-questions       | editor-questions.test.tsx                                          |
| RF07          | CU02; vista previa           | web-features.web.ts y revisión visual registrada                   |
| RF08 y RF09   | CU02 y CU03; SurveyService   | surveys.integration.ts, web-features.integration.ts                |
| RF10 y RF11   | CU03; ResponseService        | responses.integration.ts, web-features.integration.ts              |
| RF12          | Catálogo y compartir         | web-features.web.ts; comprobar QR visualmente                      |
| RF13 y RF14   | CU05; resultados             | responses.integration.ts, statistics.integration.ts                |
| RF15          | CU05; exportación            | results-csv.test.ts, web-features.integration.ts                   |
| RF16          | CU06; TeamService            | teams.integration.ts, teams.web.ts                                 |
| RF17 y RF18   | CU01 y CU05; copias          | surveys.integration.ts, examples-rewards.integration.ts            |
| RF19 y RF20   | CU04; RewardService          | examples-rewards.integration.ts, rewards.web.ts                    |
| RF21 y RF22   | CU07 y CU08; recompensas     | examples-rewards.integration.ts, rewards.web.ts                    |
| RNF01 a RNF04 | Guards y transacciones       | auth.test.ts, auth.integration.ts, web-features.integration.ts     |
| RNF05 y RNF06 | Navegación y exportación     | navigation.test.tsx, export-download.test.tsx; auditoría pendiente |
| RNF07 a RNF09 | Exportación y respaldo       | results-csv.test.ts, scripts/backup.cjs                            |
| RNF10 a RNF12 | Carga, adaptación y arranque | Carga pendiente; estilos y README como evidencia parcial           |

RF12 requiere comprobar destino del QR; una prueba HTTP no equivale a evaluación visual.

### 11 2 Inventario de evidencia

EV01: apps/api/prisma/schema.prisma, relaciones. EV02: apps/api/src/surveys/survey.schema.ts, límites. EV03: apps/api/src/surveys/survey.service.ts, propiedad y transiciones. EV04: apps/api/src/responses/response.service.ts, recepción y agregación. EV05: apps/api/src/rewards/reward.service.ts, seguimiento. EV06: apps/api/src/app.module.ts, proveedores reales.

EV07: apps/web/components/modal.tsx, diálogo. EV08: apps/web/components/export-panel.tsx, descargas. EV09: apps/web/lib/editor-questions.ts, edición. EV10: apps/api/test/statistics.integration.ts, medidas. EV11: README.md, operación. EV12: historial Git.

### 11 3 Estado comprobado y sus límites

La revisión del 19 de octubre registró 12 pruebas unitarias API, 11 web y 5 del cliente existente, tipos y formato correctos. Las 5 de escritorio no cuentan como cobertura del MVP web. La API tuvo restricciones iniciales de conexión local y pasó al repetir con permiso.

La entrega 8143748 registró integración continua satisfactoria, ejecución 39181583127. Este informe no declara repetir hoy toda la integración ni la interfaz. Para exponer debe consultarse el resultado del commit mostrado.

Cantidad de pruebas no equivale a porcentaje de cobertura, rendimiento bajo carga, accesibilidad completa o ausencia de vulnerabilidades.

### 11 4 Ejemplo reproducible

La prueba estadística usa valores 1 a 12: media y mediana 6,5; mínimo 1; máximo 12; desviación muestral raíz de 13. Las páginas de diez y dos respuestas conservan iguales medidas. También se prueban vacío, valor negativo y escala constante.

Esto defiende RF14 con resultado conocido; no demuestra ANOVA, correlación ni inferencia. Las escalas describen códigos numéricos y requieren interpretación acorde al instrumento.

### 11 5 Revisión y mantenimiento del SRS

Una revisión debe comprobar que cada requisito es necesario, comprensible, consistente y verificable. Revisar especialmente permisos entre creador y editor, excepciones de muestras públicas y diferencia entre participación e inscripción. La matriz permite detectar una función sin necesidad asociada o una necesidad sin implementación.

Para cambiar un requisito, conservar su identificador, registrar motivo y fecha, actualizar casos y modelos afectados y revisar sus pruebas. Una nueva capacidad recibe un identificador nuevo; no se reutilizan números para significados incompatibles. La aprobación académica del documento corresponde a sus autores y al procedimiento del curso, no a una etiqueta automática de cumplimiento.

Ficha de validación propuesta: identificador del requisito; escenario; versión; datos utilizados; resultado esperado; resultado observado; evidencia; responsable; fecha; y estado aprobado, fallido o no ejecutado. Permite registrar comprobaciones futuras sin alterar los resultados históricos.

## 12 Aceptación y demostración

### 12 1 Preparación

Abrir Docker Desktop. Ejecutar docker compose up -d --wait y pnpm dev. Comprobar localhost:3000, localhost:3001/api/ready y localhost:8025. Usar cuentas de prueba distintas y no proyectar secretos o datos privados.

Preparar creador, participante, lector y editor. Crear Demostración académica con satisfacción 1 a 5, selección múltiple de recursos y comentario opcional. Declarar ficticias las respuestas. No modificar muestras existentes para improvisar.

### 12 2 Lista de aceptación

| Paso | Acción                     | Resultado esperado                    |
| ---- | -------------------------- | ------------------------------------- |
| 1    | Guardar borrador           | Solo acceso autorizado                |
| 2    | Duplicar y ordenar         | Copia independiente, orden persistido |
| 3    | Previsualizar              | Sin nuevas participaciones            |
| 4    | Publicar y compartir       | Acceso según modo                     |
| 5    | Responder con otra cuenta  | Una participación completa            |
| 6    | Repetir identidad          | Sin segunda participación             |
| 7    | Consultar resultados       | Medidas coherentes                    |
| 8    | Consultar con cuenta ajena | Denegación                            |
| 9    | Exportar                   | Resumen sin identidades               |
| 10   | Cerrar y reenviar          | Rechazo de recepción                  |

Registrar aprobado, fallido o no ejecutado. Si falla el entorno, usar ejemplos y capturas identificándolos como evidencia previa.

### 12 3 Condiciones para presentar

Completar autores, contrastar rúbrica, verificar recorrido en el equipo y conocer límites. La operación pública exige trabajo adicional de correo, TLS, respaldo, observabilidad y evaluación de seguridad.

## 13 Conclusiones

AYNIK permite explicar ingeniería mediante requisitos, autorización, relaciones, separación de responsabilidades e interfaz orientada a tareas. El proceso incremental conserva evidencia de evolución.

La especificación distingue capacidades y objetivos pendientes. Casos de uso cubren éxito y rechazo; diagramas separan datos, servicios e instancias; trazabilidad conecta necesidades y comprobaciones.

La validación comercial sigue abierta. Contrastar tareas con usuarios y medir rendimiento y accesibilidad aporta más que ampliar funciones sin necesidad demostrada.

## 14 Referencias

[1] Universidad Nacional de Juliaca. Sílabo de Ingeniería de Software, código 070164, semestre 2026 II. Documento proporcionado. Páginas 1 y 2: semanas 1 a 8; páginas 4 y 5: evaluación.

[2] IEEE. IEEE ISO IEC 29148 2018, Requirements engineering. Ficha oficial consultada el 20 de octubre de 2026. https://standards.ieee.org/ieee/29148/6937/

[3] Object Management Group. Unified Modeling Language 2.5.1. Notación UML. Consulta 20 de octubre de 2026. https://www.omg.org/spec/UML/2.5.1

[4] NestJS. Injection scopes. Consulta 20 de octubre de 2026. https://docs.nestjs.com/fundamentals/injection-scopes

[5] Nielsen Norman Group. 10 Usability Heuristics for User Interface Design. Consulta 20 de octubre de 2026. https://www.nngroup.com/articles/ten-usability-heuristics/

[6] W3C. Web Content Accessibility Guidelines 2.2. Consulta 20 de octubre de 2026. https://www.w3.org/TR/WCAG22/

[7] AYNIK. Código y documentación del MVP, revisión 5034390, 19 de octubre de 2026. Repositorio privado https://github.com/2024107033est-ui/AYNIK. Requiere autorización del propietario.
