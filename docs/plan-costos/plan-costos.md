## 1. Propósito y alcance

Este documento define cómo se estiman, presupuestan y controlan los costos del proyecto AYNIK, aplicación web y móvil de encuestas colaborativas correspondiente al curso Gestión de TI. Abarca la estimación por paquetes de trabajo, la línea base de costos, las reservas, las reglas de control mediante valor ganado, el procedimiento de cambios y el cierre económico.

El alcance corresponde a la versión 0.1.0 del MVP durante ocho semanas de trabajo del equipo AYNIK (cuatro integrantes). No incluye el mantenimiento posterior a la entrega, el escalamiento a infraestructura comercial ni la contratación de servicios profesionales. La moneda de trabajo es el sol peruano (S/); los valores en dólares, si aparecen, usan un tipo de cambio referencial de S/ 3,75 por dólar estadounidense.

## 2. Referencias y supuestos

La estimación se construye sobre los siguientes supuestos, que deben verificarse antes de cada actualización del presupuesto:

| Supuesto | Valor | Efecto si cambia |
| --- | --- | --- |
| Duración del proyecto | 8 semanas | Recalcula la distribución semanal de la línea base. |
| Esfuerzo total del equipo | 490 horas | Es el principal componente del costo. |
| Tarifa de valoración por hora | S/ 15,00 a S/ 18,00 | Ajusta el costo de mano de obra. |
| Herramientas y servicios | Planes gratuitos | GitHub Free, Cloudflare Tunnel, Let's Encrypt y correo transaccional gratuito. |
| Equipos e internet | Aporte de los integrantes | No se facturan; no figuran como desembolso. |
| Hosting de demostración | 3 meses | Cubre la sustentación y la validación con usuarios. |
| Tipo de cambio | S/ 3,75 por US$ 1 | Solo aplica si un servicio se cobra en dólares. |

Las tarifas por hora son un valor de referencia académico que mide el costo de oportunidad del tiempo del equipo; no representan pagos ni planilla. Los servicios de pago futuro no forman parte de la línea base y se describen en la sección 12.

## 3. Roles y responsabilidades

| Rol | Responsabilidad en la gestión de costos |
| --- | --- |
| Líder y analista (Cáceres Pacuri Jhoselynne Franzsheszka) | Aprueba el presupuesto y los cambios; autoriza el uso de la reserva de contingencia; presenta los informes. |
| Arquitecto y coordinador técnico (Mamani Ojeda Brayan Omar) | Consolida la estimación, mantiene la hoja de presupuesto y el registro de horas, y calcula el valor ganado. |
| Frontend y UX/UI (Sánchez Moreno Mamani Danna) | Registra sus horas por fase, valida el costo de las actividades de diseño y comunica desviaciones. |
| Backend y BD (Yucra Humpire Jhon Gary) | Registra sus horas por fase, controla el gasto de infraestructura y comunica desviaciones. |
| Docente del curso | Actúa como patrocinador: revisa la línea base y autoriza la reserva de gestión. |

Cada integrante reporta sus horas al cierre de la semana. El coordinador técnico concentra los registros y publica el estado de costos antes de la reunión semanal.

## 4. Enfoque de estimación

Se combinan dos técnicas. La estimación paramétrica valora las horas por rol con una tarifa horaria; la estimación por analogía se usa para los paquetes no laborales, que se comparan con proyectos académicos de alcance similar. El resultado se organiza por fases del ciclo de vida:

| Fase | Semanas | Entregable principal |
| --- | --- | --- |
| F1. Inicio | 1–2 | Acta de constitución, alcance y plan de trabajo. |
| F2. Análisis y diseño | 3–4 | Requisitos, arquitectura, modelo de datos y prototipos. |
| F3. Construcción | 5–6 | Módulos de la web, la API y la base de datos; soporte PWA. |
| F4. Verificación y documentación | 7 | Pruebas, correcciones y manuales. |
| F5. Cierre y entrega | 8 | Conformidad de entregables, guion de sustentación y cierre. |

La precisión esperada es de orden de magnitud a presupuesto definitivo (clase 3 de la práctica habitual), suficiente para un proyecto académico de alcance cerrado.

## 5. Estructura de costos

Los costos se agrupan en cinco categorías. Las dos primeras concentran el 98,6 % del presupuesto.

| Categoría | Descripción | Costo (S/) |
| --- | --- | --- |
| Mano de obra | Horas del equipo valoradas por rol. | 7 980,00 |
| Infraestructura | VPS de demostración, dominio y certificados. | 280,00 |
| Licencias | Herramientas de desarrollo y diseño. | 0,00 |
| Materiales de entrega | Impresión, encuadernación y separadores. | 90,00 |
| Reuniones | Coordinación presencial y refrigerios. | 50,00 |
| **Costos directos** | **Suma de las categorías anteriores.** | **8 400,00** |

Las licencias son nulas porque el proyecto usa software libre y planes gratuitos: Node.js, pnpm, Next.js, NestJS, PostgreSQL, Docker, GitHub y Cloudflare. Git y Docker Desktop se usan en su plan gratuito para uso académico; si la institución superara los umbrales del fabricante se migraría a Docker Engine, sin cambio de costo.

## 6. Estimación detallada

### 6.1 Mano de obra

| Rol | Horas | Tarifa (S/ por hora) | Costo (S/) |
| --- | --- | --- | --- |
| Líder y analista | 100 | 18,00 | 1 800,00 |
| Arquitecto y coordinador técnico | 110 | 18,00 | 1 980,00 |
| Frontend y UX/UI | 140 | 15,00 | 2 100,00 |
| Backend y BD | 140 | 15,00 | 2 100,00 |
| **Total** | **490** | — | **7 980,00** |

### 6.2 Infraestructura y otros costos

| Rubro | Cantidad | Unitario (S/) | Costo (S/) |
| --- | --- | --- | --- |
| VPS (2 vCPU, 4 GB) para demostración | 3 meses | 75,00 | 225,00 |
| Dominio propio | 1 año | 55,00 | 55,00 |
| Certificado TLS | 1 | 0,00 | 0,00 |
| Correo transaccional | 3 meses | 0,00 | 0,00 |
| Impresión de manuales, guion y hoja final (A5) | 3 juegos | 16,50 | 49,50 |
| Archivadores A5, separadores y etiquetas | 3 | 13,50 | 40,50 |
| Reuniones de coordinación | 2 | 25,00 | 50,00 |
| **Total** | — | — | **420,00** |

La impresión se calcula sobre 55 páginas por juego; cada juego reúne los tres manuales, el guion y la hoja final con el código QR.

### 6.3 Distribución por fase

Los costos directos se distribuyen según el esfuerzo de cada fase; la reserva de contingencia se asigna por exposición al riesgo.

| Fase | Mano de obra (S/) | Otros (S/) | Directo (S/) | Contingencia (S/) | Base (S/) |
| --- | --- | --- | --- | --- | --- |
| F1. Inicio | 840,00 | 20,00 | 860,00 | 0,00 | 860,00 |
| F2. Análisis y diseño | 2 070,00 | 30,00 | 2 100,00 | 100,00 | 2 200,00 |
| F3. Construcción | 2 610,00 | 80,00 | 2 690,00 | 400,00 | 3 090,00 |
| F4. Verificación y documentación | 1 470,00 | 130,00 | 1 600,00 | 200,00 | 1 800,00 |
| F5. Cierre y entrega | 990,00 | 160,00 | 1 150,00 | 140,00 | 1 290,00 |
| **Total** | **7 980,00** | **420,00** | **8 400,00** | **840,00** | **9 240,00** |

## 7. Línea base de costos

La línea base de costos es el costo directo más la reserva de contingencia: **S/ 9 240,00**. El presupuesto total del proyecto, que se denomina presupuesto hasta la conclusión (BAC), suma la reserva de gestión: **S/ 9 660,00**.

| Semana | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Base semanal (S/) | 430 | 430 | 1 100 | 1 100 | 1 545 | 1 545 | 1 800 | 1 290 | 9 240 |
| Acumulada (S/) | 430 | 860 | 1 960 | 3 060 | 4 605 | 6 150 | 7 950 | 9 240 | — |

La línea base no se modifica sin una solicitud de cambio aprobada. La reserva de gestión queda fuera de ella y solo se autoriza por el docente o el patrocinador.

## 8. Reservas

| Reserva | Monto (S/) | Cálculo | Quién la autoriza | Uso previsto |
| --- | --- | --- | --- | --- |
| Contingencia | 840,00 | 10 % del costo directo | Líder, con informe del coordinador técnico | Riesgos identificados y aceptados. |
| Gestión | 420,00 | 5 % del costo directo | Docente o patrocinador | Riesgos no identificados o cambios de alcance. |

La contingencia se descompone por riesgo en la sección 12. Su uso se acompaña de una orden que indica el riesgo materializado, el monto y el saldo restante. La reserva de gestión no se asigna a tareas y no se muestra en los informes semanales hasta que se utiliza.

## 9. Control de costos

El control se realiza con valor ganado sobre la línea base. Cada semana, con el avance reportado, se calculan las siguientes métricas:

| Indicador | Fórmula | Interpretación |
| --- | --- | --- |
| Valor planificado (PV) | Presupuesto acumulado a la fecha | Trabajo que debería estar hecho. |
| Valor ganado (EV) | Presupuesto del trabajo terminado | Presupuesto que representa lo realizado. |
| Costo real (AC) | Horas valoradas y facturas ejecutadas | Costo efectivo a la fecha. |
| Variación de costo (CV) | EV − AC | Positiva: ahorro; negativa: sobrecosto. |
| Variación de cronograma (SV) | EV − PV | Positiva: adelanto; negativa: atraso. |
| Índice de desempeño de costo (CPI) | EV ÷ AC | Mayor que 1: eficiencia; menor que 1: desviación. |
| Índice de desempeño de cronograma (SPI) | EV ÷ PV | Mayor que 1: adelanto. |
| Estimación a la conclusión (EAC) | BAC ÷ CPI | Costo esperado al final del proyecto. |
| Variación a la conclusión (VAC) | BAC − EAC | Ahorro o exceso esperado. |

### 9.1 Umbrales de acción

| Condición | Acción |
| --- | --- |
| CPI y SPI entre 0,95 y 1,05 | Seguimiento normal, sin acción correctiva. |
| CPI o SPI menor que 0,95 | Plan correctivo en 48 horas: reasignar horas, reducir alcance o pedir cambio. |
| Desviación mayor al 10 % del presupuesto de una fase | Solicitud de cambio al docente. |
| Uso de reserva de contingencia | Autorización del líder y registro en la hoja de control. |
| Uso de reserva de gestión | Autorización del docente y actualización de la línea base. |

### 9.2 Ejemplo de corte al final de la semana 4

| Indicador | Resultado | Lectura |
| --- | --- | --- |
| PV | S/ 3 060,00 | Hasta la semana 4 se debía gastar 3 060 soles. |
| EV | S/ 2 950,00 | El trabajo terminado vale 2 950 soles. |
| AC | S/ 3 100,00 | Se gastó 3 100 soles. |
| CV | −S/ 150,00 | Sobrecosto de 150 soles. |
| SV | −S/ 110,00 | Retraso equivalente a 110 soles de trabajo. |
| CPI | 0,95 | El equipo gasta 1,05 por cada sol producido. |
| SPI | 0,96 | Avance ligeramente por detrás de lo previsto. |
| EAC | S/ 10 151,00 | Al ritmo actual el proyecto costaría 10 151 soles. |
| VAC | −S/ 491,00 | Exceso esperado de 491 soles sobre el BAC. |

El corte activa el umbral: el CPI está en el límite y se emite un plan correctivo con revisión de horas de la fase 3 y reducción de actividades no críticas. La EAC se recalcula cada semana; con el BAC en S/ 9 660,00, la desviación proyectada de −S/ 491,00 se cubre con parte de la reserva de gestión solo si el docente la autoriza.

## 10. Gestión de cambios

Todo cambio que altere el alcance, el cronograma o el costo sigue este procedimiento:

1. **Identificar y describir** el cambio y su motivo.
2. **Cuantificar** el impacto en horas, costo y fecha con el responsable técnico.
3. **Registrar** la solicitud en la hoja de control, con fecha y estado.
4. **Evaluar** la solicitud el líder y, si supera el 10 % de una fase, el docente.
5. **Aprobar o rechazar** por escrito; si se aprueba, se actualiza la línea base y se comunica al equipo.
6. **Verificar** el cumplimiento del cambio y su efecto en el CPI en los cortes siguientes.

Un cambio sin aprobación no se ejecuta y no modifica la línea base. Los cambios de precio de servicios externos se tratan como riesgos hasta que se conviertan en gasto.

## 11. Informes y registro

| Instrumento | Frecuencia | Responsable | Contenido |
| --- | --- | --- | --- |
| Registro de horas | Semanal | Cada integrante | Fecha, tarea, fase, horas y rol. |
| Hoja de control de costos | Semanal | Coordinador técnico | PV, EV, AC, CPI, SPI, EAC, saldos de reserva. |
| Informe de estado | Semanal | Líder | Resumen de avance, desviaciones, acciones y decisiones. |
| Acta de cierre económico | Final | Líder y docente | Comparación entre presupuesto y costo real, reservas usadas y lecciones. |

Los registros se conservan en una hoja de cálculo del repositorio, excluida de la publicación por contener datos internos. Las facturas y comprobantes de infraestructura y materiales se archivan con la fecha y el concepto.

## 12. Riesgos de costo

| Riesgo | Probabilidad | Impacto (S/) | Exposición (S/) | Respuesta |
| --- | --- | --- | --- | --- |
| Curva de aprendizaje del equipo | Media | 300 | 300 | Emparejamiento en tareas críticas y margen en la fase 3. |
| Defectos detectados tarde | Media | 250 | 250 | Pruebas automáticas y verificación en cada commit. |
| Cambio de cuota o precio del correo transaccional | Baja | 120 | 120 | Mailpit en la demostración y proveedor alternativo gratuito. |
| Variación del precio de hosting en dólares | Baja | 90 | 90 | Pago mensual, cotización en soles y comparación de proveedores. |
| Reposición de impresión por error de formato | Baja | 80 | 80 | Revisión del PDF final antes de imprimir. |
| **Total** | — | — | **840** | **Cubre la reserva de contingencia.** |

## 13. Cierre del proyecto

Al finalizar la semana 8 se realiza el cierre económico: se comparan el costo real y el presupuesto, se informa el saldo de cada reserva y se documentan las lecciones aprendidas. El cierre se aprueba en la reunión de entrega con el docente. Los actores involucrados reciben el informe final y el archivo de sustento; los materiales de entrega se conservan como evidencia en el pioner pequeño.
