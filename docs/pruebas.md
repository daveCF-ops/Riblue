# Pruebas y verificación

## Ejecutadas en Node 22.16.0

- Backend: 10 pruebas unitarias aprobadas (roles, catálogo, integridad, ventas, descuentos, stock, pedidos, cancelación y surtido).
- Frontend: 2 pruebas de utilidades aprobadas.
- Sintaxis de JavaScript del backend comprobada con `node --check`; sintaxis JS/JSX de frontend con el analizador de TypeScript disponible en el entorno.

Estas pruebas no ejecutan MySQL ni Express ni un navegador. La instalación de dependencias no pudo completarse por falta de acceso al registro npm. No se verificó la compilación real de Vite, el SQL en un servidor MySQL ni el flujo HTTP. Backend no tiene lockfile generado: ejecutar `npm install` en un entorno con red y conservar el lockfile resultante.

## Prueba integral pendiente en equipo local

| Caso | Resultado esperado |
|---|---|
| npm ci frontend / npm install backend | dependencias instaladas |
| npm run build | compilación correcta |
| schema y seed | tablas y cuentas ficticias creadas |
| /api/health | ok:true |
| Login admin válido / inválido | acceso / 401 |
| Vendedor intenta modificar producto | 403 |
| Consulta intenta crear venta | 403 |
| Crear y editar cliente, proveedor, producto | aparece tras recargar |
| Venta de 2 unidades con stock suficiente | resta 2 de barra |
| Venta excesiva, líneas repetidas | rechazo sin cambios |
| Cancelar venta dos veces | restaura una vez, rechaza segunda |
| Pedido pendiente | almacén intacto |
| Recibir pedido dos veces | aumenta una vez, rechaza segunda |
| Surtir 2 unidades | almacén -2, barra +2 |
| Ajuste negativo excesivo | rechazo |
| Reiniciar backend | registros conservados |
| Dos ventas concurrentes por última unidad | una aceptada, otra rechazada |
| Exportación CSV e impresión | datos coherentes |
| Desactivar empleado / iniciar sesión | acceso denegado |
| Cambiar contraseña | nueva válida, anterior inválida |
| Cerrar sesión | cookie invalidada |
| Pantallas móviles | navegación y tablas utilizables |

Registra resultados reales, capturas y cualquier error. No se deben considerar aprobadas estas pruebas hasta ejecutarlas. Antes de producción requiere revisión adicional.
