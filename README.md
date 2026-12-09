# UniGest — Gestión Inteligente de Recursos Universitarios

UniGest es un proyecto de aplicación web para gestionar el inventario y la circulación de recursos universitarios, como equipos, materiales y herramientas de uso compartido.

## Problema

Cuando el inventario y los préstamos se registran en hojas de cálculo o documentos separados, resulta difícil confirmar qué recursos están disponibles, quién los tiene y cuándo deben devolverse.

## Objetivo general

Centralizar el registro, la consulta y el seguimiento de los recursos universitarios para facilitar el control de su disponibilidad, sus préstamos y sus devoluciones.

## Tecnologías previstas

| Área | Tecnologías |
| --- | --- |
| Interfaz web | React, Bootstrap y JavaScript |
| API y seguridad | Java, Spring Boot, Spring Security y JWT |
| Datos | MySQL |
| Infraestructura | Docker, Docker Compose, Jenkins, AWS EC2, Nginx, DuckDNS y Certbot |

La PWA se considerará en una etapa posterior, si el tiempo del proyecto lo permite.

## Módulos principales

- Inventario y categorías de recursos.
- Préstamos y devoluciones.
- Gestión de usuarios y roles.
- Reportes e historial de movimientos.

## Roles previstos

| Rol | Responsabilidad |
| --- | --- |
| SuperAdmin | Administrar los catálogos de recursos y categorías, gestionar usuarios y sus roles, y consultar reportes e historial. |
| Responsable de recursos | Mantener el inventario y registrar préstamos y devoluciones. |
| Usuario universitario | Consultar la disponibilidad de recursos y sus propios préstamos. |

## Estructura del repositorio

```text
UniGest/
├── client/
│   ├── Dockerfile
│   └── README.md
├── service/
│   ├── Dockerfile
│   └── README.md
├── docs/
│   ├── objetivo.md
│   ├── alcance.md
│   └── arquitectura.md
├── infrastructure/
│   └── README.md
├── .gitignore
├── .env.example
├── Jenkinsfile
├── docker-compose.yml
└── README.md
```

El despliegue en EC2 utiliza Docker Compose y Jenkins Multibranch. La [guía de infraestructura](infrastructure/README.md) detalla las redes compartidas, las credenciales, el proxy inverso y el flujo de ramas.
