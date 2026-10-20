# Hito 8: operación local y revisión de dependencias

> Documento histórico de una etapa de desarrollo. Para el alcance vigente consulta el [README](../README.md) y las guías actuales.

## Diagnóstico

`pnpm run doctor` comprueba archivos de entorno sin imprimir su contenido, estado y salud de contenedores, frontend, conexión API/PostgreSQL y buzón local. Termina con código distinto de cero si falta algún servicio. No instala herramientas ni modifica la configuración.

## Copias de seguridad

`pnpm db:backup` ejecuta `pg_dump` en formato personalizado y guarda un archivo en `backups/`, excluido de Git. Después lo restaura en una base temporal con nombre aleatorio, comprueba el esquema y elimina esa base temporal. No reemplaza la base activa.

Para volver a verificar una copia existente:

```sh
pnpm db:backup:verify backups/ARCHIVO.dump
```

Solo acepta archivos `.dump` dentro de la carpeta de copias. El respaldo contiene datos privados, sesiones y resúmenes de contraseñas: conservarlo en almacenamiento protegido, cifrarlo antes de trasladarlo y establecer una política de retención. No hay subida automática ni copia remota. Si la limpieza de una base temporal falla, el comando lo informa; no repetir una restauración sobre la base activa.

No se incluye un comando de restauración destructiva automática. Una recuperación real requiere detener escrituras, comprobar la copia y acordar el destino y la pérdida de cambios posteriores.

## Dependencias y cabeceras

Se fijó la dependencia transitiva `@prisma/config > deepmerge-ts` en `8.0.2` para resolver [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx). Se comprobaron generación de Prisma, migraciones, validación de esquema y pruebas. La auditoría de producción no reportó vulnerabilidades conocidas en esta ejecución; esto no garantiza ausencia de vulnerabilidades futuras.

El frontend incorpora cabeceras para bloquear inclusión en marcos, impedir detección alternativa de tipos y limitar cámara, micrófono y geolocalización. La política CSP acota marcos, base y objetos; no es una política completa de scripts con nonce. HTTPS y una configuración de producción siguen siendo requisitos del despliegue público.

## CI

GitHub Actions verifica además que una copia pueda restaurarse en una base temporal y ejecuta la auditoría de dependencias de producción. Los respaldos del runner no se publican como artefactos. Los recorridos HTTP esperan que la API, PostgreSQL y frontend estén disponibles antes de comenzar.

## Pendiente para producción

Dominio y TLS, proveedor SMTP y credenciales, copias cifradas externas, monitorización, política de retención, límites distribuidos para varias instancias y revisión de privacidad antes de recoger datos reales públicamente. No se ha desplegado AYNIK a Internet ni contratado servicios.
