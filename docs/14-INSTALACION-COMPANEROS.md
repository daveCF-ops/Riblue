# Instalación rápida de Riblue

Extrae el ZIP en una carpeta nueva. Abre PowerShell en la raíz donde está este README y elige una ruta. Las contraseñas deben ser locales, distintas y de al menos 12 caracteres. No compartas archivos .env. Usa únicamente una base nueva para la demostración.

## Ruta A · Docker Desktop

Inicia Docker Desktop con contenedores Linux. En la raíz ejecuta lo siguiente una sola vez.

```powershell
Copy-Item compose.env.example .env
notepad .env
```

Completa MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD y RIBLUE_ADMIN_PASSWORD. Para la demostración cambia MYSQL_DATABASE a riblue_demo y conserva RIBLUE_ADMIN_EMAIL=admin@riblue.test. Para una instalación sin datos conserva riblue_app y omite la carga opcional. Cada instalación debe tener un nombre de proyecto nuevo para no reutilizar volúmenes.

```powershell
docker compose -p riblue_clase up -d --build --wait
docker compose -p riblue_clase ps
```

Carga opcional, una sola vez, con una contraseña nueva para el empleado.

```powershell
$env:RIBLUE_DEMO_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Clave del empleado' -AsSecureString)).Password
docker compose -p riblue_clase exec -T -e RIBLUE_DEMO_PASSWORD backend node database/demo.mjs
Remove-Item Env:RIBLUE_DEMO_PASSWORD
docker compose -p riblue_clase exec -T backend node database/auditar.mjs
```

Abre http://localhost:8080. Para detener sin perder datos usa `docker compose -p riblue_clase down`. Para volver a iniciar usa `docker compose -p riblue_clase up -d`. Si falla la preparación consulta `docker compose -p riblue_clase logs setup backend mysql`.

## Ruta B · Node.js 24 y MySQL 8.4

En MySQL Workbench, con una cuenta local con permisos de creación, ejecuta una vez lo siguiente. Para instalar sin datos sustituye riblue_demo por riblue_app y omite db:demo.

```sql
CREATE DATABASE riblue_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

En una terminal desde la raíz del proyecto prepara el backend.

```powershell
Set-Location Backend
Copy-Item .env.example .env
notepad .env
```

Define MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD y MYSQL_DATABASE según tu servidor. Usa una cuenta con permisos de creación de tablas y vistas en ese esquema. Configura MYSQL_TLS_CA con la ruta al certificado ca.pem de tu servidor si requiere TLS. Conserva el correo admin@riblue.test y establece RIBLUE_ADMIN_PASSWORD. Para la demo usa MYSQL_DATABASE=riblue_demo y define también RIBLUE_DEMO_PASSWORD.

```powershell
npm.cmd ci
npm.cmd run db:setup
# Solo en la base nueva de demostración
npm.cmd run db:demo
npm.cmd run db:audit
npm.cmd start
```

En otra terminal desde la raíz ejecuta lo siguiente.

```powershell
Set-Location Frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

Abre http://localhost:5173. La API responde en http://127.0.0.1:3001/api/salud. Si aparece ECONNREFUSED comprueba que MySQL esté iniciado y que MYSQL_PORT corresponda al servidor correcto. No cambies de base para evitar un error de conexión.

## Comprobar la demo

Inicia sesión como **admin@riblue.test** con la clave de administración. Revisa las cuatro ventas y los tres pedidos. Cierra sesión y entra como **empleado@riblue.test** con la segunda clave. El empleado no administra cuentas. El cargador usa `Backend/database/demo.sql` a través de `demo.mjs` y genera el hash localmente. No ejecutes el SQL a mano. No repitas la siembra sobre una instalación en uso.

## Actualizaciones

Respalda primero la base existente. Con la API detenida y la conexión revisada, ejecuta `npm.cmd run db:setup` en Backend. No copies plantillas sobre una configuración existente. La preparación conserva las cuentas y no restablece claves. Los datos históricos incompletos requieren comprobantes antes de confirmar una recepción.
