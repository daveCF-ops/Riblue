# Diccionario de datos

El catálogo y los agregados se obtienen de `information_schema` y `npm run db:audit` sobre MySQL 8.4. Un repetido es un valor no nulo que aparece más de una vez. Esto puede ser válido en estados, precios y relaciones. La columna Antes se obtuvo de MariaDB. El guion indica que el campo o tabla se añadió durante esta revisión.

## `categorias`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_categoria` | `int` | No | — | Obligatorio. Clave primaria. Id categoria del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `descripcion` | `text` | S? | — | Opcional. Texto complementario del catálogo. | 0 | 0 (0.0%) | 0 | 0 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 4 |

## `ciudad`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_ciudad` | `int` | No | — | Opcional. Clave primaria. Vínculo con ciudad. Las vistas actuales pueden usar ciudad de texto. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `estado` | `varchar(80)` | S? | — | Opcional. Estado del registro. Se conserva para uso histórico o captura futura. | 0 | 0 (0.0%) | 0 | 0 |
| `zona_cobertura` | `varchar(100)` | S? | — | Opcional. Zona cobertura del registro. | 0 | 0 (0.0%) | 0 | 0 |

## `clientes`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_cliente` | `int` | No | — | Obligatorio. Clave primaria. Id cliente del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_ciudad` | `int` | S? | — | Opcional. Vínculo con ciudad. Las vistas actuales pueden usar ciudad de texto. Relación con `ciudad.id_ciudad`. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `telefono` | `varchar(12)` | S? | — | Condicional. Contacto. Clientes y proveedores requieren 10 dígitos. | 0 | 0 (0.0%) | 0 | 0 |
| `email` | `varchar(254)` | S? | — | Condicional. Correo de cuenta, cliente o proveedor según su tabla. | 0 | 0 (0.0%) | 0 | 0 |
| `direccion` | `varchar(150)` | S? | — | Opcional. Domicilio informado por el cliente. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `colonia` | `varchar(80)` | S? | — | Opcional. Colonia del domicilio. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `fecha_registro` | `datetime` | S? | — | Opcional. Fecha registro del registro. | 0 | 0 (0.0%) | 0 | 2 |
| `apellido` | `varchar(500)` | S? | — | Opcional. Apellido del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `empresa` | `varchar(500)` | S? | — | Opcional. Empresa del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 2 |

## `codigos_recuperacion`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `empleado` | `int` | No | — | Obligatorio. Clave primaria. Empleado del registro. Relación con `empleados.id_empleado`. | — | 0 (0.0%) | 0 | 0 |
| `codigo` | `char(64)` | No | — | Condicional. Clave primaria. Código funcional del tipo o hash de respaldo, según la tabla. | — | 0 (0.0%) | 0 | 0 |

## `detalle_pedido`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_detalle` | `int` | No | — | Obligatorio. Clave primaria. Id detalle del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_pedido` | `int` | No | — | Obligatorio. Id pedido del registro. Relación con `pedidos.id_pedido`. | 0 | 0 (0.0%) | 0 | 1 |
| `nombre` | `varchar(500)` | No | — | Obligatorio. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `unidad` | `varchar(500)` | No | — | Obligatorio. Unidad del registro. | 0 | 0 (0.0%) | 0 | 1 |
| `costo` | `decimal(17,2)` | No | — | Obligatorio. Costo del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `id_insumo` | `int` | S? | — | Condicional. Destino de almacén de una partida. Relación con `insumos.id_insumo`. | 3 | 3 (100.0%) | 0 | 0 |
| `id_producto` | `int` | S? | — | Condicional. Producto asociado de una partida. Puede conservarse solo el texto histórico. Relación con `productos.id_producto`. | 3 | 3 (100.0%) | 0 | 0 |
| `cantidad` | `decimal(15,3)` | S? | — | Obligatorio en operaciones nuevas. Unidades de la partida. El historial de pedidos admite cantidades desconocidas. | 3 | 3 (100.0%) | 0 | 0 |
| `cantidad_recibida` | `decimal(15,3)` | S? | — | Condicional. Cantidad registrada al recibir. Vacía mientras está en tránsito. | 3 | 3 (100.0%) | 0 | 0 |

## `detalle_venta`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_detalle` | `int` | No | — | Obligatorio. Clave primaria. Id detalle del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_venta` | `int` | S? | — | Opcional. Id venta del registro. Relación con `ventas.id_venta`. | 0 | 0 (0.0%) | 0 | 1 |
| `id_producto` | `int` | S? | — | Condicional. Producto asociado de una partida. Puede conservarse solo el texto histórico. Relación con `productos.id_producto`. | 0 | 0 (0.0%) | 0 | 0 |
| `cantidad` | `int` | S? | — | Obligatorio en operaciones nuevas. Unidades de la partida. El historial de pedidos admite cantidades desconocidas. | 0 | 0 (0.0%) | 0 | 2 |
| `precio_unitario` | `decimal(17,2)` | S? | — | Opcional. Precio unitario del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `subtotal` | `decimal(17,2)` | S? | — | Calculado. Subtotal monetario de la partida o registro histórico, según tabla. | 0 | 0 (0.0%) | 0 | 0 |
| `personalizacion` | `varchar(255)` | S? | — | Opcional. Instrucción particular de una partida histórica. Se conserva para uso histórico o captura futura. | 4 | 4 (100.0%) | 0 | 0 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `categoria` | `varchar(500)` | S? | — | Opcional. Categoria del registro. | 0 | 0 (0.0%) | 0 | 1 |
| `tipo` | `varchar(500)` | S? | — | Opcional. Tipo del registro. | 0 | 0 (0.0%) | 0 | 1 |
| `stock_gestionado` | `tinyint` | No | 1 | Obligatorio. Stock gestionado del registro. | 0 | 0 (0.0%) | 0 | 2 |

## `elaboraciones`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `referencia` | `char(36)` | No | — | Obligatorio. Clave primaria. Identificador para repetir la petición sin aplicar cambios dos veces. | 0 | 0 (0.0%) | 0 | 0 |

## `empleados`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_empleado` | `int` | No | — | Obligatorio. Clave primaria. Id empleado del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_rol` | `int` | S? | — | Opcional. Id rol del registro. Relación con `roles.id_rol`. | 0 | 0 (0.0%) | 0 | 1 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `telefono` | `varchar(12)` | S? | — | Condicional. Contacto. Clientes y proveedores requieren 10 dígitos. | 3 | 3 (100.0%) | 0 | 0 |
| `estado` | `tinyint(1)` | S? | — | Opcional. Estado del registro. Se conserva para uso histórico o captura futura. | 0 | 0 (0.0%) | 0 | 2 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 2 |

## `escritura`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id` | `int` | No | — | Obligatorio. Clave primaria. Id del registro. | 0 | 0 (0.0%) | 0 | 0 |

## `insumos`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_insumo` | `int` | No | — | Condicional. Clave primaria. Destino de almacén de una partida. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `nombre` | `varchar(191)` | No | — | Obligatorio. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `unidad` | `varchar(50)` | No | — | Obligatorio. Unidad del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `existencia` | `decimal(15,3)` | No | 0.000 | Calculado. Saldo del insumo en su unidad de almacén. | 0 | 0 (0.0%) | 0 | 0 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 0 |

## `pedidos`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_pedido` | `int` | No | — | Obligatorio. Clave primaria. Id pedido del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_proveedor` | `int` | No | — | Condicional. Proveedor del pedido o asociación opcional del producto. Relación con `proveedores.id_proveedor`. | 0 | 0 (0.0%) | 0 | 0 |
| `fecha_entrega` | `datetime` | No | — | Obligatorio. Fecha programada de entrega en UTC. | 0 | 0 (0.0%) | 0 | 0 |
| `fecha_pedido` | `datetime` | No | — | Obligatorio. Fecha de alta del pedido en UTC. | 0 | 0 (0.0%) | 0 | 1 |
| `proveedor` | `varchar(500)` | S? | — | Opcional. Proveedor del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `costo_total` | `decimal(17,2)` | No | — | Calculado. Suma de costos del pedido. | 0 | 0 (0.0%) | 0 | 0 |
| `estado` | `varchar(30)` | No | — | Obligatorio. Estado del registro. | 0 | 0 (0.0%) | 0 | 1 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 1 |

## `productos`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_producto` | `int` | No | — | Condicional. Clave primaria. Producto asociado de una partida. Puede conservarse solo el texto histórico. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_proveedor` | `int` | S? | — | Condicional. Proveedor del pedido o asociación opcional del producto. Relación con `proveedores.id_proveedor`. | 1 | 1 (25.0%) | 0 | 1 |
| `id_categoria` | `int` | S? | — | Opcional. Id categoria del registro. Relación con `categorias.id_categoria`. | 0 | 0 (0.0%) | 0 | 1 |
| `id_tipo` | `int` | S? | — | Opcional. Id tipo del registro. Relación con `tipo_producto.id_Tipo`. | 0 | 0 (0.0%) | 0 | 1 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `descripcion` | `text` | S? | — | Opcional. Texto complementario del catálogo. | 4 | 4 (100.0%) | 0 | 0 |
| `presentacion` | `varchar(50)` | S? | — | Opcional. Presentacion del registro. Se conserva para uso histórico o captura futura. | 4 | 4 (100.0%) | 0 | 0 |
| `medida` | `varchar(30)` | S? | — | Opcional. Medida del registro. Se conserva para uso histórico o captura futura. | 4 | 4 (100.0%) | 0 | 0 |
| `precio_regular` | `decimal(17,2)` | S? | — | Opcional. Precio regular del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `precio_oferta` | `decimal(17,2)` | S? | — | Opcional. Importe promocional histórico. La venta utiliza precio regular. Se conserva para uso histórico o captura futura. | 4 | 4 (100.0%) | 0 | 0 |
| `stock_actual` | `int` | S? | — | Obligatorio en operaciones nuevas. Disponibilidad entera en piezas. | 0 | 0 (0.0%) | 0 | 0 |
| `aplica_personalizacion` | `tinyint(1)` | S? | — | Opcional. Indica una presentación personalizable si se captura. Se conserva para uso histórico o captura futura. | 4 | 4 (100.0%) | 0 | 0 |
| `estado` | `tinyint(1)` | S? | — | Opcional. Estado del registro. Se conserva para uso histórico o captura futura. | 0 | 0 (0.0%) | 0 | 3 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 3 |

## `proveedores`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_proveedor` | `int` | No | — | Condicional. Clave primaria. Proveedor del pedido o asociación opcional del producto. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_ciudad` | `int` | S? | — | Opcional. Vínculo con ciudad. Las vistas actuales pueden usar ciudad de texto. Relación con `ciudad.id_ciudad`. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `nombre_comercial` | `varchar(500)` | S? | — | Opcional. Nombre comercial del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `contacto_vendedor` | `varchar(500)` | S? | — | Opcional. Contacto vendedor del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `telefono` | `varchar(12)` | S? | — | Condicional. Contacto. Clientes y proveedores requieren 10 dígitos. | 0 | 0 (0.0%) | 0 | 0 |
| `web_redes` | `varchar(150)` | S? | — | Opcional. Web redes del registro. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `email` | `varchar(254)` | S? | — | Condicional. Correo de cuenta, cliente o proveedor según su tabla. | 0 | 0 (0.0%) | 0 | 0 |
| `direccion_colonia` | `varchar(150)` | S? | — | Opcional. Direccion colonia del registro. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `condiciones_pago` | `varchar(50)` | S? | — | Opcional. Condiciones pago del registro. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `estado` | `tinyint(1)` | S? | — | Opcional. Estado del registro. Se conserva para uso histórico o captura futura. | 1 | 1 (33.3%) | 0 | 1 |
| `ciudad` | `varchar(500)` | S? | — | Opcional. Ciudad del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 2 |

## `referencias_venta`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_empleado` | `int` | No | — | Obligatorio. Clave primaria. Id empleado del registro. Relación con `empleados.id_empleado`. | — | 0 (0.0%) | 0 | 0 |
| `referencia` | `char(36)` | No | — | Obligatorio. Clave primaria. Identificador para repetir la petición sin aplicar cambios dos veces. | — | 0 (0.0%) | 0 | 0 |
| `id_venta` | `int` | No | — | Obligatorio. Id venta del registro. Relación con `ventas.id_venta`. | — | 0 (0.0%) | 0 | 0 |

## `restablecimientos`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `empleado` | `int` | No | — | Obligatorio. Clave primaria. Empleado del registro. Relación con `empleados.id_empleado`. | — | 0 (0.0%) | 0 | 0 |
| `token` | `char(64)` | No | — | Obligatorio. Hash del token para sesión o restablecimiento. | — | 0 (0.0%) | 0 | 0 |
| `vence` | `bigint` | No | — | Obligatorio. Vencimiento en milisegundos Unix. | — | 0 (0.0%) | 0 | 0 |

## `roles`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_rol` | `int` | No | — | Obligatorio. Clave primaria. Id rol del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `descripcion` | `text` | S? | — | Opcional. Texto complementario del catálogo. | 2 | 2 (100.0%) | 0 | 0 |

## `seguridad_usuarios`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `empleado` | `int` | No | — | Obligatorio. Clave primaria. Empleado del registro. Relación con `empleados.id_empleado`. | — | 0 (0.0%) | 0 | 0 |
| `secreto` | `varchar(200)` | S? | — | Condicional. Secreto TOTP cifrado de una cuenta activa en dos pasos. | — | 0 (0.0%) | 0 | 0 |
| `pendiente` | `varchar(200)` | S? | — | Condicional. Secreto cifrado en proceso de activación. | — | 0 (0.0%) | 0 | 0 |
| `vence_pendiente` | `bigint` | S? | — | Condicional. Vencimiento de la preparación TOTP. | — | 0 (0.0%) | 0 | 0 |
| `ultimo_paso` | `bigint` | S? | — | Condicional. ?ltimo intervalo TOTP aceptado. | — | 0 (0.0%) | 0 | 0 |

## `sesiones`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `token` | `char(64)` | No | — | Obligatorio. Clave primaria. Hash del token para sesión o restablecimiento. | 0 | 0 (0.0%) | 0 | 0 |
| `empleado` | `int` | No | — | Obligatorio. Empleado del registro. Relación con `empleados.id_empleado`. | 0 | 0 (0.0%) | 0 | 0 |
| `vence` | `bigint` | No | — | Obligatorio. Vencimiento en milisegundos Unix. | 0 | 0 (0.0%) | 0 | 0 |

## `tipo_producto`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_Tipo` | `int` | No | — | Obligatorio. Clave primaria. Id tipo del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `nombre` | `varchar(500)` | S? | — | Opcional. Nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `descripcion` | `text` | S? | — | Opcional. Texto complementario del catálogo. | 2 | 2 (28.6%) | 2 | 1 |
| `codigo` | `varchar(20)` | S? | — | Condicional. Código funcional del tipo o hash de respaldo, según la tabla. | 4 | 4 (57.1%) | 0 | 0 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 5 |
| `orden` | `int unsigned` | S? | — | Opcional. Posición manual de un tipo. Vacía indica orden por identificador. | 0 | 0 (0.0%) | 0 | 0 |

## `usuarios`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_usuario` | `int` | No | — | Obligatorio. Clave primaria. Id usuario del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_empleado` | `int` | No | — | Obligatorio. Id empleado del registro. Relación con `empleados.id_empleado`. | 0 | 0 (0.0%) | 0 | 0 |
| `email` | `varchar(254)` | No | — | Condicional. Correo de cuenta, cliente o proveedor según su tabla. | 0 | 0 (0.0%) | 0 | 0 |
| `clave` | `varchar(161)` | No | — | Obligatorio. Hash Scrypt con sal. | 0 | 0 (0.0%) | 0 | 0 |

## `ventas`

| Campo | Tipo | NULL SQL | Por defecto | Clave y regla | NULL antes | NULL después | Vacíos | Repetidos |
|---|---|---|---|---|---:|---:|---:|---:|
| `id_venta` | `int` | No | — | Obligatorio. Clave primaria. Id venta del registro. Identidad autoincremental. | 0 | 0 (0.0%) | 0 | 0 |
| `id_cliente` | `int` | S? | — | Opcional. Id cliente del registro. Relación con `clientes.id_cliente`. | 0 | 0 (0.0%) | 0 | 0 |
| `id_empleado` | `int` | S? | — | Opcional. Id empleado del registro. Relación con `empleados.id_empleado`. | 0 | 0 (0.0%) | 0 | 2 |
| `fecha` | `datetime` | S? | — | Opcional. Fecha del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `subtotal` | `decimal(17,2)` | S? | — | Calculado. Subtotal monetario de la partida o registro histórico, según tabla. | 0 | 0 (0.0%) | 0 | 0 |
| `descuento` | `decimal(17,2)` | S? | — | Opcional. Descuento del registro. | 0 | 0 (0.0%) | 0 | 2 |
| `total` | `decimal(17,2)` | S? | — | Calculado. Importe total de las partidas. | 0 | 0 (0.0%) | 0 | 0 |
| `tipo_pago` | `varchar(30)` | S? | — | Opcional. Tipo pago del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `estado_pago` | `varchar(30)` | S? | — | Opcional. Estado de pago histórico separado del método. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `tipo_entrega` | `varchar(30)` | S? | — | Opcional. Modalidad de entrega informada en la venta. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `direccion_entrega` | `varchar(200)` | S? | — | Condicional. Domicilio para una venta con entrega a domicilio. Se conserva para uso histórico o captura futura. | 3 | 3 (100.0%) | 0 | 0 |
| `estado_venta` | `varchar(30)` | S? | — | Opcional. Estado venta del registro. | 0 | 0 (0.0%) | 0 | 1 |
| `cliente_nombre` | `varchar(1000)` | S? | — | Opcional. Cliente nombre del registro. | 0 | 0 (0.0%) | 0 | 0 |
| `activo` | `tinyint` | No | 1 | Obligatorio. Bandera de baja lógica o visibilidad. | 0 | 0 (0.0%) | 0 | 1 |

## Reglas auditadas

- Stock producto negativo. 0 casos.
- Stock insumo negativo. 0 casos.
- Descuadres venta. 0 casos.
- Descuadres pedido. 0 casos.
- Partidas en tránsito sin cantidad. 3 casos.

Se revisaron 21 claves foráneas. Huérfanos encontrados: 0.
