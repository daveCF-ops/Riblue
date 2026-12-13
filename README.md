# Riblue

**[Instalación rápida y demostración](docs/14-INSTALACION-COMPANEROS.md)** · [Pruebas finales](docs/08-PRUEBAS.md) · [Guía de estudio](docs/11-GUIA-DE-ESTUDIO.md)

La demo es opcional y requiere una base nueva llamada `riblue_demo`. El cargador crea datos ficticios y genera el hash del empleado a partir de una clave local. El administrador se crea en la preparación inicial.

Sistema de gestión para una coctelería. Administra clientes, productos, proveedores, pedidos, ventas y almacén. Registrar un pedido planifica la compra. Recibirlo suma las cantidades recibidas y registrar la elaboración descuenta los insumos utilizados.

## Requisitos

Node.js 24, npm y MySQL 8.4 LTS. Docker Desktop con Compose es una alternativa para levantar todo desde una base vacía. El frontend usa React, Vite y Fetch. La API usa Express y MySQL2 Promise.

## Inicio local en Windows

1. En MySQL crea la base con `CREATE DATABASE riblue_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`. Asigna a tu cuenta acceso a esa base.
2. Copia `Backend/.env.example` a `Backend/.env` la primera vez. Completa la conexión MySQL, el correo y una contraseña inicial de al menos 12 caracteres.
3. En una terminal ejecuta:

   ```powershell
   cd Backend
   npm.cmd ci
   npm.cmd run db:setup
   npm.cmd start
   ```

4. En otra terminal ejecuta:

   ```powershell
   cd Frontend
   npm.cmd ci
   npm.cmd run dev
   ```

Abre `http://localhost:5173`. Vite envía `/api` a `127.0.0.1:3001`. La primera preparación crea un administrador si falta. Editar la contraseña inicial del archivo después de esa preparación no cambia una cuenta existente.

## Docker

Copia `compose.env.example` a `.env` en la raíz y define contraseñas locales. Ejecuta `docker compose up -d --build` y abre `http://localhost:8080`. Compose crea el esquema y conserva MySQL en un volumen. `docker compose down` detiene el entorno y conserva el volumen.

## Pruebas y solución de problemas

- Backend: `npm.cmd test`. Consulta [cómo ejecutar la integración aislada](docs/08-PRUEBAS.md).
- Frontend: `npm.cmd run lint` y `npm.cmd run build`.
- API sin respuesta: comprueba `http://localhost:3001/api/salud`, el puerto y el proceso que lo ocupa.
- Error de conexión: comprueba usuario, puerto, base y CA de MySQL. En Docker usa `docker compose ps` y `docker compose logs setup backend`.
- Error de esquema tras actualizar: revisa tu respaldo y ejecuta `npm.cmd run db:setup` con la conexión correcta.
- Pedido histórico sin existencias: edítalo y vincula sus partidas con cantidades reales antes de recibirlo.

Empieza con la [guía de instalación](docs/14-INSTALACION-COMPANEROS.md), la [arquitectura](docs/01-ARQUITECTURA.md), la [guía de estudio](docs/11-GUIA-DE-ESTUDIO.md) o la [matriz académica](docs/10-CUMPLIMIENTO-UNIDAD-5.md). La [colección Postman](postman/Riblue.postman_collection.json) usa datos ficticios.

## Segunda etapa

Ejecuta `npm.cmd run db:setup` antes de arrancar el backend actualizado. Se agregan las fechas de baja de forma idempotente. Los registros antiguos sin fecha siguen mostrando **Sin registro**.

**Informes** separa ventas, pedidos, inventario y catálogos. Selecciona los filtros de la sección y abre **Generar PDF** para elegir tabla, indicadores, gráfica o folio según el informe. Las fechas se interpretan en Ciudad de México. Para comprobar la lógica de los informes, ejecuta `node --test Frontend/tests/informes.test.mjs` desde la raíz.

### Operación de catálogos y ventas

En Productos, **Organizar tipos** guarda el orden del catálogo. Los tipos inactivos pueden reactivarse y un administrador puede eliminar definitivamente un tipo sin dependencias. En Ventas y en Inicio, selecciona el folio para consultar el detalle o descargar el PDF. Al recibir un pedido, registra las cantidades que llegaron. Informes permite reunir varias secciones en **Informe general completo**.
