# Riblue con base relacional

Esta versión adapta el esquema del SQL original para MariaDB de XAMPP o MySQL. Usa tablas propias para clientes, proveedores, categorías, productos, ventas, pedidos y sus detalles. `usuarios` contiene las credenciales y se relaciona con `empleados` y `roles`. No requiere la tabla anterior `registros`.

## Actualizar sin reemplazar la base anterior

1. Detén el frontend y backend de la versión anterior. Descomprime este ZIP en una carpeta nueva.
2. En phpMyAdmin, ejecuta:

   ```sql
   CREATE DATABASE IF NOT EXISTS riblue_app
     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

3. En PowerShell, dentro de `Backend`, ejecuta `Copy-Item .env.example .env` y abre el archivo con `notepad .env`. Usa las mismas credenciales de MySQL que ya te funcionaban y deja `MYSQL_DATABASE=riblue_app`. Después ejecuta `npm ci`.
4. Para copiar cuentas y datos de la versión que tenía `registros` en `riblue`, ejecuta antes de iniciar el servidor:

   ```powershell
   npm run migrate -- mysql riblue
   ```

   Si tu única copia anterior es SQLite, usa `npm run migrate -- sqlite "C:\ruta\riblue.sqlite"` en su lugar. Elige solo la fuente que contenga tus datos más recientes. Conserva los archivos auxiliares de SQLite junto al original. El importador conserva los identificadores de entidades y las credenciales, y pide un destino sin datos operativos para evitar mezclar dos conjuntos. Los registros históricos y sus detalles se mantienen vinculados.

   Si empiezas desde cero, omite la migración y define `RIBLUE_ADMIN_EMAIL` y `RIBLUE_ADMIN_PASSWORD` (mínimo 12 caracteres) en `.env`. El servidor crea sus propias tablas cuando arranca. No importes el SQL antiguo sobre `riblue_app`.

5. En `Backend` ejecuta `npm start`. En otra terminal, dentro de `Frontend`, ejecuta `npm ci` y `npm run dev`. Abre la URL que aparezca en Vite.

## Catálogo y bajas

- Usa **Tipo** para distinguir producto físico, servicio y kit. La **Categoría** indica la familia a la que pertenece. Por ejemplo, una cata puede ser de tipo Servicio y categoría Degustaciones. Los servicios no descuentan existencias. Productos físicos y kits sí.
- El administrador puede ver registros inactivos y reactivar clientes, proveedores, categorías, productos y empleados. Los empleados ven los registros activos que les corresponden.
- La baja de una venta la cancela y repone existencias una sola vez. Se conserva la venta y su detalle en el historial administrativo. Una venta dada de baja no se reactiva.
- El usuario empleado registra ventas y clientes. Para dar de baja un cliente o venta, un administrador debe autorizarlo con su cuenta.
- Para migrar desde SQLite, usa Node.js 22.13 o superior.
