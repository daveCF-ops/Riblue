# Modelo entidad-relación

El SQL ejecutable en `Database/schema.sql` es la referencia definitiva. El siguiente Mermaid es editable.

```mermaid
erDiagram
 ROLES ||--o{ EMPLEADOS : asigna
 ROLES ||--o{ ROL_PERMISOS : contiene
 PERMISOS ||--o{ ROL_PERMISOS : habilita
 CIUDADES ||--o{ EMPLEADOS : ubica
 CIUDADES ||--o{ CLIENTES : ubica
 CIUDADES ||--o{ PROVEEDORES : ubica
 EMPLEADOS ||--o| USUARIOS : credenciales
 EMPLEADOS ||--o{ SESIONES : inicia
 CATEGORIAS ||--o{ PRODUCTOS : clasifica
 TIPOS ||--o{ PRODUCTOS : clasifica
 PROVEEDORES ||--o{ PRODUCTOS : suministra
 CLIENTES ||--o{ VENTAS : compra
 EMPLEADOS ||--o{ VENTAS : registra
 VENTAS ||--|{ DETALLE_VENTAS : contiene
 PRODUCTOS ||--o{ DETALLE_VENTAS : aparece
 PROVEEDORES ||--o{ PEDIDOS : recibe
 EMPLEADOS ||--o{ PEDIDOS : registra
 PEDIDOS ||--|{ DETALLE_PEDIDOS : contiene
 PRODUCTOS ||--o{ DETALLE_PEDIDOS : aparece
 PRODUCTOS ||--o{ MOVIMIENTOS : afecta
 EMPLEADOS ||--o{ MOVIMIENTOS : registra
```

Las existencias de almacén/barra se conservan en productos para simplificar el alcance de dos ubicaciones. Detalles conservan nombre y precio histórico. Los movimientos registran empleado, fecha, tipo, cantidad y referencia; transferencia significa salida de almacén y entrada a barra. `control_operaciones` es una tabla técnica de bloqueo. Las sesiones contienen el hash del token, no la contraseña. Teléfonos VARCHAR, cantidades INT, importes DECIMAL y fechas DATETIME UTC. El seed se realiza con `Backend/src/seed.js`, no con un SQL de contraseñas en texto plano.
