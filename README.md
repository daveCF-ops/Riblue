# Riblue con MySQL

## Preparar MySQL

Usa Node.js 22.13 o superior y un servidor MySQL 8. En MySQL Workbench, ejecuta:

```sql
CREATE DATABASE IF NOT EXISTS riblue
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

En PowerShell, abre la carpeta del proyecto.

```powershell
cd Backend
Copy-Item .env.example .env
npm install
```

Edita `Backend/.env`. En `MYSQL_USER` y `MYSQL_PASSWORD`, escribe las credenciales que usas en MySQL. En `RIBLUE_ADMIN_PASSWORD`, define una contraseña de al menos 12 caracteres para la primera cuenta administrativa. Si la contraseña contiene espacios o `#`, escríbela entre comillas en el archivo. El backend crea sus tablas al iniciar.

## Conservar los registros anteriores

Para importar los datos, detén el backend anterior y ejecuta este comando antes del primer inicio, desde `Backend`. Usa la ruta real al archivo original y conserva sus archivos auxiliares en la misma carpeta mientras haces la copia.

```powershell
npm run migrate -- "C:\ruta\al\Backend\riblue.sqlite"
```

La importación conserva folios, IDs, cuentas y contraseñas, y abre la base original en modo de lectura. Usa una base MySQL vacía. Los clientes antiguos conservan su nombre completo en el campo original hasta editar su ficha, donde se captura el apellido por separado. Tras migrar, inicia sesión con tu cuenta anterior.

## Iniciar Riblue

Desde `Backend`, ejecuta `npm start`. En otra terminal, desde la carpeta `Frontend`, ejecuta `npm ci` y luego `npm run dev`. Abre la dirección que muestra Vite. Si cambias el puerto del backend también debes actualizar el proxy en `Frontend/vite.config.js`.

## Permisos

El empleado consulta los módulos operativos y puede registrar clientes y ventas y marcar ventas como entregadas. Para eliminar clientes o ventas debe intervenir un administrador activo, que captura su correo y contraseña en el formulario de autorización. La autorización se verifica para cada operación. Al eliminar una venta activa se devuelve el inventario en la misma transacción. El backend comprueba los permisos también cuando se invoca la API directamente.
