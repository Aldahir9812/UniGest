# Despliegue de UniGest en EC2

UniGest utiliza dos imágenes. El Nginx del contenedor `frontend` sirve la interfaz React y envía `/api/` a Spring Boot (puerto interno 8080) por la red privada `app`. Solo el frontend se publica, y únicamente en `127.0.0.1` del EC2. El Nginx instalado en el host termina HTTPS (Certbot) y hace proxy a ese puerto. La API se conecta a MySQL 8 compartido por la red Docker `mysql-net`.

| Ambiente | URL pública | Puerto interno (blue / green) |
| --- | --- | --- |
| Prod | `https://unigest.<dominio>.duckdns.org` | `127.0.0.1:3301` / `3351` |
| Test | `https://test-unigest.<dominio>.duckdns.org` | `127.0.0.1:3311` / `3361` |

## Preparar EC2 y Jenkins

1. El aprovisionamiento del servidor (`setup_ec2.sh`) instala Docker, Jenkins nativo, Nginx y Certbot. También crea la red `mysql-net`, el contenedor MySQL y los esquemas `unigest_test` y `unigest_prod`, cada uno con su usuario y permisos de migración Flyway.
2. Crea un **Multibranch Pipeline** con **GitHub Branch Source** que descubra `develop`, `test` y `prod`, y activa el webhook de GitHub hacia Jenkins.
3. Crea dos credenciales de Jenkins de tipo **Secret file** con IDs `unigest-test-env` y `unigest-prod-env`, a partir de [la plantilla de variables](../.env.example). Usa una clave JWT distinta en cada entorno. `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD` crean la primera cuenta.

## Flujo de ramas

- `develop` construye las dos imágenes.
- El PR `develop → test` entrega a pruebas. Tras fusionarlo, Jenkins hace un despliegue **blue/green**:
  1. Levanta el color inactivo.
  2. Espera a que el healthcheck `/api/status` esté `healthy`.
  3. Cambia el upstream del Nginx del host, recarga y apaga el color anterior.
- Después de verificar el HTTPS y el recorrido funcional en pruebas, el PR `test → prod` entrega a producción con el mismo mecanismo.
- `main` conserva la subida inicial según la rúbrica.

## Ejecutar Compose manualmente en el servidor

```sh
export IMAGE_TAG=manual FRONT_PORT=3311
docker compose --env-file /ruta/segura/unigest-test.env -p unigest-test-manual up --build --wait --wait-timeout 300
curl -fsS http://127.0.0.1:3311/api/status
```

Para comprobar la ruta pública, solicita `GET /api/status` en el dominio HTTPS asignado. Debe responder `{"status":"UP"}`. Para validar el despliegue de pruebas, sigue el [recorrido de demostración](../client/README.md#recorrido-de-demostración).
