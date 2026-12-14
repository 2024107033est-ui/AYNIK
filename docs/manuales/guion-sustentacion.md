<!-- manual: guion -->

## 1. Preparación cinco minutos antes

| Paso | Acción | Señal de que está listo |
| --- | --- | --- |
| 1 | Abrir Docker Desktop y esperar el motor | Icono de la ballena estable |
| 2 | `docker compose up -d --wait` | «Container aynik-postgres-1 Healthy» |
| 3 | `pnpm dev` | «Ready» en 3000 y «Nest application successfully started» |
| 4 | Abrir dos pestañas: `http://localhost:3000` y `http://localhost:8025` | Portada y Mailpit cargados |
| 5 | Dejar abierta la terminal y subir el volumen | — |

Tener listo el enlace del teléfono solo si la red lo permite; si no, usar la vista móvil del navegador con `Ctrl+Shift+M`. Las cuentas y encuestas de demostración ya existen: no hace falta crearlas en vivo.

Repositorio de la entrega, con el código y todos los documentos: [github.com/2024107033est-ui/AYNIK](https://github.com/2024107033est-ui/AYNIK). Conviene tenerlo abierto en una pestaña por si el jurado pide ver el historial de commits.

## 2. Guion de siete minutos

### 0:00 a 0:50 · Presentación

Se nombra el equipo y el problema en una frase: «las encuestas académicas se dispersan en formularios, hojas de cálculo y mensajes». Después la propuesta: AYNIK reúne creación, participación y análisis en una sola aplicación web, y esa misma aplicación se instala en el teléfono sin pasar por una tienda.

### 0:50 a 1:40 · Arquitectura en una frase

Se muestra el diagrama de arquitectura del manual de configuración: navegador, Next.js en el puerto 3000, API NestJS en el 3001, PostgreSQL en el 55432 y Mailpit para el correo de prueba. Una frase de cierre: «todo corre en el equipo, sin servicios externos».

### 1:40 a 3:00 · Recorrido del participante

1. Abrir la portada y señalar los dos botones: **Explorar encuestas** y **Crear una encuesta**.
2. Entrar a `/encuestas` y mostrar las dos encuestas publicadas.
3. Abrir una y responder dos preguntas en vivo; pulsar **Enviar mis respuestas**.
4. Volver a la encuesta y señalar el contador de respuestas actualizado.

Frase de apoyo: «la participación no exige cuenta: el enlace y el QR bastan».

### 3:00 a 4:20 · Recorrido del creador

1. En `/panel`, pulsar **+ Crear encuesta**.
2. Elegir la plantilla **Educación** y mostrar cómo aparecen título, descripción y tres preguntas editables.
3. Cambiar el título y publicar con **Publicar encuesta**.
4. En **Comparte tu encuesta**, pulsar **Copiar enlace** y **Descargar QR**.

Frase de apoyo: «las preguntas quedan bloqueadas al recibir la primera respuesta; eso protege la comparabilidad de los datos».

### 4:20 a 5:30 · Resultados

Abrir `/panel/encuestas/{id}/resultados` de una encuesta con respuestas y recorrer, en este orden: tabla de frecuencias, promedio y desviación, índice NPS cuando exista y la lectura automática. Cerrar con **Descargar CSV**, **Descargar Excel** y **Descargar PDF** mostrando un archivo descargado.

Frase de apoyo: «el análisis es descriptivo y agregado: no expone identidades ni textos individuales».

### 5:30 a 6:30 · Versión móvil

Mostrar AYNIK en un teléfono, o la vista móvil con `Ctrl+Shift+M`. Señalar el botón **Menú**, las acciones apiladas y el modo `standalone` de la instalación. Si se usa el teléfono, abrir la dirección HTTPS del túnel y pulsar **Instalar aplicación**.

Frase de apoyo: «es la misma aplicación, instalable, sin tienda y sin costos de publicación».

### 6:30 a 7:00 · Cierre

Enumerar los entregables: aplicación web y móvil en GitHub, manual de instalación, manual de configuración y manual de uso con capturas. Cerrar con los límites declarados: recompensas de pago manual, sin custodia de dinero, y análisis descriptivo sin pruebas de hipótesis.

## 3. Preguntas previsibles y respuesta breve

| Pregunta | Respuesta |
| --- | --- |
| ¿Por qué PWA y no una app nativa? | Una sola base de código, instalación inmediata, sin tiendas ni compilaciones por plataforma. |
| ¿Funciona sin internet? | La interfaz queda en caché, pero los datos se consultan en línea; sin servidor no hay encuestas ni resultados. |
| ¿Dónde se guardan los datos? | En PostgreSQL local; cada instalación conserva su propia base. |
| ¿Cómo se protegen las respuestas? | Sesión con cookie `httpOnly`, resultados agregados y exportaciones sin identidades. |
| ¿Qué falta para producción? | Dominio, TLS, proveedor SMTP real, respaldos programados y secretos gestionados. |

## 4. Errores frecuentes durante la demostración

| Síntoma | Causa | Acción inmediata |
| --- | --- | --- |
| La portada no carga | Procesos detenidos | Volver a `pnpm dev` y esperar «Ready» |
| Error de base de datos | Contenedor detenido | `docker compose up -d --wait` |
| «No se pudo iniciar sesión» | Servidor de correo o sesión expirada | Reingresar con la cuenta de demostración |
| El teléfono no abre la dirección IP | Cortafuegos o red distinta | Usar el túnel HTTPS o la vista móvil del navegador |
| La instalación móvil desaparece | El enlace del túnel cambió | Volver a abrir el túnel y reinstalar |

## 5. Encendido y apagado rápido

Encendido, en este orden:

```sh
docker compose up -d --wait
pnpm dev
```

Apagado, en este orden:

```sh
# Ctrl+C en la terminal de pnpm dev
docker compose down
```

`docker compose down` detiene y elimina los contenedores conservando el volumen con las encuestas. Nunca se agrega `-v`: esa opción borra la base completa.

## 6. Qué ocurre con la aplicación instalada en el teléfono

El icono instalado no es una copia autónoma: abre la misma aplicación servida por el equipo. Por eso necesita que el servidor esté encendido y accesible desde el teléfono.

| Situación | Qué se ve en el teléfono |
| --- | --- |
| Servidor encendido y misma red | Funciona completo con HTTP y la instalación se conserva |
| Servidor encendido con túnel HTTPS | Funciona completo y se instala como aplicación |
| Servidor apagado | Se abre el armazón desde la caché, sin encuestas ni resultados |
| Cambió la dirección del túnel | El icono deja de responder; se vuelve a abrir el túnel e instalar |

La caché del trabajador conserva la portada, el manifiesto, los iconos y los recursos estáticos; no guarda encuestas, respuestas ni resultados. Para una demostración fuera de la red local se necesita un servidor publicado con dominio y HTTPS estable.
