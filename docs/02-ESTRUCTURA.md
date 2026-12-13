# Estructura del proyecto

| Ubicación | Responsabilidad |
|---|---|
| `Backend/server.mjs`, `app.mjs` | Arranque, puerto y cierre, configuración de Express |
| `Backend/routes`, `middlewares` | Rutas HTTP, JSON, origen, sesión y errores |
| `Backend/controllers/recursos.mjs` | Catálogos, Dashboard, empleados, pedidos y ventas |
| `Backend/services` | Inventario, sesiones, Scrypt, TOTP, correo y recuperación |
| `Backend/config/db.mjs`, `repositories` | Pool, transacciones y persistencia común |
| `Backend/database` | Esquema, preparación, auditoría e importador histórico |
| `Backend/tests` | Pruebas con `node:test` |
| `Frontend/src/api`, `hooks` | Cliente Fetch, CRUD y reutilización de estado |
| `Frontend/src/pages`, `routes` | Pantallas con CSS específico y protección de rutas |
| `Frontend/src/formularios`, `components` | Captura de datos y elementos compartidos |
| `Frontend/src/styles`, `assets`, `utils` | Estilos generales, logotipo y formatos |
| `Frontend/src/reports` | Plantilla PDF, definición de informes y gráfica |
| `docker`, `postman`, `docs` | Proxy e infraestructura, colección y material académico |

Antes, la API usaba HTTP nativo en `Backend/api` y el frontend mezclaba formularios y páginas bajo `components`. Se extrajeron rutas, configuración, persistencia y seguridad. Los archivos por pantalla conservaron sus estilos. Se retiraron los puntos de entrada sustituidos y se conservaron ambas configuraciones de paquetes con su lockfile.
