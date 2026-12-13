# Guía de estudio

Lee primero el recorrido de un cliente y una venta en [Flujos](06-FLUJOS.md). Para practicar, abre simultáneamente el formulario, la ruta y la consulta.

| Concepto | Definición y ubicación | Fragmento para explicar |
|---|---|---|
| React y componente | Biblioteca que construye la interfaz mediante funciones. `pages/Productos/Productos.jsx` | `function Productos()` usa datos para generar el catálogo |
| Vite | Servidor de desarrollo y compilador. `Frontend/vite.config.js` | `server: { proxy: ... }` aproxima un mismo origen |
| Props | Datos que un padre entrega a un hijo. `FormularioPedido.jsx` | `{ proveedores, pedido, articulos }` describe entradas |
| useState | Memoria local de un componente. `FormularioPedido.jsx` | `const [fecha, setFecha] = useState(...)` controla la fecha |
| useEffect | Sincronización con algo externo. `hooks/useRecords.js` | `useEffect(() => { ... api(modulo) ... })` carga al montar |
| Hook propio | Función reutilizable de estado de React. `hooks/useRecords.js` | `useRecords('productos')` comparte CRUD |
| Fetch y JSON | Petición HTTP y formato de intercambio. `api/client.js` | `body: JSON.stringify(body)` envía un objeto como texto |
| Node.js y Express | Node ejecuta JS fuera del navegador. Express organiza HTTP. `Backend/app.mjs` | `app.use('/api', api)` registra el router |
| REST, endpoint y ruta | La API expone recursos con métodos HTTP. `routes/api.mjs` | `api.get('/sesion', ...)` enlaza método y URL con un manejador |
| Controlador | Coordina una operación. `controllers/recursos.mjs` | `resource(method, mod, id, body, user)` decide la acción |
| Servicio | Implementa una regla compartida. `services/inventario.mjs` | `await changeStock(item, amount)` protege existencia |
| Middleware | Participa antes o después del controlador. `middlewares/http.mjs` | `req.usuario = ...` añade la cuenta autorizada |
| Repositorio y CRUD | Persistencia para crear, leer, editar y dar de baja. `repositories/records.mjs` | `return { list: ..., find: ..., insert, update }` comparte consultas |
| async/await | Espera una promesa sin bloquear el servidor. `config/db.mjs` | `await connection.commit()` confirma después de las escrituras |
| MySQL y pool | El pool reutiliza conexiones de Node con MySQL. `config/db.mjs` | `mysql.createPool({...})` configura el acceso |
| Consulta parametrizada | Separa SQL de sus valores. `services/sesiones.mjs` | `WHERE c.email=?` recibe el correo como argumento |
| Transacción | Agrupa cambios que se confirman juntos. `config/db.mjs` | `beginTransaction()`, `commit()` y `rollback()` |
| PK y FK | La primaria identifica y la foránea vincula filas. `database/schema.sql` | `FOREIGN KEY (id_pedido) REFERENCES pedidos(id_pedido)` |
| Sesiones | Token de navegador para identificar a la cuenta. `services/sesiones.mjs` | `hash(token)` se guarda en MySQL |
| Contraseñas | Scrypt produce una huella con sal. `services/credenciales.mjs` | `scryptSync(password, salt, 64)` |
| Roles | La API decide qué puede hacer cada cuenta. `controllers/recursos.mjs` | `user.rol !== 'Administrador'` protege acciones administrativas |
| Dos pasos | Código temporal adicional. `services/segundo-factor.mjs` | `reloj.checkDelta(...)` valida el código y su intervalo |
| PDF | Plantilla que produce un documento. `reports/Documento.jsx` | `<Document><Page ...>` separa contenido y salida |
| Gráfica | Chart.js dibuja grupos de datos. `reports/Grafica.jsx` | `new Chart(canvas.current, ...)` crea un gráfico de barras |
| Docker | Empaqueta procesos reproducibles. `docker-compose.yml` | `depends_on` espera la preparación de MySQL antes de iniciar la API |

**Guardar cliente.** El formulario envía el JSON y el controlador valida. El repositorio inserta y el hook vuelve a leer la lista. **Registrar venta.** Se lee el precio vigente en MySQL, se valida saldo, se guarda el detalle y se descuenta stock en una transacción. **Cancelar venta.** El estado permite devolver lo descontado una sola vez. **Recibir pedido.** Se declaran las cantidades entregadas antes de sumar existencias. **Iniciar sesión.** El navegador recibe una cookie y la API valida el hash del token al consultar rutas privadas.
