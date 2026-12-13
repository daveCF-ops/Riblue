# Arquitectura

```mermaid
flowchart LR
  UI[React y Vite] -->|Fetch JSON y cookie| API[Rutas Express]
  API --> MW[Autenticación y manejo de errores]
  MW --> C[Controladores]
  C --> S[Servicios de inventario y seguridad]
  C --> R[Repositorio SQL]
  S --> DB[Pool MySQL2]
  R --> DB
  DB --> M[(MySQL 8.4)]
  S --> Mail[Nodemailer]
```

React maneja la interfaz y el estado local. Express recibe y autoriza las peticiones, y los controladores coordinan CRUD y reglas. MySQL es la fuente de verdad. En desarrollo el proxy de Vite ofrece un solo origen. En Docker Nginx sirve la compilación y dirige la API al backend.

El pool obtiene conexiones bajo demanda. Las operaciones de escritura toman una conexión por transacción y la liberan al terminar. El bloqueo global sigue ordenando escrituras que afectan existencias y estados. Las lecturas usan una instantánea sin tomar ese bloqueo. El volumen de trabajo estudiantil permite esta solución y las pruebas demuestran la integridad bajo concurrencia.
