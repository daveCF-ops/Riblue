# Diagrama de clases actualizado (conceptual)

```mermaid
classDiagram
 class Venta { 
 +id: String
 +fecha: DateTime
 +estado: String
 +estadoPago: String
 +subtotal: Decimal
 +descuento: Decimal
 +total: Decimal
 }
 class DetalleVenta {
 +cantidad: int
 +precioUnitario: Decimal
 +personalizacion: String
 +subtotal: Decimal
 }
 class Producto {
 +nombre: String
 +precioRegular: Decimal
 +precioOferta: Decimal
 +stockAlmacen: int
 +stockBarra: int
 +stockMinimo: int
 +estado: boolean
 }
 class Cliente
 class Empleado
 class Ciudad
 class Rol
 class Permiso
 class Categoria
 class TipoProducto
 class Proveedor
 class Pedido
 class DetallePedido
 class MovimientoInventario
 class Usuario
 class Sesion
 Rol "1" -- "0..*" Empleado
 Rol "*" -- "*" Permiso
 Ciudad "1" -- "0..*" Cliente
 Ciudad "1" -- "0..*" Empleado
 Ciudad "1" -- "0..*" Proveedor
 Empleado "1" -- "0..1" Usuario
 Empleado "1" -- "0..*" Sesion
 Cliente "1" -- "0..*" Venta
 Empleado "1" -- "0..*" Venta
 Venta "1" *-- "1..*" DetalleVenta
 Producto "1" -- "0..*" DetalleVenta
 Categoria "1" -- "0..*" Producto
 TipoProducto "1" -- "0..*" Producto
 Proveedor "1" -- "0..*" Producto
 Proveedor "1" -- "0..*" Pedido
 Empleado "1" -- "0..*" Pedido
 Pedido "1" *-- "1..*" DetallePedido
 Producto "1" -- "0..*" DetallePedido
 Producto "1" -- "0..*" MovimientoInventario
 Empleado "1" -- "0..*" MovimientoInventario
```

Este UML es conceptual; la implementación JavaScript usa funciones y objetos en lugar de clases OO. Los atributos completos se encuentran en el SQL y en los validadores. Se añaden Pedido, DetallePedido, MovimientoInventario, Usuario y Sesión al modelo original. Los permisos son módulos asignados a roles, con modo solo lectura.
