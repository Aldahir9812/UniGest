# Interfaz web

La interfaz de UniGest utiliza React, Bootstrap y JavaScript. Permite iniciar sesión y consultar el estado de la API. Los usuarios autenticados pueden consultar el inventario. SuperAdmin administra recursos y categorías. SuperAdmin y el responsable de recursos pueden cambiar la disponibilidad operativa. La sesión se guarda en memoria y termina al recargar la página o cuando vence el token.

## Ejecutar en local

Con Node.js 22.12+ de la línea 22 o Node.js 24+, ejecuta desde `client/`:

```powershell
npm ci
npm run dev
```

Abre la URL que indique Vite e inicia sesión con la cuenta SuperAdmin creada al arrancar la [API](../service/README.md). La interfaz envía las solicitudes de `/api` al backend local en `http://127.0.0.1:8080`. Si el backend usa otro puerto, establece `UNIGEST_API_TARGET` antes de arrancar Vite.

Ejecuta `npm run build` para generar los archivos de producción en `dist/`.
