# Interfaz web

La interfaz de UniGest utiliza React, Bootstrap y JavaScript. La pantalla inicial comprueba la disponibilidad de la API y permite volver a intentar la conexión si el servicio no responde.

## Ejecutar en local

Con Node.js 22.12+ de la línea 22 o Node.js 24+, ejecuta desde `client/`:

```powershell
npm ci
npm run dev
```

Abre la URL que indique Vite. La interfaz envía las solicitudes de `/api` al backend local en `http://127.0.0.1:8080`. Si el backend usa otro puerto, establece `UNIGEST_API_TARGET` antes de arrancar Vite.

Ejecuta `npm run build` para generar los archivos de producción en `dist/`.
