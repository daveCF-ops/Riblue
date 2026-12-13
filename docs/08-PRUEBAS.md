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
