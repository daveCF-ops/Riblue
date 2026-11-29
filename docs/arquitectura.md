# Arquitectura y reglas de negocio

```mermaid
flowchart TD
 UI[React y Vite] -->|JSON / cookie de sesión| API[Express REST]
 API --> AUTH[Autenticación y permisos]
 AUTH --> DOMAIN[Validaciones y operaciones de dominio]
 DOMAIN --> DATA[mysql2 y transacciones]
 DATA --> SQL[(MySQL 8)]
```

`server.js` expone rutas y verifica sesión/permisos; `catalog.js` valida catálogos; `domain.js` calcula ventas, pedidos y movimientos; `db.js` carga datos relacionales y escribe diferencias dentro de transacciones. Cada operación adquiere el mismo bloqueo `control_operaciones` antes de leer o modificar registros, evitando dobles recepciones y ventas que excedan stock entre solicitudes de esta aplicación. No editar inventario directamente por SQL. Los importes y empleado se determinan en servidor. Los estados de pedidos permitidos son pendiente, en tránsito, recibido y cancelado; la venta registrada se puede cancelar una sola vez. El pago se registra administrativamente, sin pasarela.

La sesión es un token aleatorio de 256 bits en cookie HttpOnly SameSite Strict; solo su SHA-256 se guarda en MySQL, con vencimiento. Las contraseñas usan bcryptjs con costo 12. Las mutaciones requieren Origin configurado, y se usa Helmet, consultas parametrizadas, límite de intentos de login y privilegios limitados de MySQL. Producción requiere HTTPS, configuración y revisión de seguridad adicionales. El frontend muestra los permisos, pero la API es la autoridad. Los roles tienen módulos autorizados y modo lectura/escritura; el vendedor no puede editar productos, y roles/empleados y ajustes de inventario son de administrador. La autorización granular arbitraria por operación no está implementada.

Se emplea un snapshot de datos autorizado para reutilizar las interfaces existentes. Se incluyen referencias mínimas de catálogos para desplegables; el permiso de reportes incluye las fuentes necesarias para informes. El modelo está diseñado para volúmenes de demostración, no miles de operaciones concurrentes. No hay sincronización en tiempo real; botón Actualizar o recarga consulta cambios de otros usuarios.
