# API y lógica de negocio

UniGest utiliza Java 21, Spring Boot y MySQL 8. Flyway aplica las migraciones al arrancar. Spring Security controla el acceso a la API con tokens JWT y guarda las contraseñas como hashes BCrypt.

## Ejecutar en local

Prepara un esquema vacío en MySQL 8 para UniGest y una cuenta de aplicación con permisos de migración y CRUD limitados a ese esquema. Define las variables en la terminal que arrancará la API. Spring Boot las lee del entorno del proceso. `.env.example` es una referencia.

| Variable | Valor esperado |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Host, puerto y esquema. En local se usan por defecto `127.0.0.1`, `3306` y `unigest`. |
| `DB_USER`, `DB_PASSWORD` | Credenciales de la cuenta de aplicación de MySQL. |
| `JWT_SECRET` | Clave aleatoria de al menos 32 bytes, codificada en Base64. Conserva la misma clave para las instancias que comparten un entorno. |
| `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | Variables para crear la primera cuenta SuperAdmin. La contraseña debe tener al menos 12 caracteres y ocupar como máximo 72 bytes en UTF-8. Puedes retirar ambas variables del proceso después de crear la cuenta. El arranque conserva las cuentas existentes. |

Para generar una clave de desarrollo en PowerShell sin mostrarla en pantalla:

```powershell
$jwtKey = New-Object byte[] 32
$random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$random.GetBytes($jwtKey)
$random.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($jwtKey)
```

Con las variables configuradas, ejecuta desde `service/`:

```powershell
mvn package
java -jar target/unigest-service.jar --server.address=127.0.0.1
```

Para comprobar la API, visita `http://127.0.0.1:8080/api/status` o arranca la interfaz web siguiendo las instrucciones de `client/`.

## Endpoints disponibles

| Método y ruta | Acceso y resultado |
| --- | --- |
| `GET /api/status` | Público. Devuelve el estado del proceso de la API. |
| `POST /api/auth/login` | Público. Recibe `email` y `password`. Devuelve `accessToken`, `expiresIn` en segundos, `email` y `roles`. El token dura 15 minutos. |
| `GET /api/categories` y `GET /api/categories/{id}` | SuperAdmin. Consultan el catálogo completo o una categoría. |
| `POST /api/categories` y `PUT /api/categories/{id}` | SuperAdmin. Reciben `name` y una `description` opcional. El nombre debe ser único. |
| `DELETE /api/categories/{id}` | SuperAdmin. Elimina una categoría. |

Para el catálogo, envía el token en el encabezado `Authorization: Bearer <token>`.
