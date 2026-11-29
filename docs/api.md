# API REST

Base local: `http://127.0.0.1:3000/api`. En navegador usa el proxy `/api`. Las mutaciones deben incluir `Origin: http://localhost:5173`; las peticiones con sesión envían la cookie. JSON. Las respuestas de mutación de catálogos/operaciones contienen el snapshot autorizado actualizado (`db`, `employee`, `role`). Los errores incluyen `{ "error": "mensaje" }`; 401 sesión, 403 permisos/origen, 400 validación, 409 conflicto SQL, 500 infraestructura.

| Método | Ruta | Cuerpo / propósito |
|---|---|---|
| GET | /health | conexión SQL |
| POST | /auth/login | email, password |
| POST | /auth/logout | cerrar sesión |
| GET | /auth/me | usuario y rol |
| POST | /auth/password | actual, nueva |
| GET | /state | snapshot para interfaz |
| GET | /{catalogo} | lista |
| POST | /{catalogo} | campos de catálogo |
| PUT | /{catalogo}/:id | edición de campos |
| DELETE | /{catalogo}/:id | eliminar sin referencias |
| GET | /ventas, /pedidos | listado con detalles |
| POST | /ventas, /pedidos | form, items |
| PATCH | /ventas/:id/estado | estado: Cancelada |
| PATCH | /ventas/:id/pago | marcar pagado |
| PATCH | /pedidos/:id/estado | estado permitido |
| GET | /inventario | productos, movimientos |
| POST | /inventario/surtir | idProducto, cantidad |
| POST | /inventario/ajustar | idProducto, cantidad (con signo), ubicacion, motivo |
| GET | /reportes | datos de informes autorizados |
| GET | /dashboard | snapshot autorizado |
| GET | /permisos | permisos de roles |

Catálogos: roles, empleados, ciudades, clientes, proveedores, categorias, tipos, productos. Se conserva `/tipos` por compatibilidad con frontend. Los campos de cada catálogo aparecen en `Frontend/src/components/catalogConfig.js` y se validan en `Backend/src/catalog.js`.

Ejemplo POST /ventas:

```json
{"form":{"idCliente":"cl1","tipoPago":"Efectivo","estadoPago":"Pagado","tipoEntrega":"En barra","direccionEntrega":"","descuento":10},"items":[{"idProducto":"p2","cantidad":2,"personalizacion":"Sin hielo"}]}
```

El servidor calcula precios, totales, empleado y movimientos. Para pedido: `form` contiene idProveedor y fechaEntrega ISO futura; cada item idProducto, cantidad (unidades) y precioUnitario. El frontend convierte cajas a unidades. La API no guarda el empaque original. Los filtros de reportes se aplican en frontend al snapshot autorizado. No hay eliminación definitiva de ventas ni pedidos.
