# Continuidad: ejemplos e incentivos

Implementación local completada el 17 de octubre de 2026 (Lima), tras el reinicio autorizado de cuota. Repositorio en la misma carpeta AYNIK; datos anteriores conservados. No ampliar alcance por automatización.

## Entrega

- Cinco muestras públicas en /ejemplos, cada una con cinco preguntas y cinco respuestas simuladas; vista previa, resultados, exportaciones y copia a borrador privado. Ya cargadas; no duplicar.
- Sorteo y pago manual con inscripción voluntaria verificada, condiciones bloqueadas al publicar, fechas, seguimiento privado de entregas y reclamaciones, restricción de nuevas campañas incentivadas ante incumplimientos.
- Guía y límites: EJEMPLOS-Y-RECOMPENSAS.md. No hay custodia, transferencias, arbitraje, recordatorios por correo ni suplentes. No afirmar garantías económicas.
- Corregida persistencia de fecha/hora de cierre detectada en revisión de navegador. Campo nativo leído mediante FormData y onInput.

## Validación

- 16 pruebas unitarias API/web, 55 de integración y 33 web/SMTP correctas. Se repitieron las ocho de ejemplos/recompensas tras limitar campañas a 10000 respuestas.
- Build API/web y TypeScript correctos.
- Revisión en navegador: catálogo sin cuenta, resultados, vista previa sin guardar, copia a borrador, fecha de cierre persistida, configuración de sorteo y vista móvil a 390 px. Cuenta temporal y borrador de revisión retirados, sin tocar muestras ni usuarios existentes.
- Se comprobaron cinco muestras, cada una con cinco respuestas. Descargas CSV/Excel/PDF verificadas por pruebas HTTP.
- Servicios locales reiniciados en 127.0.0.1:3000 y 3001. Logs ignorados en backups/rewards-qa.
- Respaldo previo restaurado en base temporal: backups/aynik-2026-10-17T22-12-10-622Z-7de191.dump. Migraciones aditivas 20261018000800_rewards y 20261018000900_demo_examples aplicadas.

## Muestras persistentes

- Universidad: 5579253a-eab9-4c29-b5d0-028835bad67b
- Instituto: 5c87d636-3077-43d1-8509-ddcff2bb56a2
- Restaurante: 048fdf8d-a041-4163-8764-520d3040b806
- Tienda: 39bd2bb8-a7d3-415d-95bb-96be4dedb75a
- Servicios: e06aa600-4454-4e76-8424-6f0eacd84881

## Cierre

Antes de retomar comprobar git status y CI: si la entrega está confirmada y CI pasa, no añadir trabajo. Pausar continuar-mejoras-de-aynik-web al finalizar. Escritorio, despliegue público e identidad definitiva siguen fuera de alcance.
