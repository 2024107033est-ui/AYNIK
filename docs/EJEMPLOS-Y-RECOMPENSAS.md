# Ejemplos públicos e incentivos manuales

## Cinco recorridos completos

La sección `/ejemplos` no requiere cuenta. Contiene muestras cerradas con cinco preguntas y cinco respuestas inventadas por caso. Permite probar el formulario sin guardar respuestas, revisar resultados, descargar resúmenes CSV/Excel/PDF y copiar preguntas a un borrador propio al iniciar sesión. Las copias no incluyen respuestas, incentivos, equipo ni el indicador de muestra pública.

| Caso        | Objetivo                         | Comprobación esperada                                              | Incentivo ficticio                                                                 |
| ----------- | -------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Universidad | Recursos y hábitos de estudio    | Satisfacción media 4/5; biblioteca 40 %, videos 40 %, apuntes 20 % | Ninguno                                                                            |
| Instituto   | Evaluación de taller             | Valoración media 4/5; turno mañana 60 %                            | Dos cuadernos sorteados entre cinco inscripciones; entrega y recepción registradas |
| Restaurante | Atención y recomendación         | Satisfacción 3.8/5; NPS 40; local 60 %                             | Ninguno                                                                            |
| Tienda      | Experiencia y factores de compra | Valoración 4/5; precio 60 %, calidad 40 %, entrega 40 %            | Cinco pagos manuales simulados de PEN 2, confirmados                               |
| Servicios   | Resolución de solicitudes        | Satisfacción 3.6/5; NPS 20; resolución completa 60 %               | Ninguno                                                                            |

Cada caso recorre creación, configuración, publicación, cinco envíos válidos, cierre automático por cupo y resultados. Las pruebas verifican promedios, NPS cuando aplica y exportaciones. Las selecciones múltiples pueden sumar más de 100 %. Los textos opcionales vacíos figuran como omitidos. Los datos pequeños y ficticios no permiten inferencias sobre una población real.

Para cargar las muestras en otra instalación local, después de las migraciones:

```powershell
pnpm --filter @aynik/api examples:seed
```

El script conserva las muestras ya completas; no reinicia datos. Si encuentra una carga parcial, se detiene para revisión. Usa cuentas técnicas sin contraseña utilizable y correos `example.invalid`. Las muestras se identifican por `isDemo`, que no puede modificarse mediante los formularios o API de creación. Solo sus resultados y descargas tienen acceso público; las encuestas normales mantienen autorización privada.

## Crear un incentivo

1. Guardar un borrador con acceso mediante cuenta, fecha futura de cierre y máximo de respuestas entre 1 y 10000.
2. Abrir su página de gestión y expandir **Añadir incentivo opcional**.
3. Elegir sorteo o pago fijo manual. Indicar descripción, condiciones y modo de entrega, cantidad disponible y fecha máxima de entrega. Para pago indicar moneda PEN/USD/EUR e importe; para sorteo indicar fecha posterior o igual al cierre y anterior a la entrega.
4. Para pagos, el cupo total de respuestas no puede superar la cantidad de pagos ofrecidos. Se guarda el importe como unidades menores enteras.
5. Guardar el compromiso y publicar. La publicación bloquea las condiciones y la edición del contenido, incluso sin respuestas. Solo se pueden quitar o cambiar incentivos mientras el borrador siga privado. Una campaña incentivada no admite cierre manual anticipado: termina por fecha o cupo.

El participante decide al enviar si desea inscribirse. La inscripción exige correo verificado y se registra en la misma transacción que la respuesta. Puede responder sin inscribirse; no se permite añadir una inscripción después. La validación es objetiva: cuenta, plazo, cupo y respuestas formalmente válidas; una opinión desfavorable no excluye la recompensa. Una cuenta no equivale a una persona única.

## Sorteo y entrega

- El creador ejecuta el sorteo desde su fecha comprometida. Se seleccionan hasta los premios disponibles, sin reemplazo, usando números aleatorios criptográficos. Bloqueo transaccional impide sorteos simultáneos o repetidos. No es una certificación independiente ni una prueba criptográfica pública.
- Los inscritos no seleccionados conservan el registro de su resultado. Los seleccionados pasan a pendiente de entrega; los pagos fijos llegan directamente a ese estado al inscribirse.
- En `/panel/recompensas`, cada parte consulta sus compromisos y el historial privado. El creador registra una referencia textual de entrega; no hay archivos adjuntos ni datos bancarios. El participante confirma recepción o abre una reclamación.
- Una nueva declaración del creador no cierra una reclamación. Solo la confirmación del participante la resuelve en esta versión. La falta de confirmación no se trata como recepción.
- El vencimiento se muestra al consultar el panel. Una entrega pendiente/vencida, una reclamación o un sorteo atrasado bloquea la publicación de nuevas encuestas incentivadas de ese creador. Las encuestas normales siguen disponibles. El sorteo atrasado puede ejecutarse para cumplir el compromiso, sin cambiar su fecha registrada.
- Los datos de inscripción se guardan separados de las respuestas; no se exponen nombres, correos ni vínculos de identidad en resultados o exportaciones. Las referencias privadas son visibles solo para el participante y el creador, no para todo el equipo.

## Límites de esta primera versión

AYNIK registra compromisos de entrega manual. No recibe, retiene, transfiere ni garantiza dinero. No hay financiación anticipada, proveedor de pagos, arbitraje administrativo, verificación de comprobantes, recordatorios por correo ni selección de suplentes con plazo de reclamación del premio. Un inscrito a un sorteo aún no ejecutado ve su estado y el creador queda bloqueado si incumple, pero no hay un trámite específico de reclamación por sorteo pendiente. Los plazos son fechas absolutas; no se calculan desde una reclamación del ganador.

Antes de ofrecer garantías económicas reales debe definirse proveedor, operación y proceso de resolución. Las muestras no constituyen ofertas de premios o pagos. La aplicación sigue ejecutándose localmente; acceso público a las muestras significa sin cuenta dentro de esa instalación, no despliegue en Internet.

## Verificación

`examples-rewards.integration.ts` prueba los cinco recorridos, inscripción verificada, opt-out, permisos, sorteo concurrente, plazos, cierre, restricciones por pendientes y aislamiento de resultados privados. `rewards.web.ts` verifica los proxies con sesión/mismo origen, inscripción, entrega, reclamación, confirmación, copias y descargas públicas exclusivamente de muestras. Las pruebas eliminan solo sus propios datos temporales.
