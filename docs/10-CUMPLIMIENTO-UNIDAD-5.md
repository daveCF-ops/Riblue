# Cumplimiento de la Unidad 5

Se localizaron los 19 PDF indicados en la carpeta del profesor. Se extrajo el texto de cada archivo y se renderizaron 118 páginas con texto escaso. Se ejecutó OCR sobre las 118 páginas renderizadas. Se revisaron capturas del ejemplo de Express, la clasificación HTTP, el diagrama JWT y ejemplos de TOTP, informes, componentes, Docker y sesiones. El ejemplo de carta de 12 páginas se revis? visualmente porque no tenía texto extraíble. Esta matriz registra la cobertura temática y las alternativas del material. La comprobación visual se concentró en los ejemplos y diagramas indicados.

| Documento | Tema aplicable | Implementación o adaptación | Archivos relacionados | Evidencia | Estado |
|---|---|---|---|---|---|
| api rest.pdf | Diseño de recursos, verbos, filtros, contrato JSON | CRUD bajo /api, filtros de catálogo en React y cliente común | routes/api.mjs, api/client.js | Suite HTTP y colección | VERIFICADO |
| autenticacion 2 pasos.pdf | TOTP, QR, confirmar código. La implementación PHP es ilustrativa | TOTP opcional cifrado, recuperación y control de reuso | services/segundo-factor.mjs | Pruebas de activación, login, reuso y desactivación | VERIFICADO |
| backend nodejs_express_mysql ejemplo.pdf | API de carta, métodos, .env, Express y demostración Postman | Se reaplica a catálogos con pool, módulos ES y bajas lógicas | app.mjs, routes/api.mjs, postman/ | Inicio real e integración HTTP | VERIFICADO |
| backend nodejs_express_mysql.pdf | Config, rutas, MySQL y operaciones con Express | Pool MySQL2 Promise y manejo centralizado | config/db.mjs, routes/api.mjs | MySQL 8.4.13 e integración | VERIFICADO |
| backend nodejs.pdf | Node, package.json y servidor | Node 24 ofrece el arranque y Express maneja las rutas | server.mjs, package.json | Inicio y cierre del entorno en Compose | VERIFICADO |
| cabeceras http.pdf | Headers y familias de códigos | JSON, no-store, nosniff, Referrer-Policy y errores estructurados | app.mjs, middlewares/http.mjs | Cabeceras comprobadas por node:test | VERIFICADO |
| crud nodejs express mysql.pdf | CRUD y detalle venta. Callbacks didácticos | Promesas, validación y transacciones en el CRUD adaptado | controllers/recursos.mjs, repositories/records.mjs | Pruebas de alta, edición, baja, restauración y ventas | VERIFICADO |
| crud nodejs express mysql2.pdf | Pool Promise y consultas parametrizadas | Repositorio común, parámetros y transacciones | config/db.mjs, repositories/records.mjs | Suite en esquema nuevo | VERIFICADO |
| email.pdf | Correo PHP y alternativas de JavaScript | Nodemailer local y SMTP optativo con TLS | services/correo.mjs, services/recuperacion.mjs | Recuperación de un solo uso en transporte local | VERIFICADO local |
| encriptacion.pdf | Distinción práctica entre hash y cifrado | Scrypt para contraseña, AES-GCM para secreto que debe recuperarse | services/credenciales.mjs, services/segundo-factor.mjs | Pruebas de credenciales y TOTP | VERIFICADO |
| git github docker.pdf | Retos de login, lectura y baja. Contenedores y colaboración | Express, React web, Git y Compose. Expo es el entorno del ejercicio | docker-compose.yml, .gitignore, Frontend/src | Login, lectura, baja y arranque de Compose | VERIFICADO |
| http methods.pdf | GET, POST, PUT, DELETE y estados | Se suma PATCH para transiciones y restauración | routes/api.mjs, docs/05-API.md | CRUD y método inválido comprobados | VERIFICADO |
| informes en pdf.pdf | Documento, estilos y render con React PDF. FPDF como ejemplo alternativo | Ocho informes con plantilla, totales, fecha, filtros y numeración | reports/Documento.jsx, reports/pdf.js | Ocho PDF descargados y renderizados | VERIFICADO |
| paypal reactjs.pdf | Pasarela y entorno sandbox | Los métodos de pago se registran como datos de la venta | controllers/recursos.mjs | Pruebas de registro con efectivo | NO APLICA la pasarela |
| react frontend.pdf | Componentes, props, hooks, rutas y API | React web con Vite y módulos por pantalla | Frontend/src/pages, formularios, hooks, routes | Compilación y capturas de referencia | VERIFICADO |
| reactjs chartjs.pdf | Configuración de dataset y gráfico de barras | Vista opcional con agrupaciones de API real | reports/Grafica.jsx | Canvas dibujado y leído en Edge | VERIFICADO |
| seguridad.pdf | CORS y JWT como alternativas | Un origen, sesión revocable, validaciones y middleware | middlewares/http.mjs, services/sesiones.mjs | Rechazo de origen y permisos en pruebas | VERIFICADO |
| sesiones.pdf | Persistencia y cierre. Ejemplos PHP y Redux | Cookie HttpOnly, hash de sesión y carga React al recargar | services/sesiones.mjs, routes/Rutas.jsx | Pruebas de autenticación y revocación | VERIFICADO |
| validaciones.pdf | HTML, cliente y Express | Validación nativa en formularios y funciones comunes en backend | validations/datos.mjs, Frontend/src/formularios | Pruebas válidas e inválidas | VERIFICADO |

Los retos de lectura, inicio de sesión y baja son aplicables al proyecto web. Expo, PHP, Redux, JWT y PayPal aparecen como ejemplos o alternativas. Se mantuvieron React web, las cookies del servidor y el registro de formas de pago para respetar el alcance.
