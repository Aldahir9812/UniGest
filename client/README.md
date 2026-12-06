# Interfaz web

La interfaz de UniGest utiliza React, Bootstrap y JavaScript. SuperAdmin administra recursos, categorías y cuentas y consulta reportes básicos. SuperAdmin y el responsable de recursos registran préstamos y devoluciones y consultan el historial. El usuario universitario consulta el inventario y sus propios préstamos. La sesión se guarda en memoria y termina al recargar la página o cuando vence el token.

## Ejecutar en local

Con Node.js 22.12+ de la línea 22 o Node.js 24+, ejecuta desde `client/`:

```powershell
npm ci
npm run dev
```

Abre la URL que indique Vite e inicia sesión con la cuenta SuperAdmin creada al arrancar la [API](../service/README.md). La interfaz envía las solicitudes de `/api` al backend local en `http://127.0.0.1:8080`. Si el backend usa otro puerto, establece `UNIGEST_API_TARGET` antes de arrancar Vite.

Ejecuta `npm run build` para generar los archivos de producción en `dist/`.

## Recorrido de demostración

1. Entra como SuperAdmin y crea una categoría, un recurso y una cuenta de usuario universitario.
2. En **Préstamos e historial**, registra un préstamo. Comprueba que Inventario muestra el recurso como prestado.
3. Entra con la cuenta universitaria y abre **Mis préstamos** para consultar su movimiento.
4. Registra la devolución desde una cuenta administradora o responsable. Consulta el historial y, como SuperAdmin, el reporte actualizado.
