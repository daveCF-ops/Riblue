# Pruebas

## Ejecutar

```powershell
cd Frontend
npm.cmd run lint
npm.cmd run build
cd ../Backend
npm.cmd test
```

La integración crea un esquema único `riblue_test_<uuid>`, lo prepara con usuarios ficticios y borra únicamente ese esquema al terminar. Activa `RIBLUE_INTEGRATION=1` y configura `MYSQL_TEST_USER` y `MYSQL_TEST_PASSWORD` para una instancia local de pruebas con privilegios para crear y vaciar el esquema temporal. Usa un servidor de desarrollo aislado. El correo se guarda temporalmente en local y se elimina después de la prueba.

La suite cubre HTTP, sesión, roles, CRUD, validaciones, recepción concurrente, rollback, elaboración, ventas, cancelaciones, TOTP, códigos de recuperación y correo local. Las capturas privadas y el balance final están descritos en [la auditoría](09-AUDITORIA.md).


## Resultados verificados

| Prueba | Resultado |
|---|---|
| Node.js 24.19.0 y MySQL 8.4.13 | 8 pruebas aprobadas, incluidas 5 comprobaciones de integración |
| ESLint y compilación | ESLint sin errores. Compilación correcta con los informes cargados bajo demanda |
| Auditoría de dependencias | npm audit sin vulnerabilidades reportadas tras actualizar y regenerar los lockfiles |
| Docker Compose | Instalación desde el ZIP extraído en un directorio independiente, con un volumen MySQL vacío. Frontend y API respondieron por Nginx |
| Colección Postman | 39 solicitudes ejecutadas con Newman y datos ficticios en esa instalación. Se verificaron las existencias tras recibir el pedido y cancelar la venta |
| Ventas e inventario | Dos ventas simultáneas sin sobreventa. Cancelación, recepción y elaboración idempotentes bajo concurrencia |
| TOTP y correo local | QR generado, código temporal y respaldo de un uso, recuperación y revocación verificados |
| Informes y gráficas | Ocho descargas PDF reales, renderizadas y comprobadas. Canvas dibujado con datos de la API |
| Interfaz | Navegación, búsqueda, filtro, orden, recarga, modales y acceso de Seguridad en Edge. Comparación de 20 pares de capturas |

Las capturas se tomaron con el mismo navegador y resoluciones de 1440 × 900 y 390 × 844. Se inspeccionó el área modificada. En escritorio, las pantallas ordinarias conservan sus áreas principales y añaden Informes al menú. En móvil, seis pantallas ordinarias coinciden píxel a píxel. Login añadió el enlace de recuperación, Productos la restauración de tipos, y Proveedores volvió a mostrar las acciones de los pedidos históricos con el estado corregido. Los tamaños existentes de los controles principales se conservaron. Las capturas y PDF con registros se mantuvieron privados.

## Segunda etapa

Desde la raíz, `node --test Frontend/tests/informes.test.mjs` comprueba medianoche en Ciudad de México, exclusión de ventas canceladas e inactivas, comparación de periodos y unidades de inventario. El CRUD de la suite aislada comprueba el registro de la fecha de baja, su conservación en solicitudes repetidas y su limpieza al reactivar.

### Verificación final de la segunda etapa

| Comprobación | Resultado |
|---|---|
| ESLint y Vite | Sin errores de lint. Compilación correcta. Vite avisa del tamaño del bloque de React PDF, cargado bajo demanda. |
| Node | Ocho pruebas del backend con integración activada en un esquema temporal y dos pruebas de reglas de informes. |
| PDF | Ocho exportaciones de Edge renderizadas y revisadas. El total de inventario acompaña la última fila. Las páginas de gráficas incluyen valores. |
| Docker | Una extracción independiente del ZIP arrancó Nginx, Express y MySQL con un volumen nuevo. |
| Postman | Newman completó 40 solicitudes y dos aserciones de baja y reactivación usando datos ficticios. |

Comparé 44 pares de capturas de 11 vistas, usando los mismos registros y los tamaños 1920 × 1080, 1440 × 900, 1366 × 768 y 390 × 844. Inicio, Login, Almacén y Ventas coincidieron píxel a píxel en los cuatro tamaños. Las diferencias en catálogos corresponden a la separación de activos e inactivos. La revisión detectó un desbordamiento de 48 px en Informes a 390 px. Tras restringir el ancho del contenedor se repitió la medición y el ancho de la página fue 390 px. También se verificaron en Edge la apertura de un enlace de recuperación en la misma pestaña, el estado vacío, la carga por pestaña y el bloqueo de recepción de partidas históricas incompletas.

### Casos de la tercera etapa

La suite con MySQL aislado verifica que una venta se cancela una vez, sigue accesible por folio y rechaza DELETE. Verifica también el orden completo, la reasignación, la baja con un producto inactivo y el bloqueo o éxito del borrado definitivo según las dependencias.

## Cierre del 13 de diciembre de 2026

- ESLint y compilación correctos. Vite mantiene el aviso de tamaño del módulo PDF bajo demanda.
- MySQL 8.4 aislado con ocho pruebas de backend aprobadas, sin omisiones. Dos pruebas de informes aprobadas.
- Newman ejecutó 42 solicitudes y cuatro aserciones sin fallos. El intento de borrar una venta devolvió el 405 esperado.
- Edge descargó nueve PDF. Se renderizaron sus 25 páginas, comprobando texto y límites. Incluyen ventas, pedidos, ambos detalles, inventario, productos, clientes, proveedores y general.
- Se probaron 21 casos en 1920 × 1080, 1366 × 768, 1024 × 768, 768 × 1024, 390 × 844 y 360 × 800. Se midieron ventanas abiertas, controles y ancho de página. Las tablas anchas se desplazan dentro de su contenedor. Las pruebas de guardado se realizaron a 360 × 800, incluidas recepción, elaboración, venta, cambio de tipo y orden. La emulación no reproduce un teclado físico de teléfono.
- Para repetir la integración desde Backend, usa una conexión de prueba con permisos de creación de esquemas, define `$env:RIBLUE_INTEGRATION='1'` y ejecuta `npm.cmd test`. Ejecuta Newman solo con una API de ensayo y las variables locales del entorno Postman.
- En las pruebas de volumen se simularon 60 tipos con nombres largos y se añadieron 15 líneas de pedido. Se verificó el cambio de tipo en productos activos e inactivos.
- Se instaló la extracción con npm ci en ambos módulos. En Docker, con un volumen nuevo, se cargó la demo y se inició sesión con ambos roles a través de Nginx. El administrador consultó cinco productos y el empleado cuatro activos. Ambos consultaron cuatro ventas y tres pedidos.
