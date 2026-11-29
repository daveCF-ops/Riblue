# RIBLUE — Sistema administrativo de coctelería

Proyecto escolar de Ingeniería en Sistemas Computacionales. React + Vite en el frontend, Node.js + Express en el backend y MySQL 8 en almacenamiento relacional. Interfaz en español y moneda MXN. Conserva el logotipo y diseño azul del frontend original.

**Estado:** implementación integrada en código, con pruebas unitarias ejecutadas; instalación de dependencias, compilación Vite, creación de base real y pruebas HTTP/navegador pendientes de comprobar en una computadora con acceso a npm y MySQL. No utilizar como sistema de producción sin revisión adicional.

## Instalación en Windows (Visual Studio Code)

1. Instala Node.js 22.12 o superior dentro de la rama 22 (o Node 24 LTS), npm, MySQL Server 8.0.16+ / 8.4 y MySQL Workbench (opcional). Verifica `node -v`, `npm -v`. Abre la carpeta `RIBLUE` en VS Code y usa PowerShell. Inicia el servicio MySQL.
2. Abre `Database/schema.sql` en Workbench con una cuenta administradora y ejecuta el script completo. Alternativamente, desde la raíz del proyecto, utiliza `mysql -u root -p` y dentro de la consola MySQL ejecuta `SOURCE C:/ruta/RIBLUE/Database/schema.sql;` (ajusta la ruta). PowerShell no admite la redirección `<` de CMD.
3. Crea una cuenta exclusiva de aplicación en MySQL. Sustituye la contraseña de ejemplo por una tuya; no la subas al repositorio:

```sql
CREATE USER 'riblue_app'@'127.0.0.1' IDENTIFIED BY 'TU_CONTRASENA_LOCAL_FUERTE';
GRANT SELECT, INSERT, UPDATE, DELETE ON riblue.* TO 'riblue_app'@'127.0.0.1';
```

4. En una terminal de VS Code, desde la raíz:

```powershell
cd Backend
Copy-Item .env.example .env
```

Edita `Backend/.env`: cambia `DB_PASSWORD` por la contraseña de la cuenta MySQL; define `DEMO_PASSWORD=RiblueDemo123` únicamente para la demostración local. Mantén `APP_ORIGIN=http://localhost:5173`. No compartas el archivo `.env`.

```powershell
npm install
npm run seed
npm run dev
```

El seed crea datos ficticios consistentes y credenciales con hash. Se niega a sobrescribir una base que ya contiene empleados. Si ya existe una base anterior, respáldala y usa otra instancia de prueba; no borres datos reales.

5. Abre otra terminal desde la raíz del proyecto:

```powershell
cd Frontend
npm ci
npm run dev
```

Abre exactamente `http://localhost:5173`. El proxy de Vite envía `/api` al backend local `http://127.0.0.1:3000`. MySQL utiliza el puerto 3306. Si modificas un puerto, ajusta también el proxy y APP_ORIGIN. No hace falta configurar VITE_API_URL para el caso local.

## Usuarios de prueba

| Rol | Correo |
|---|---|
| Administrador | admin@riblue.test |
| Vendedor | ventas@riblue.test |
| Consulta | consulta@riblue.test |

La contraseña es el valor de DEMO_PASSWORD que elegiste antes de ejecutar el seed. Las cuentas son ficticias y de uso local. Cambia las contraseñas si compartes la aplicación. Después de inicializar la base, quita DEMO_PASSWORD del archivo .env.

## Pruebas

En Backend y Frontend, ejecuta `npm test` por separado. Para comprobar compilación, ejecuta en Frontend `npm run build`. Consulta `docs/pruebas.md` para los pasos de prueba integral. El endpoint `http://127.0.0.1:3000/api/health` confirma conexión a MySQL (no valida todos los módulos).

## Estructura

- `Frontend/`: interfaz existente, servicios HTTP, formularios y vistas.
- `Backend/src/`: servidor, validadores, dominio de negocio, persistencia y seed.
- `Database/schema.sql`: tablas, índices, relaciones y restricciones.
- `docs/`: arquitectura, UML/MER editable, API, instalación, uso y pruebas.

## Errores frecuentes

- `npm ci` falla: verifica conexión a npm, versión de Node y errores de dependencias; no borres el lockfile sin revisar el motivo.
- `ECONNREFUSED`: inicia MySQL y backend; revisa host y puerto.
- `Access denied`: revisa usuario, contraseña y privilegios de MySQL.
- `ER_NO_SUCH_TABLE`: ejecuta schema.sql completo.
- `Origen no permitido`: usa localhost:5173, no 127.0.0.1:5173; revisa APP_ORIGIN.
- `EADDRINUSE`: libera el puerto o configura ambos extremos.
- Sesión inválida: vuelve a iniciar sesión. El servidor utiliza cookies HTTP-only y sesiones de ocho horas.

## Alcance y decisiones

Se implementó una API local para reemplazar el almacenamiento de demostración. El rol Administrador está protegido; se mantienen permisos por módulo y modo lectura/escritura, con restricciones extra en administración. No existe pasarela bancaria real. Los productos se venden desde barra; recepción aumenta almacén; cancelación restituye barra. Cada producto tiene un proveedor y dos columnas de stock. El bloqueo global de operaciones prioriza la consistencia y simplicidad para un proyecto escolar, no escalabilidad. El servidor utiliza importes DECIMAL y validación de dos decimales con redondeo; antes de producción se recomienda una auditoría de seguridad, aritmética decimal de extremo a extremo, paginación, permisos por operación más granulares y pruebas de carga.
