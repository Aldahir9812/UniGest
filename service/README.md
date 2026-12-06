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
| `GET /api/resources` y `GET /api/resources/{id}` | Todos los roles autenticados. Consultan los recursos, su categoría y su disponibilidad. |
| `POST /api/resources` y `PUT /api/resources/{id}` | SuperAdmin. Registran y editan el código único `code`, el nombre `name`, la descripción opcional `description` y la categoría `categoryId`. |
| `PATCH /api/resources/{id}/status` | SuperAdmin y responsable de recursos. Actualiza `status` a `AVAILABLE` o `MAINTENANCE`. |
| `DELETE /api/resources/{id}` | SuperAdmin. Elimina un recurso. |
| `GET /api/users` y `POST /api/users` | SuperAdmin. Lista y crea cuentas de usuarios universitarios y responsables de recursos. El alta recibe `email`, `password` y `role`. |
| `PUT /api/users/{id}` | SuperAdmin. Cambia `role`, `enabled` y, opcionalmente, `password`. El correo identifica el historial y se conserva. |
| `GET /api/loans` | SuperAdmin y responsable consultan todo el historial. El usuario universitario solo consulta sus propios préstamos. |
| `GET /api/loans/borrowers` | SuperAdmin y responsable consultan los usuarios universitarios activos para registrar un préstamo. |
| `POST /api/loans` | SuperAdmin y responsable. Recibe `resourceId`, `borrowerId` y `dueOn` en formato `YYYY-MM-DD`. |
| `POST /api/loans/{id}/return` | SuperAdmin y responsable. Registra la devolución y libera el recurso. |
| `GET /api/reports/summary` | SuperAdmin. Consulta indicadores de inventario, préstamos vencidos y devoluciones. |

Para las rutas protegidas, envía el token en el encabezado `Authorization: Bearer <token>`. Cada recurso representa una unidad física y se registra como disponible. Antes de eliminar una categoría, reasigna sus recursos a otra categoría.

El inventario muestra `ON_LOAN` mientras exista un préstamo activo. La API conserva los recursos con historial y rechaza los préstamos simultáneos sobre la misma unidad. Un préstamo vence a partir del día posterior a su fecha límite en la zona horaria de Ciudad de México.

Las cuentas con historial se conservan mediante desactivación. La modificación de una cuenta invalida sus tokens anteriores. La cuenta SuperAdmin inicial se crea mediante variables de entorno y está protegida contra cambios desde la interfaz.
