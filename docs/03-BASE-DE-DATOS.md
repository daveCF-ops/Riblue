# Base de datos

```mermaid
erDiagram
  ROLES ||--o{ EMPLEADOS : asigna
  EMPLEADOS ||--o| USUARIOS : posee
  EMPLEADOS ||--o{ SESIONES : inicia
  EMPLEADOS ||--o| SEGURIDAD_USUARIOS : configura
  EMPLEADOS ||--o{ CODIGOS_RECUPERACION : conserva
  EMPLEADOS ||--o| RESTABLECIMIENTOS : solicita
  CIUDAD o|--o{ CLIENTES : ubica
  CIUDAD o|--o{ PROVEEDORES : ubica
  CATEGORIAS ||--o{ PRODUCTOS : clasifica
  TIPO_PRODUCTO ||--o{ PRODUCTOS : tipifica
  PROVEEDORES o|--o{ PRODUCTOS : puede_surtir
  EMPLEADOS ||--o{ VENTAS : registra
  CLIENTES o|--o{ VENTAS : compra
  VENTAS ||--o{ DETALLE_VENTA : incluye
  VENTAS ||--o| REFERENCIAS_VENTA : deduplica
  PRODUCTOS o|--o{ DETALLE_VENTA : corresponde
  PROVEEDORES ||--o{ PEDIDOS : surte
  PEDIDOS ||--o{ DETALLE_PEDIDO : incluye
  PRODUCTOS o|--o{ DETALLE_PEDIDO : recibe
  INSUMOS o|--o{ DETALLE_PEDIDO : recibe
```

`schema.sql` define InnoDB, UTF8MB4, claves y semillas mínimas. Los importes usan DECIMAL y el servidor suma centavos enteros. Los productos almacenan piezas enteras. Los insumos admiten tres decimales. La vista `cuentas` une datos de empleado, credencial y rol. `escritura` conserva la fila de coordinación. `elaboraciones` conserva la referencia de reintento.

Una partida nueva se vincula con exactamente un artículo y requiere cantidad positiva. Los dos vínculos vacíos están reservados a partidas históricas sin evidencia suficiente. Las claves foráneas verifican los identificadores vinculados. La aplicación registra una cantidad recibida por partida cuando se cierra la recepción.

Aplica cambios estructurales con `npm run db:setup` antes de arrancar. `npm run db:audit` revisa filas, nulos, blancos, repetidos, huérfanos y reglas sin imprimir valores de registros. Consulta el [diccionario](04-DICCIONARIO-DE-DATOS.md) y la [auditoría](09-AUDITORIA.md).
