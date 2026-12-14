<!-- manual: uso -->

## 1. Propósito y alcance

Este manual describe el uso de AYNIK, aplicación web de encuestas colaborativas, en su MVP web 0.1.0. Se dirige a creadores, equipos, participantes y lectores de resultados, y recorre el ciclo completo, desde el acceso hasta el uso móvil.

No cubre la instalación ni el despliegue, tratados en `manual-instalacion.md` y `manual-configuracion.md`, ni el cliente de escritorio. Tampoco cubre análisis inferencial: AYNIK no calcula correlaciones, ANOVA ni pruebas de hipótesis, y sus exportaciones son agregadas. Las recompensas se pagan manualmente; la aplicación registra compromisos y seguimiento sin custodiar dinero. La versión distribuida se encuentra en [github.com/2024107033est-ui/AYNIK](https://github.com/2024107033est-ui/AYNIK).

Las rutas se escriben entre comillas invertidas y los nombres de botones, secciones y campos, en negrita tal como aparecen en pantalla. El identificador `{id}` es el código que muestra la barra de direcciones.

## 2. Perfiles de usuario y permisos

Los permisos derivan de la cuenta creadora, el equipo y el rol. Una misma persona puede crear unas encuestas y ser lectora de otras.

| Perfil | Quién es | Permisos principales |
| --- | --- | --- |
| Visitante | No ha iniciado sesión | Consulta `/encuestas` y `/ejemplos`, responde encuestas públicas y lee cerradas; no crea ni ve resultados privados. |
| Cuenta registrada | Sesión iniciada | Crea encuestas, responde, integra equipos y consulta sus compromisos; no accede a encuestas ajenas. |
| Creador | Creó la encuesta | Publica, cierra, duplica, comparte y edita mientras no haya respuestas; consulta resultados y exporta. No responde su propia encuesta. |
| Propietario del equipo | Creó el equipo | Administra integrantes e invitaciones, edita borradores compartidos y consulta o exporta resultados; no publica encuestas ajenas. |
| Editor | Invitado con ese rol | Edita borradores compartidos y consulta o exporta resultados. No publica, cierra, duplica ni cambia el equipo de encuestas ajenas. |
| Lector | Invitado con ese rol | Consulta encuestas compartidas, resultados y exportaciones. No edita. |
| Participante inscrito | Correo verificado e inscripción | Consulta su compromiso, confirma la recepción o reclama; no ve el historial ajeno. |

La cuenta no identifica a una persona única: las encuestas públicas usan una cookie y las de cuenta obligatoria admiten una respuesta por cuenta. La verificación solo es imprescindible para inscribirse en un incentivo. Solo el creador publica, cierra, duplica o cambia el equipo; los demás permisos pueden revocarse.

## 3. Acceso a la aplicación

AYNIK se ejecuta como instalación local con Node.js 24.15 o superior, pnpm 11.25, Docker Desktop con Compose v2 y Git. La web se sirve en `http://localhost:3000`, la API en `http://localhost:3001/api` y Mailpit en `http://localhost:8025`.

1. Abrir Docker Desktop y esperar a que el motor esté disponible.
2. En la primera puesta en marcha, desde la raíz del repositorio, ejecutar `pnpm install`, `pnpm env:setup`, `docker compose up -d --wait`, `pnpm db:generate` y `pnpm db:migrate`.
3. Ejecutar `pnpm dev` y abrir `http://localhost:3000`. La terminal debe permanecer abierta.
4. En el arranque habitual, ejecutar `docker compose up -d --wait` y después `pnpm dev`.

En `/registrarse` se completan **Tu nombre**, **Correo electrónico**, **Contraseña** y **Repite tu contraseña**, y se pulsa **Crear mi cuenta**; la contraseña admite 12 a 128 caracteres. En `/ingresar` se escriben las credenciales y se pulsa **Ingresar a mi espacio**.

La verificación se solicita en `/panel/cuenta` con **Enviar enlace de verificación**; dura 24 horas, se abre en `/verificar-correo` y, en local, el mensaje se consulta en Mailpit. La recuperación se inicia en `/recuperar-contrasena` con **Enviar enlace de recuperación**, caduca a los 30 minutos y conduce a `/restablecer-contrasena`. Al cambiarla se cierran las sesiones anteriores.

La navegación ofrece **Explorar**, **Ejemplos**, **Mi espacio**, **Recompensas** y el nombre de la cuenta o **Ingresar**. En pantallas estrechas, **Menú** despliega las opciones y **Cerrar** las oculta. La sesión dura siete días. La operación pública exige dominio, TLS, SMTP real y `SESSION_COOKIE_SECURE=true` con HTTPS; Mailpit solo sirve para pruebas locales.

![Figura 1. Portada de AYNIK: exploración de encuestas y acceso a la cuenta.](figuras/fig-01-portada.png)

## 4. Creación de una encuesta

La creación se inicia desde `/panel` con **+ Crear encuesta** o la portada con **Crear una encuesta**; ambas conducen a `/panel/encuestas/nueva`. El formulario se organiza en **Empieza con una idea**, **Participación y cierre** y **Tus preguntas**.

1. En **Empieza con una idea**, elegir una plantilla editable con **Educación**, **Atención y servicios** o **Comunidad**, o comenzar sin plantilla. Las plantillas escriben título, descripción y tres preguntas modificables.
2. Completar **Título de la encuesta**, obligatorio, de 3 a 200 caracteres.
3. Completar **Descripción** si se desea; es opcional y admite hasta 2000 caracteres.
4. En **Participación y cierre**, elegir en **Acceso a la encuesta** entre **Pública: responder sin cuenta** y **Requiere iniciar sesión**.
5. Definir **Fecha y hora de cierre (opcional)** en hora local y, si corresponde, **Máximo de respuestas (opcional)**, entre 1 y 1 000 000.
6. Añadir las preguntas conforme a la sección 5; el límite es de 20 por encuesta.
7. Pulsar **Vista previa** para probar el formulario sin guardar datos y alternar entre **Computadora** y **Celular**.
8. Pulsar **Guardar borrador**. La aplicación redirige a `/panel/encuestas/{id}`, la página de gestión.

El borrador es privado y puede guardarse sin terminar; para publicar se necesita al menos una pregunta completa. La edición se realiza en `/panel/encuestas/{id}/editar`: mientras la encuesta siga en borrador, el botón es **Editar borrador**; si está publicada y no tiene respuestas, aparece **Editar encuesta** y se guarda con **Guardar cambios**. Recibida la primera respuesta, las preguntas quedan bloqueadas y solo cabe duplicar la encuesta.

## 5. Diseño del cuestionario

Cada pregunta se edita en una tarjeta con **¿Qué quieres preguntar?**, **Tipo de respuesta**, **Respuesta obligatoria** y, cuando corresponde, **Opciones de respuesta**. La barra permite **Subir pregunta**, **Bajar pregunta**, **Duplicar** y **Quitar**; **Deshacer última eliminación** revierte el borrado. El orden, el contenido y la obligatoriedad se conservan al guardar.

La biblioteca **Elige cómo quieres que te respondan** añade preguntas de ejemplo editables. El selector **¿Qué quieres conocer?** ofrece **Todos los tipos**, **Aprendizaje e investigación**, **Satisfacción con un servicio**, **Preferencias y necesidades** y **Recomendación de una empresa**. Las tarjetas recomendadas se marcan con **Recomendado para tu objetivo**; la recomendación es una ayuda local que no modifica las preguntas ni se guarda. Se añaden con **+ Añadir pregunta**.

| Tipo de pregunta | Qué produce | Cuándo conviene usarlo |
| --- | --- | --- |
| Texto corto | Respuesta de hasta 300 caracteres | Para opiniones breves o un dato puntual. |
| Texto largo | Respuesta de hasta 2000 caracteres | Para motivos, sugerencias y comentarios con matices. |
| Opción única | Una alternativa entre 2 y 10 | Para preferencias excluyentes, sí o no y escalas con etiquetas. |
| Selección múltiple | Varias alternativas, con mínimo y máximo | Para necesidades o actividades compatibles; los porcentajes pueden superar el 100 %. |
| Satisfacción (1–5) | Código numérico de 1 a 5 | Para medir satisfacción con promedio y estadística descriptiva. |
| Estrellas (1–5) | Código numérico de 1 a 5 | Para valoraciones rápidas de un servicio o producto. |
| Recomendación (0–10) | Código de 0 a 10 e índice NPS | Para medir la probabilidad de recomendar y distinguir promotores y detractores. |
| Número | Valor numérico con decimales | Para cantidades o montos; admite valores entre −1 billón y 1 billón. |
| Fecha | Día del calendario | Para plazos, fechas de preferencia o hitos. |

En **Opciones de respuesta** se escribe una alternativa por línea, con 2 a 10 opciones de hasta 120 caracteres. En selección múltiple, **Mínimo al responder** y **Máximo de selecciones** admiten de 1 a 10. Las escalas etiquetadas de satisfacción, acuerdo y frecuencia y la pregunta de sí o no se crean como **Opción única** y se leen como categorías. Conviene usar un solo sentido y añadir «No aplica» cuando no todas las personas puedan evaluar.

## 6. Publicación y difusión

La publicación se realiza desde `/panel/encuestas/{id}`. Antes se recomienda revisar la vista previa y comprobar que exista al menos una pregunta.

1. Abrir `/panel/encuestas/{id}`.
2. Revisar **Configuración de participación** y **Vista de tu encuesta**.
3. Pulsar **Publicar encuesta**.
4. Leer la confirmación y pulsar **Confirmar publicación**.

Al publicar, la encuesta aparece en `/encuestas` y las preguntas quedan bloqueadas al recibir la primera respuesta; si tiene incentivo, las preguntas y las condiciones se bloquean desde ese momento. La página de gestión muestra **Comparte tu encuesta**, con el campo **Enlace de participación** y los botones **Copiar enlace** y **Descargar QR**. El enlace tiene la forma `/encuestas/{id}`; el QR se genera localmente en el navegador, sin servicios de terceros, y se descarga como PNG. Si la dirección contiene `localhost`, el aviso recuerda que el enlace funciona en ese equipo.

El enlace puede difundirse por correo, mensajería o impresión del QR, y **Ver enlace público** comprueba el aspecto público. La edición de una encuesta publicada solo se permite sin respuestas. Para cerrar se pulsa **Cerrar encuesta** y se confirma con **Confirmar cierre**; deja de aparecer en Explorar y no puede volver a publicarse. El cierre también ocurre al alcanzar la fecha o el máximo de respuestas; una encuesta con incentivo no admite cierre manual anticipado.

![Figura 2. Listado público de encuestas publicadas, con buscador por tema o título.](figuras/fig-02-encuestas.png)

## 7. Participación y recolección de respuestas

Las encuestas publicadas se descubren en `/encuestas`, con **Buscar encuestas** y **Ver encuesta →**, o por enlace directo o QR. La página muestra estado, título, descripción, incentivo y formulario o, si está cerrada, el aviso **Esta encuesta está cerrada. Puedes consultar sus preguntas.**

1. Abrir el enlace de participación.
2. Leer el aviso de privacidad: el creador y su equipo verán las respuestas sin nombre ni correo; conviene evitar datos personales.
3. Responder las obligatorias y las opcionales deseadas; el contador indica cuántas se han respondido.
4. En selección múltiple, respetar el mínimo y el máximo; en opción única se elige una alternativa, y en preguntas opcionales se puede usar **Quitar selección**.
5. Pulsar **Enviar mis respuestas**.
6. Confirmar el mensaje **Gracias por compartir tu voz**. La respuesta queda registrada.

El envío valida preguntas obligatorias y límites: si falta una respuesta, se indica la pregunta; si se excede un límite, se pide revisarlo. Los textos cortos admiten 300 caracteres y los largos 2000; los números deben ser válidos y las fechas se eligen en el calendario. Las no respondidas se registran como omisiones, no como ceros.

En encuestas públicas se responde sin cuenta y una cookie HttpOnly por encuesta limita la repetición en el mismo navegador; otro navegador o el borrado de cookies puede permitir otra participación, así que no equivale a identificación personal. Con cuenta obligatoria se exige ingresar y se admite una respuesta por cuenta. El creador no responde su propia encuesta. Si se alcanzó la fecha o el cupo, el servidor rechaza el envío aunque la página no muestre el estado actualizado. Con incentivo, una casilla permite inscribirse voluntariamente; requiere correo verificado y se registra con la respuesta, pero no puede añadirse después.

![Figura 3. Cuestionario con opción única, selección múltiple, número, satisfacción y texto largo.](figuras/fig-04-vista-previa.png)

## 8. Consulta y lectura de resultados

Los resultados se consultan en `/panel/encuestas/{id}/resultados`, con **Ver resultados**. La pantalla indica **Resultados privados** y las **participaciones registradas**; acceden el creador y el equipo asignado, sin nombres ni correos. Sin respuestas, aparece **La conversación está por comenzar**.

Cada pregunta se presenta con **Pregunta N · X respuestas · Y omisiones** y estos bloques:

- **Lectura de los resultados**: descripción automática con el número de respuestas, la opción más elegida o el empate y las medidas disponibles. Si una pregunta múltiple suma más selecciones que respuestas, se aclara que no es un error.
- **Estadística descriptiva**: **Respuestas válidas**, **Media**, **Mediana**, **Mínimo**, **Máximo** y **Desviación estándar muestral**. Se calcula sobre todas las respuestas numéricas, no solo la página visible, con hasta cuatro decimales.
- **Tabla de frecuencias**: se despliega con ese resumen y contiene **Respuesta**, **Frecuencia** y **Porcentaje**, con base en quienes respondieron la pregunta.
- **Promedio**: en estrellas y satisfacción se muestra sobre 5; en recomendación, sobre 10.
- **Índice de recomendación (NPS)**: solo en preguntas de 0 a 10, con escala de −100 a 100.

La media divide la suma de los valores válidos entre su cantidad. La mediana es el valor central del conjunto ordenado y resiste mejor los extremos. La moda es la categoría más frecuente; AYNIK no la muestra como indicador independiente, sino como «opción más elegida» y como fila de mayor recuento. En preguntas numéricas no se calcula; el panel ofrece media, mediana, mínimo, máximo y desviación estándar.

El porcentaje se calcula sobre quienes respondieron esa pregunta, no sobre el total; las omisiones no forman parte del denominador. En selección múltiple, la suma puede superar el 100 %. Sin respuestas, el porcentaje no está definido y los estadísticos figuran como no disponibles, no como ceros. La desviación estándar muestral usa n − 1 y requiere dos respuestas válidas.

El NPS resta el porcentaje de detractores (0 a 6) al de promotores (9 y 10); las respuestas 7 y 8 son pasivas y no suman ni restan. Va de −100 a 100 y describe a quienes respondieron, no a una población.

En preguntas de texto, número y fecha, la web muestra los valores individuales, de 10 en 10 y del más reciente al más antiguo, con **Anterior**, **Siguiente** y **Textos: página X de Y**; esa lista es privada del creador y del equipo. Las exportaciones son agregadas y no incluyen textos ni identidades. La lectura es descriptiva: no demuestra causalidad, representatividad ni significación estadística, ni calcula correlaciones, ANOVA, pruebas de hipótesis o cruces.

![Figura 4. Lectura descriptiva de resultados: frecuencias y porcentajes por opción.](figuras/fig-06-resultados.png)

## 9. Exportación de resultados

La página incluye **Descargar resumen**, con **3 formatos**: **Descargar CSV**, para analizar en otras herramientas; **Descargar Excel**, listo para trabajar; y **Descargar PDF**, para leer y compartir. El resumen contiene frecuencias, porcentajes y estadísticas, sin textos ni datos personales.

1. Abrir `/panel/encuestas/{id}/resultados`.
2. Localizar **Descargar resumen**.
3. Pulsar el formato deseado.
4. Esperar **Preparando…**; si la descarga tarda, puede cancelarse con **Cancelar descarga**.
5. Revisar las descargas del navegador y confirmar el aviso de que el formato está listo.

El CSV contiene una fila por pregunta y opción, con respuestas, omisiones, selecciones, porcentaje, total y columnas estadísticas. El Excel incorpora **Resumen**, **Preguntas** y **Estadística descriptiva**. El PDF reúne medidas y barras. Ningún formato exporta nombres, correos, textos ni la relación entre respuesta y cuenta; en el CSV, las preguntas de texto se resumen como «Resumen sin textos».

La descarga exige sesión y autorización: puede realizarla el creador, el propietario del equipo, un editor o un lector. Si la sesión caducó, se solicita ingresar; si falta permiso, se informa; si el archivo llega vacío, se pide actualizar e intentarlo. Se interrumpe a los 60 segundos. Los ejemplos públicos permiten descargar sus resúmenes sin cuenta, identificados como muestra.

Las exportaciones no son microdatos: no permiten reconstruir respuestas individuales ni emparejar variables. El análisis inferencial o los cruces exigirían microdatos con acceso y privacidad definidos, que esta versión no ofrece; los resúmenes agregados pueden abrirse en RStudio, pero no sustituyen un diseño muestral.

![Figura 5. Descarga del resumen en CSV, Excel y PDF.](figuras/fig-05-exportacion.png)

## 10. Equipos y colaboración

Los equipos se gestionan en `/panel/equipos`, accesible con **Mis equipos** desde **Mi espacio**. La página muestra **Crear un equipo**, **Unirme con un código** y **Tus espacios de trabajo**.

1. Escribir el nombre en **Nombre del equipo**, de 3 a 80 caracteres, y pulsar **Crear equipo**.
2. Para unirse, pegar el código de 64 caracteres en **Código de invitación** y pulsar **Aceptar y unirme**.
3. Abrir **Integrantes** para consultar propietario y miembros con su rol.
4. Como propietario, elegir en **Rol de la invitación** entre **Lector: consultar encuestas y resultados** y **Editor: también editar borradores**, y pulsar **Generar nuevo código**. El código se muestra una vez, dura siete días y reemplaza al anterior; **Revocar código** lo invalida.
5. Como propietario, cambiar el rol con **Cambiar a lector** o **Cambiar a editor**, o retirar a un integrante con **Retirar**. Cualquier integrante puede salir con **Salir del equipo** y confirmar con **Confirmar salida**.

**Permisos del equipo** recuerda que el propietario administra miembros e invitaciones y edita borradores, el editor edita y consulta resultados, y el lector consulta encuestas, resultados y exportaciones. Revocar una invitación no elimina a quienes ya la aceptaron.

Para compartir una encuesta se abre su gestión y se usa **Colaboración**: en **Compartir con** se elige **Solo yo** o un equipo y se pulsa **Guardar acceso**. Para cambiar de equipo debe guardarse primero **Solo yo**. El equipo consulta la encuesta, resultados y textos; los editores también modifican el borrador. El creador conserva publicación y cierre, y solo él decide con quién comparte.

## 11. Sorteos y recompensas

El pago es manual. AYNIK solo registra compromisos, condiciones, plazos y seguimiento; no recibe, retiene, transfiere ni garantiza dinero, ni dispone de proveedor de pagos, arbitraje o recordatorios por correo. La falta de confirmación no equivale a entrega completada.

El incentivo se configura en un borrador con acceso mediante cuenta, cierre futuro y máximo de respuestas entre 1 y 10 000. En un pago fijo, el máximo no puede superar los pagos ofrecidos.

1. Abrir la página de gestión del borrador.
2. Desplegar **Incentivos y compromiso de entrega** y pulsar **Añadir incentivo opcional** o, si ya existe, **Editar condiciones**.
3. Elegir **Modalidad**: **Sorteo** o **Pago fijo manual**.
4. Completar **Premio o recompensa**, **Condiciones y forma de entrega**, **Número de premios iguales** o **Pagos disponibles**, y **Fecha límite de entrega**.
5. En un pago, elegir **Moneda** (PEN, USD o EUR) e indicar **Importe por participante**. En un sorteo, indicar **Fecha prevista del sorteo**, posterior o igual al cierre y anterior a la entrega.
6. Pulsar **Guardar compromiso** y publicar. Las condiciones se bloquean al publicar; solo se quitan o modifican mientras el borrador siga privado, con **Quitar incentivo del borrador**.

El participante decide al enviar si se inscribe. La inscripción exige correo verificado, se registra con la respuesta y es voluntaria; una opinión desfavorable no excluye la recompensa. El creador ejecuta el sorteo con **Realizar sorteo** desde la fecha comprometida; la selección se registra una vez, sin reemplazo, entre inscripciones válidas y con bloqueo frente a sorteos simultáneos. No es una certificación independiente.

En `/panel/recompensas`, cada parte consulta **Mis recompensas** y su **Historial privado**. Los estados son **Inscrito al sorteo**, **Pendiente de entrega**, **No seleccionado**, **Entrega declarada · Pendiente de confirmación del participante**, **Recepción confirmada** y **Reclamación abierta**; un plazo vencido se marca **Plazo vencido**. El creador registra una referencia de entrega o responde a una reclamación; el participante confirma o reclama. Una nueva declaración del creador no cierra la reclamación: solo la confirmación del participante la resuelve.

Una entrega pendiente o vencida, una reclamación abierta o un sorteo atrasado bloquean nuevas encuestas incentivadas; las normales siguen disponibles. El sorteo atrasado puede ejecutarse sin cambiar su fecha registrada. Las inscripciones se guardan aparte de las respuestas y no se exponen en resultados ni exportaciones.

## 12. Ejemplos públicos

`/ejemplos` no requiere cuenta y reúne cinco muestras cerradas, con cinco preguntas y cinco respuestas ficticias por caso. Las tarjetas indican **Muestra pública · 5 respuestas simuladas** y **Ver proceso y resultados** abre el detalle.

1. Abrir `/ejemplos`.
2. Elegir una muestra: Universidad (recursos y hábitos de estudio), Instituto (evaluación de taller), Restaurante (atención y recomendación), Tienda (experiencia y factores de compra) o Servicios (resolución de solicitudes).
3. Revisar **Proceso completado**, que resume preguntas, vista previa, publicación, cinco participaciones y cierre por cupo.
4. Probar el formulario en **Prueba las preguntas sin guardar respuestas**; el modo de prueba no registra datos.
5. Consultar **Resultados simulados · 5 respuestas**, con frecuencias, promedios y NPS cuando corresponde.
6. Descargar el resumen de muestra con el panel **Descargar resumen de muestra**.

Las muestras son datos inventados y no constituyen ofertas de premios ni pagos. **Usar preguntas en mi encuesta** exige sesión, crea un borrador privado y no traslada respuestas, incentivos, equipo ni el carácter de muestra. Para cargarlas en otra instalación local se ejecuta, tras las migraciones, `pnpm --filter @aynik/api examples:seed`; el script conserva las muestras completas y se detiene ante una carga parcial.

![Figura 6. Ejemplos públicos de AYNIK con respuestas simuladas.](figuras/fig-03-ejemplos.png)

![Figura 7. AYNIK en un teléfono: navegación compacta con el botón Menú y acciones apiladas.](figuras/fig-07-movil.png)

## 13. Uso desde el teléfono (PWA)

AYNIK es una aplicación web progresiva, no un paquete nativo. El manifiesto `apps/web/public/manifest.json` declara **AYNIK**, modo `standalone`, inicio `/` e iconos de 192 y 512 píxeles. El trabajador `apps/web/public/sw.js` cachea portada, manifiesto e iconos y excluye `/api/`: los datos siempre se solicitan a la red.

La instalación solo se ofrece sobre la compilación de producción: el trabajador se registra únicamente cuando `NODE_ENV` es `production`, no en desarrollo. Se compila y arranca con `pnpm --filter @aynik/web build` y, para abrir la interfaz a otros dispositivos de la red local, con `pnpm --filter @aynik/web start:lan`, que escucha en `0.0.0.0:3000`.

La dirección que se abre en el teléfono debe ser un contexto seguro: `localhost` o una URL HTTPS. Una IP de la red local por HTTP no habilita el trabajador de servicio ni ofrece la instalación. Para la demostración existen tres caminos.

**Demostración en el equipo, sin teléfono.** En Chrome se abre `http://localhost:3000`, se pulsa `Ctrl+Shift+M` y se elige un modelo de teléfono. La barra lateral **Application** muestra el manifiesto, los iconos y el trabajador registrado; el icono de instalación de la barra de direcciones abre AYNIK en una ventana independiente, sin barra del navegador.

**Teléfono en la misma red, con HTTP.** Se ejecuta `pnpm --filter @aynik/web start:lan` y se abre `http://IP_DEL_EQUIPO:3000` desde el teléfono, con ambos dispositivos en la misma red y el puerto 3000 permitido en el cortafuegos. La interfaz y las encuestas funcionan con normalidad, pero la instalación requiere habilitar el origen como seguro: en Chrome para Android, `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, se agrega la dirección y se reinicia el navegador.

**Teléfono con HTTPS mediante túnel.** Es la ruta recomendada para la sustentación. Se descarga el cliente de Cloudflare (`winget install --id Cloudflare.cloudflared` en Windows o el paquete `.deb` oficial en Linux), se deja la web en ejecución y se abre el túnel hacia el puerto 3000:

```sh
cloudflared tunnel --url http://localhost:3000
```

La consola muestra una dirección `https://...trycloudflare.com`; al abrirla en el teléfono, el navegador ofrece **Instalar aplicación**. El túnel solo permanece activo mientras el comando se ejecuta y no requiere cuenta.

En Android, con Chrome:

1. Abrir la dirección de AYNIK.
2. Desplegar el menú del navegador.
3. Elegir **Instalar aplicación** o **Añadir a pantalla de inicio**.
4. Confirmar y abrir el icono resultante.

En iOS, con Safari:

1. Abrir la dirección de AYNIK.
2. Pulsar el botón Compartir.
3. Elegir **Añadir a pantalla de inicio**.
4. Confirmar con **Añadir** y abrir el icono.

La PWA requiere un servidor accesible y contexto seguro: HTTPS válido o `localhost`. Una IP local por HTTP no habilita el trabajador, y `127.0.0.1` en el teléfono apunta al teléfono, no al equipo que ejecuta AYNIK. Como los procesos se enlazan a `127.0.0.1`, el acceso móvil exige publicar la web con proxy y certificado. La interfaz se adapta a pantallas estrechas y **Menú** despliega la navegación; **Celular** solo simula un ancho, no el sistema operativo.

El trabajador no permite enviar respuestas sin conexión, no muestra notificaciones ni ofrece tienda de aplicaciones; la caché conserva el armazón, no los datos. La sesión y las encuestas se consultan en línea, y la instalación se repite en cada dispositivo.

## 14. Preguntas frecuentes

**¿Qué ocurre si la cuenta no está verificada?** Puede usarse para crear encuestas, responder y consultar resultados. La verificación solo es obligatoria para inscribirse en un incentivo; se solicita en `/panel/cuenta` con **Enviar enlace de verificación**, dura 24 horas y se consulta en Mailpit. Si ya está verificada, aparece **Correo verificado**.

**¿Por qué un enlace indica que la encuesta está cerrada?** Porque alcanzó su fecha, su cupo o un cierre manual. La página permite consultar las preguntas, pero no admite envíos. Una encuesta cerrada no puede volver a publicarse; el creador puede duplicarla.

**¿Qué hacer si el cupo de respuestas se agotó?** El cupo se cierra en la transacción que registra la última respuesta. El creador conserva los resultados y puede duplicar la encuesta; no es posible ampliar el máximo después de recibir respuestas, porque el contenido está bloqueado.

**¿Por qué no se ven los resultados de una encuesta?** Porque solo acceden el creador y el equipo al que se compartió. Conviene comprobar la cuenta y si el equipo fue asignado en **Colaboración**. Un enlace sin permiso muestra **Este espacio no está disponible**; el creador debe compartir la encuesta.

**¿Qué hacer si la exportación no descarga?** Se revisan las descargas del navegador, la sesión y el permiso de la cuenta. Los avisos distinguen sesión caducada, falta de permiso, archivo vacío y tiempo agotado; la descarga se cancela a los 60 segundos y puede reintentarse tras actualizar. También puede probarse otro formato.

**¿Cómo se restablece la contraseña?** Se abre `/recuperar-contrasena`, se escribe el correo y se pulsa **Enviar enlace de recuperación**. El enlace caduca a los 30 minutos y conduce a `/restablecer-contrasena`. Al guardar la nueva contraseña se cierran las sesiones anteriores; si el enlace caducó, se solicita otro.

**¿Se puede eliminar una encuesta?** Esta versión no ofrece esa opción en la interfaz ni en la API. Una encuesta puede cerrarse y conservarse o duplicarse; la eliminación requeriría intervenir la base de datos, con respaldo previo y fuera del uso normal.

**¿Qué cambia al usar otro dispositivo?** La cuenta, las encuestas y los resultados residen en el servidor: se accede al iniciar sesión. La participación pública se limita con una cookie, así que otro dispositivo puede permitir otra respuesta. La PWA se instala de nuevo en cada dispositivo y la sesión no se transfiere.
