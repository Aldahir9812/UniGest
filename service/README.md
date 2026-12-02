# API y lógica de negocio

UniGest utiliza Java y Spring Boot. La API alojará las reglas de inventario, préstamos, devoluciones y gestión de usuarios. En esta etapa implementa `GET /api/status`, que devuelve `{"status":"UP"}` cuando el servidor responde.

## Ejecutar en local

Con Java 21 y Maven, ejecuta desde `service/`:

```powershell
mvn package
java -jar target/unigest-service.jar --server.address=127.0.0.1
```

Para comprobar la API, visita `http://127.0.0.1:8080/api/status` o arranca la interfaz web siguiendo las instrucciones de `client/`.
