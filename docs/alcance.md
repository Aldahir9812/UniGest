# Alcance funcional previsto

| Módulo | Alcance |
| --- | --- |
| Inventario | Registrar y consultar los recursos y su disponibilidad. |
| Préstamos | Registrar el recurso, la persona que lo recibe y la fecha prevista de devolución. |
| Devoluciones | Registrar la devolución y actualizar la disponibilidad del recurso. |
| Usuarios | Gestionar cuentas y asignar los roles del sistema. |
| Categorías | Agrupar los recursos para facilitar su búsqueda y gestión. |
| Reportes | Consultar resúmenes del inventario y de los préstamos. |
| Historial | Consultar movimientos previos por recurso o usuario, según los permisos del rol. |

## Roles y permisos

| Rol | Permisos previstos |
| --- | --- |
| SuperAdmin | Crear, consultar, actualizar y eliminar elementos de los catálogos de recursos y categorías. Gestionar cuentas y asignar roles. Consultar reportes e historial. |
| Responsable de recursos | Consultar el inventario, actualizar la disponibilidad operativa y registrar préstamos y devoluciones. |
| Usuario universitario | Consultar la disponibilidad y acceder únicamente a sus propios préstamos. |

UniGest contará con al menos una cuenta SuperAdmin. La API exigirá inicio de sesión, validará el token y los datos de entrada y comprobará el rol y los permisos de cada operación protegida.

La PWA se evaluará en una etapa posterior según el tiempo disponible.
