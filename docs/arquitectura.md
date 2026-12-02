# Arquitectura prevista

## Interfaz web

La aplicación React se ejecutará en el navegador y utilizará Bootstrap para la interfaz. Enviará a la API las consultas y operaciones iniciadas por los usuarios.

## API

El servicio Java con Spring Boot aplicará las reglas de negocio y accederá a los datos. Se prevé utilizar Spring Security y JWT para autenticar las solicitudes y controlar el acceso según el rol.

## Persistencia

MySQL almacenará los registros de UniGest. La API se conectará a la instancia que se defina en la infraestructura compartida de los tres proyectos.

## Infraestructura

Docker y Docker Compose definirán la construcción y ejecución de los servicios de UniGest. Jenkins ejecutará el flujo de integración continua conforme se incorporen las aplicaciones. Para el futuro despliegue se prevé usar AWS EC2, Nginx como proxy inverso, DuckDNS para el nombre de dominio y Certbot para los certificados HTTPS. La configuración se determinará durante esa etapa.
