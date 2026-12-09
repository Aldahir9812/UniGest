# Despliegue de UniGest en EC2

UniGest utiliza dos imágenes. Nginx sirve la interfaz React en el puerto interno 80 y envía `/api/` a Spring Boot en el puerto interno 8080. Compose conecta el frontend al proxy inverso del equipo y la API a MySQL 8 compartido. Los servicios de UniGest quedan accesibles a través de sus redes Docker.

## Preparar EC2 y Jenkins

1. Instala Docker y el complemento Compose en el agente Linux de Jenkins. Asigna al agente la etiqueta `docker` y acceso al daemon Docker de EC2. Las imágenes se construyen y se ejecutan en ese mismo daemon.
2. Conecta el proxy inverso y MySQL a sus respectivas redes Docker externas. Configura un esquema y una cuenta de MySQL para cada entorno. La API aplica migraciones con Flyway, por lo que la cuenta necesita los permisos de migración y de operación sobre su propio esquema.
3. Crea un **Multibranch Pipeline** con **GitHub Branch Source**. Usa una credencial de Jenkins con acceso al repositorio privado `Aldahir9812/UniGest`. Descubre `develop`, `test` y `prod`, y configura la integración por webhook con la URL de Jenkins. Un agente con acceso a Docker debe ejecutar únicamente código confiable del proyecto.
4. Crea dos credenciales de Jenkins de tipo **Secret file** con IDs `unigest-test-env` y `unigest-prod-env`. Usa [la plantilla de variables](../.env.example). Define `UNIGEST_PROXY_NETWORK`, `UNIGEST_DATABASE_NETWORK` y los datos de MySQL. `DB_HOST` debe resolver desde la red de MySQL. Usa una clave JWT distinta en cada entorno. Las variables `SUPERADMIN_EMAIL` y `SUPERADMIN_PASSWORD` crean la primera cuenta. Jenkins asigna el alias del frontend según la rama.
5. En el proxy compartido, apunta el destino de pruebas a `http://unigest-test:80` y el de producción a `http://unigest-prod:80`. Configura los nombres externos con el equipo y verifica HTTPS mediante su configuración común de DuckDNS, Nginx y Certbot.

## Flujo de ramas

- `develop` construye las dos imágenes.
- El PR `develop → test` entrega a pruebas. Tras fusionarlo, Jenkins levanta `unigest-test` y comprueba que Nginx responda por `/api/status`.
- Después de verificar el HTTPS y el recorrido funcional en pruebas, el PR `test → prod` entrega a producción. Jenkins levanta `unigest-prod` con su propia configuración.
- `main` conserva la subida inicial según la rúbrica.

## Ejecutar Compose manualmente en el servidor

Desde la raíz del repositorio, usa un archivo de entorno seguro con los valores del entorno que vayas a levantar. Incluye `UNIGEST_PROXY_ALIAS` y usa un nombre de proyecto distinto para cada entorno.

```sh
docker compose --env-file /ruta/segura/unigest-test.env -p unigest-test config --quiet
docker compose --env-file /ruta/segura/unigest-test.env -p unigest-test up --build --wait --wait-timeout 150
docker compose --env-file /ruta/segura/unigest-test.env -p unigest-test ps
```

Para comprobar la ruta pública, solicita `GET /api/status` en el dominio HTTPS asignado. Debe responder `{"status":"UP"}`. Para validar el despliegue de pruebas, sigue el [recorrido de demostración](../client/README.md#recorrido-de-demostración).
