# API

Prefijo `/api`. El servidor espera JSON en operaciones con cuerpo y responde JSON. Postman puede conservar el cookie jar después de iniciar sesión.

| Método y ruta | Entrada y resultado |
|---|---|
| GET `/salud` | Disponibilidad HTTP |
| POST `/login` | `email`, `password` y `codigo` si la cuenta requiere segundo factor. Devuelve la cuenta pública o solicita el código |
| GET `/sesion`, POST `/salir` | Consulta o invalida la sesión |
| GET, POST `/seguridad` | Estado y acciones `preparar`, `confirmar`, `desactivar` del segundo factor propio |
| POST `/recuperacion`, `/restablecimiento` | Solicita enlace por correo o cambia contraseña con `token` y `password` |
| GET `/dashboard` | Indicadores y ventas recientes |
| GET `/clientes`, `/categorias`, `/tipos`, `/productos`, `/proveedores`, `/empleados`, `/insumos`, `/pedidos`, `/ventas` | Listas según permisos |
| POST `/{recurso}` | Alta con campos del módulo. Ejemplos en Postman |
| PUT `/{recurso}/{id}` | Edición de catálogos, empleados o pedidos activos en tránsito |
| DELETE `/{recurso}/{id}` | Baja lógica donde se admite |
| PATCH `/{recurso}/{id}` | Restaurar con `activo: true` donde se admite. Tipos admiten `direccion: arriba/abajo` |
| PATCH `/ventas/{id}` | Estado `Entregada` o `Cancelada` |
| PATCH `/pedidos/{id}` | `Cancelado` o `Recibido` con `partidas: [{id,cantidad}]` |
| POST `/elaboraciones` | `referencia` UUID, `resultado` e `insumos` con ID y cantidad |

Una venta acepta `referencia` UUID para reintentos y `items: [{id_producto,cantidad}]`. Un pedido usa `id_proveedor`, `fechaEntrega` ISO y `productos` con `id_insumo` o `id_producto`, `cantidad` y `costo`.

`200` confirma consultas y cambios, `201` altas, `400` valores inválidos, `401` falta de sesión o credenciales inválidas, `403` permiso u origen, `404` recurso, `405` método, `409` conflicto, `413` tamaño, `415` tipo de contenido, `422` falta un dato de autorización y `429` límite de intentos. Los errores tienen forma `{"error":"mensaje"}`. Los `500` omiten detalles internos. Se conserva JSON en el cierre y las bajas para el cliente existente.
