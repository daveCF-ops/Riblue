# Auditoría y entrega

## Estructura y dependencias

| Estado | Cambio |
|---|---|
| CORREGIDO | El servidor HTTP nativo de `Backend/api/router.mjs` se sustituyó por Express en `app.mjs`, `routes/api.mjs` y `middlewares/http.mjs`. |
| IMPLEMENTADO | La conexión, persistencia y reglas de inventario pasaron a `config/db.mjs`, `repositories/records.mjs` y `services/inventario.mjs`. `database/preparar.mjs` fija la preparación fuera del arranque habitual. |
| IMPLEMENTADO | Pantallas y CSS pasaron a `Frontend/src/pages/`. Los formularios y la autorización de bajas están en `formularios/`, los hooks en `hooks/`, Fetch en `api/` y la navegación en `routes/`. |
| IMPLEMENTADO | Se crearon servicios de seguridad y correo, la plantilla de informes, pruebas, Dockerfiles, Compose, colección Postman y 14 documentos académicos. |
| CORREGIDO | Se eliminaron los puntos de entrada sustituidos, la duplicación de preparación en el arranque y los efectos que reiniciaban estados de formularios. El repositorio carga categorías de productos mediante JOIN y la venta valida precio, tipo, categoría y disponibilidad en una consulta por partida. |
| CORREGIDO | Las dependencias generadas y `Backend/.env` se excluyeron del control de versiones. Se actualizaron React Router, ESLint y dependencias transitivas afectadas. |
| IMPLEMENTADO | Se incorporaron Express, Nodemailer, otplib, qrcode, Chart.js y React PDF Renderer. Los lockfiles conservan las versiones probadas. |

## Migración y datos

El origen fue MariaDB 10.4.32 en XAMPP. El destino operativo es MySQL Community Server 8.4.13 en un contenedor independiente accesible localmente por el puerto 3307. Se restauró un respaldo transaccional y se compararon las filas de negocio completas, las claves foráneas y los valores de AUTO_INCREMENT. La conexión local usa TLS con la CA del contenedor. MariaDB permanece disponible como origen de recuperación.

| Entidad | Origen | Destino en el corte |
|---|---:|---:|
| Categorías | 5 | 5 |
| Tipos | 7 | 7 |
| Productos | 4 | 4 |
| Proveedores | 3 | 3 |
| Clientes | 3 | 3 |
| Empleados y cuentas | 3 | 3 |
| Ventas y detalles | 3 / 4 | 3 / 4 |
| Pedidos y detalles | 2 / 3 | 2 / 3 |
| Insumos y elaboraciones | 0 / 0 | 0 / 0 |

Se conservaron identificadores, importes, fechas y hashes de credenciales. Se excluyeron del cotejo de contenido las sesiones activas, que cambian al iniciar o cerrar sesión. El esquema definitivo agregó referencias de venta, segundo factor, restablecimientos y restricciones del detalle de pedido. La [auditoría de columnas](04-DICCIONARIO-DE-DATOS.md) incluye nulabilidad, vacíos, duplicados y relaciones.

- **CORREGIDO**. Dos pedidos históricos tenían el estado `En tr?nsito`. Se normalizó únicamente esa variante para que se puedan editar desde el formulario. Son los folios 1 y 2. Sus tres partidas requieren que el equipo confirme artículos y cantidades reales. La base las conserva con NULL hasta que haya evidencia.
- **VERIFICADO**. Sin huérfanos en claves foráneas auditadas, stock negativo ni descuadres en los totales actuales.
- **PENDIENTE**. La copia de SQLite pasa su comprobación de integridad, contiene dos cuentas que coinciden por correo y conserva registros históricos sin correspondencia concluyente en la base operativa. Carece de pedidos y no permite reconstruir las tres partidas. Se conservó la copia privada y el importador como referencia. El arranque operativo y el ZIP usan MySQL.
- **VERIFICADO**. Se conservaron un ZIP privado del código original y el volcado SQL fuera del repositorio. La restauración y comparación validan el respaldo. Los respaldos pueden contener datos privados y no se incluyen en el código entregable.

## Diseño y alcance

Los componentes existentes conservaron sus hojas de estilo. Las incorporaciones visibles son el enlace de recuperación, el acceso a Seguridad desde el nombre de la cuenta, el enlace a Informes y la restauración de tipos. La sección de tipos inactivos solo aparece cuando hay registros archivados. El segundo factor se activa por cuenta.

Las elaboraciones capturan lo utilizado por lote. Las recepciones confirman cantidades reales y cierran el pedido. Un faltante se gestiona en un pedido nuevo. Se mantienen las formas de pago internas. La integración con pasarelas queda fuera del alcance.

## Comprobaciones

Consulta [Pruebas](08-PRUEBAS.md) y [Cumplimiento](10-CUMPLIMIENTO-UNIDAD-5.md). Para ejecutar la entrega desde cero usa [Instalación](14-INSTALACION-COMPANEROS.md).

## Archivos del cambio respecto al respaldo inicial

### Movimientos y divisiones

- `Backend/controllers/inventario.mjs` → `Backend/services/inventario.mjs`
- `Backend/database/records.mjs` → `Backend/repositories/records.mjs`
- `Frontend/src/App.css` → `Frontend/src/styles/App.css`
- `Frontend/src/components/Almacen.jsx` → `Frontend/src/pages/Almacen/Almacen.jsx`
- `Frontend/src/components/Categorias.css` → `Frontend/src/pages/Categorias/Categorias.css`
- `Frontend/src/components/Categorias.jsx` → `Frontend/src/pages/Categorias/Categorias.jsx`
- `Frontend/src/components/Clientes.css` → `Frontend/src/pages/Clientes/Clientes.css`
- `Frontend/src/components/Clientes.jsx` → `Frontend/src/pages/Clientes/Clientes.jsx`
- `Frontend/src/components/Empleados.jsx` → `Frontend/src/pages/Empleados/Empleados.jsx`
- `Frontend/src/components/Inicio.jsx` → `Frontend/src/pages/Inicio/Inicio.jsx`
- `Frontend/src/components/Login.css` → `Frontend/src/pages/Login/Login.css`
- `Frontend/src/components/Login.jsx` → `Frontend/src/pages/Login/Login.jsx`
- `Frontend/src/components/Modals/AutorizarBaja.jsx` → `Frontend/src/formularios/AutorizarBaja.jsx`
- `Frontend/src/components/Modals/FormularioCategoria.jsx` → `Frontend/src/formularios/FormularioCategoria.jsx`
- `Frontend/src/components/Modals/FormularioCliente.jsx` → `Frontend/src/formularios/FormularioCliente.jsx`
- `Frontend/src/components/Modals/FormularioPedido.jsx` → `Frontend/src/formularios/FormularioPedido.jsx`
- `Frontend/src/components/Modals/FormularioProducto.jsx` → `Frontend/src/formularios/FormularioProducto.jsx`
- `Frontend/src/components/Modals/FormularioProveedor.jsx` → `Frontend/src/formularios/FormularioProveedor.jsx`
- `Frontend/src/components/Modals/FormularioRecepcion.jsx` → `Frontend/src/formularios/FormularioRecepcion.jsx`
- `Frontend/src/components/Modals/FormularioTipo.jsx` → `Frontend/src/formularios/FormularioTipo.jsx`
- `Frontend/src/components/Modals/FormularioVenta.jsx` → `Frontend/src/formularios/FormularioVenta.jsx`
- `Frontend/src/components/Productos.css` → `Frontend/src/pages/Productos/Productos.css`
- `Frontend/src/components/Productos.jsx` → `Frontend/src/pages/Productos/Productos.jsx`
- `Frontend/src/components/Proveedores.css` → `Frontend/src/pages/Proveedores/Proveedores.css`
- `Frontend/src/components/Proveedores.jsx` → `Frontend/src/pages/Proveedores/Proveedores.jsx`
- `Frontend/src/components/Ventas.css` → `Frontend/src/pages/Ventas/Ventas.css`
- `Frontend/src/components/Ventas.jsx` → `Frontend/src/pages/Ventas/Ventas.jsx`
- `Frontend/src/components/useCatalog.js` → `Frontend/src/hooks/useCatalog.js`
- `Frontend/src/components/useInventory.js` → `Frontend/src/hooks/useInventory.js`
- `Frontend/src/fields.js` → `Frontend/src/utils/fields.js`
- `Frontend/src/index.css` → `Frontend/src/styles/index.css`
- `Backend/database/mysql.mjs` → `Backend/config/db.mjs y Backend/database/preparar.mjs`
- `Backend/api/router.mjs` → `Backend/routes/api.mjs y Backend/middlewares/http.mjs`
- `Frontend/src/api.js` → `Frontend/src/api/client.js y Frontend/src/hooks/useRecords.js`

### Altas

- `.dockerignore`
- `Backend/Dockerfile`
- `Backend/app.mjs`
- `Backend/config/db.mjs`
- `Backend/database/auditar.mjs`
- `Backend/database/preparar.mjs`
- `Backend/middlewares/http.mjs`
- `Backend/routes/api.mjs`
- `Backend/services/correo.mjs`
- `Backend/services/credenciales.mjs`
- `Backend/services/recuperacion.mjs`
- `Backend/services/segundo-factor.mjs`
- `Backend/services/sesiones.mjs`
- `Backend/tests/api.test.mjs`
- `Backend/tests/validaciones.test.mjs`
- `Backend/validations/datos.mjs`
- `Frontend/Dockerfile`
- `Frontend/src/api/client.js`
- `Frontend/src/hooks/useRecords.js`
- `Frontend/src/pages/Seguridad/Seguridad.jsx`
- `Frontend/src/reports/Documento.jsx`
- `Frontend/src/reports/Grafica.jsx`
- `Frontend/src/reports/Informes.jsx`
- `Frontend/src/reports/datos.js`
- `Frontend/src/reports/pdf.js`
- `Frontend/src/routes/Rutas.jsx`
- `compose.env.example`
- `docker-compose.yml`
- `docker/mysql-ca.sh`
- `docker/nginx.conf`
- `docs/01-ARQUITECTURA.md`
- `docs/02-ESTRUCTURA.md`
- `docs/03-BASE-DE-DATOS.md`
- `docs/04-DICCIONARIO-DE-DATOS.md`
- `docs/05-API.md`
- `docs/06-FLUJOS.md`
- `docs/07-SEGURIDAD.md`
- `docs/08-PRUEBAS.md`
- `docs/09-AUDITORIA.md`
- `docs/10-CUMPLIMIENTO-UNIDAD-5.md`
- `docs/11-GUIA-DE-ESTUDIO.md`
- `docs/12-GUIA-DE-EXPOSICION.md`
- `docs/13-PREGUNTAS-DEL-PROFESOR.md`
- `docs/14-INSTALACION-COMPANEROS.md`
- `postman/Riblue.local.postman_environment.json`
- `postman/Riblue.postman_collection.json`

### Retiros



Los inventarios de cambios excluyen dependencias instaladas, directorios privados y artefactos de compilación.
