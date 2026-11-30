import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const db = new DatabaseSync(process.env.RIBLUE_DB || new URL('./riblue.sqlite', import.meta.url));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS empleados (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
    clave TEXT NOT NULL, rol TEXT NOT NULL CHECK (rol IN ('Administrador','Empleado')),
    activo INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS sesiones (
    token TEXT PRIMARY KEY, empleado INTEGER NOT NULL REFERENCES empleados(id), vence INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS registros (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    modulo TEXT NOT NULL, datos TEXT NOT NULL CHECK(json_valid(datos))
  );
  CREATE INDEX IF NOT EXISTS registros_modulo ON registros(modulo,id);
`);

const campos = {
  clientes: ['id_cliente', 'nombre', 'email', 'telefono', 'empresa'],
  categorias: ['id_categoria', 'nombre', 'descripcion'],
  tipos: ['id', 'nombre', 'descripcion'],
  productos: ['id', 'nombre', 'categoria', 'precio', 'stock', 'id_tipo'],
  proveedores: ['id', 'empresa', 'contacto', 'telefono'],
  pedidos: ['id'],
  ventas: ['id_venta'],
};
const query = (sql, ...values) => db.prepare(sql).all(...values);
const list = mod => query('SELECT id, datos FROM registros WHERE modulo = ? ORDER BY id DESC', mod)
  .map(row => ({ ...JSON.parse(row.datos), [campos[mod][0]]: row.id }));
const find = (mod, id) => list(mod).find(row => row[campos[mod][0]] === id);
const insert = (mod, data) => Number(db.prepare('INSERT INTO registros(modulo, datos) VALUES (?,?)')
  .run(mod, JSON.stringify(data)).lastInsertRowid);
const update = (mod, id, data) => db.prepare('UPDATE registros SET datos = ? WHERE modulo = ? AND id = ?')
  .run(JSON.stringify(data), mod, id);
const hash = token => createHash('sha256').update(token).digest('hex');
const secret = (password, salt = randomBytes(16).toString('hex')) =>
  salt + ':' + scryptSync(password, salt, 64).toString('hex');
const check = (password, saved) => timingSafeEqual(Buffer.from(saved), Buffer.from(secret(password, saved.split(':')[0])));
const publicEmployee = 'id, nombre, email, rol, activo';
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const str = (value, field, required = false) => {
  const result = typeof value === 'string' ? value.trim() : '';
  if ((required && !result) || result.length > 500) fail(400, 'Revisa el campo ' + field);
  return result;
};
const number = (value, field, integer = false) => {
  if (!['string', 'number'].includes(typeof value) || String(value).trim() === '') fail(400, 'Revisa ' + field);
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100000000 || (integer && !Number.isInteger(parsed))) fail(400, 'Revisa ' + field);
  return parsed;
};
const cents = value => Math.round(number(value, 'importe') * 100);
const email = (value, required = false) => {
  const result = str(value, 'correo', required).toLowerCase();
  if (result && !/^\S+@[^\s@]+\.\S+$/.test(result)) fail(400, 'Correo inválido');
  return result;
};
const transaction = action => {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
};

if (!db.prepare('SELECT 1 FROM empleados LIMIT 1').get()) {
  const password = process.env.RIBLUE_ADMIN_PASSWORD;
  if (!password || password.length < 12) throw new Error('Define RIBLUE_ADMIN_PASSWORD con al menos 12 caracteres para crear el administrador.');
  db.prepare('INSERT INTO empleados(nombre,email,clave,rol) VALUES (?,?,?,?)').run(
    'Administrador', email(process.env.RIBLUE_ADMIN_EMAIL || 'admin@riblue.local', true), secret(password), 'Administrador',
  );
}

function catalogData(mod, body, id) {
  const data = Object.fromEntries(campos[mod].slice(1).map(key =>
    [key, str(body[key], key, key === 'nombre' || (mod === 'proveedores' && key === 'empresa'))]));
  if (mod === 'clientes') data.email = email(body.email);
  if (['categorias', 'tipos'].includes(mod) && list(mod).some(row =>
    row[campos[mod][0]] !== id && row.nombre.toLowerCase() === data.nombre.toLowerCase())) {
    fail(409, 'El nombre ya está registrado');
  }
  if (mod === 'productos') {
    data.precio = cents(body.precio) / 100;
    data.stock = number(body.stock, 'existencias', true);
    const category = list('categorias').find(row => row.nombre === data.categoria);
    if (!category) fail(400, 'Selecciona una categoría registrada');
    data.id_categoria = category.id_categoria;
    data.id_tipo = body.id_tipo ? number(body.id_tipo, 'tipo', true) : null;
    if (data.id_tipo && !find('tipos', data.id_tipo)) fail(400, 'El tipo ya no existe');
  }
  return data;
}

function createSale(body, employee) {
  if (!['Efectivo', 'Tarjeta', 'Transferencia'].includes(body.metodo_pago)) fail(400, 'Selecciona un método de pago');
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 100) fail(400, 'Agrega entre 1 y 100 partidas');
  const clientId = body.id_cliente ? number(body.id_cliente, 'cliente', true) : null;
  const client = clientId && find('clientes', clientId);
  if (clientId && !client) fail(400, 'El cliente ya no existe');
  let total = 0;
  const items = body.items.map((item, index) => {
    if (!item || typeof item !== 'object') fail(400, 'Partida inválida');
    const product = find('productos', number(item.id_producto, 'producto', true));
    if (!product) fail(400, 'El producto ya no existe');
    const cantidad = number(item.cantidad, 'cantidad', true);
    if (!cantidad) fail(400, 'La cantidad debe ser mayor a cero');
    const stockManaged = !isService(product);
    if (stockManaged && product.stock < cantidad) fail(409, 'Stock insuficiente para ' + product.nombre);
    if (stockManaged) update('productos', product.id, { ...product, stock: product.stock - cantidad });
    const precio = cents(product.precio);
    const subtotal = precio * cantidad;
    total += subtotal;
    if (!Number.isSafeInteger(total)) fail(400, 'El total excede el importe permitido');
    return { id_item: index + 1, id_producto: product.id, nombre: product.nombre, categoria: product.categoria,
      tipo: find('tipos', product.id_tipo)?.nombre || '', cantidad, precio: precio / 100, subtotal: subtotal / 100, stockManaged };
  });
  return insert('ventas', { id_cliente: clientId, cliente_nombre: client?.nombre || 'Sin cliente',
    id_empleado: employee.id, metodo_pago: body.metodo_pago, fecha: new Date().toISOString(),
    total: total / 100, estado: 'Registrada', items });
}

function isService(product) {
  return find('tipos', product.id_tipo)?.nombre.toLowerCase() === 'servicio';
}

function saleStatus(sale, estado) {
  if (!sale) fail(404, 'Venta no encontrada');
  if (sale.estado === estado) return sale;
  if (sale.estado === 'Cancelada' || !['Cancelada', 'Entregada'].includes(estado)) fail(409, 'Cambio de estado no permitido');
  if (estado === 'Cancelada') {
    for (const item of sale.items) {
      if (item.stockManaged) {
        const product = find('productos', item.id_producto);
        if (!product) fail(409, 'No se encontró un producto para devolver a inventario');
        update('productos', product.id, { ...product, stock: product.stock + item.cantidad });
      }
    }
  }
  const result = { ...sale, estado };
  update('ventas', sale.id_venta, result);
  return result;
}

function createOrder(body) {
  const provider = find('proveedores', number(body.id_proveedor, 'proveedor', true));
  if (!provider) fail(400, 'El proveedor ya no existe');
  if (!Array.isArray(body.productos) || !body.productos.length || body.productos.length > 100) fail(400, 'Agrega entre 1 y 100 insumos');
  const fechaEntrega = str(body.fechaEntrega, 'fecha de entrega', true);
  if (!Number.isFinite(Date.parse(fechaEntrega))) fail(400, 'Fecha de entrega inválida');
  const productos = body.productos.map((p, index) => {
    if (!p || typeof p !== 'object') fail(400, 'Insumo inválido');
    return { id: index + 1, nombre: str(p.nombre, 'insumo', true), unidad: str(p.unidad, 'unidad', true), costo: cents(p.costo) / 100 };
  });
  return insert('pedidos', { id_proveedor: provider.id, proveedor: provider.empresa, fechaEntrega, productos,
    fechaPedido: new Date().toISOString(), costoTotal: productos.reduce((sum, p) => sum + cents(p.costo), 0) / 100, estado: 'En tránsito' });
}

function dashboard() {
  const ventas = list('ventas');
  const productos = list('productos');
  const stockBajo = productos.filter(p => p.stock <= 5 && !isService(p)).sort((a, b) => a.stock - b.stock);
  return {
    totalVentas: ventas.reduce((sum, v) => sum + (v.estado === 'Cancelada' ? 0 : cents(v.total)), 0) / 100,
    cantidadVentas: ventas.length, cantidadProductos: productos.length, cantidadClientes: list('clientes').length,
    cantidadStockBajo: stockBajo.length, stockBajo: stockBajo.slice(0, 5), catalogo: productos.slice(0, 4), ventasRecientes: ventas.slice(0, 5),
  };
}

async function readBody(req) {
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) fail(415, 'Envía JSON');
  let raw = '';
  for await (const chunk of req.setEncoding('utf8')) {
    raw += chunk;
    if (raw.length > 128000) fail(413, 'Solicitud demasiado grande');
  }
  let body;
  try { body = JSON.parse(raw); } catch { fail(400, 'JSON inválido'); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'Se esperaba un objeto');
  return body;
}

const cookie = (token, age) => 'riblue=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age
  + (process.env.RIBLUE_SECURE_COOKIE === '1' ? '; Secure' : '');
const attempts = new Map();
function login(req, res, body) {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const key = req.socket.remoteAddress;
  const attempt = attempts.get(key) || { count: 0, until: now + 60000 };
  if (attempt.count >= 12) fail(429, 'Espera un minuto antes de volver a intentar');
  const user = db.prepare('SELECT * FROM empleados WHERE email = ? AND activo = 1').get(email(body.email, true));
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password || password.length > 500) fail(400, 'Revisa el campo contraseña');
  if (!user || !check(password, user.clave)) {
    attempt.count++;
    attempts.set(key, attempt);
    fail(401, 'Correo o contraseña incorrectos');
  }
  attempts.delete(key);
  const token = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM sesiones WHERE vence <= ?').run(now);
  db.prepare('INSERT INTO sesiones VALUES (?,?,?)').run(hash(token), user.id, now + 28800000);
  res.setHeader('Set-Cookie', cookie(token, 28800));
  return db.prepare('SELECT ' + publicEmployee + ' FROM empleados WHERE id = ?').get(user.id);
}

function employeeRoute(method, id, body, user) {
  if (user.rol !== 'Administrador') fail(403, 'Se requiere una cuenta de administrador');
  if (method === 'GET' && !id) return query('SELECT ' + publicEmployee + ' FROM empleados ORDER BY id');
  if (method !== 'POST' && method !== 'PUT') fail(405, 'Método no permitido');
  const previous = id && db.prepare('SELECT * FROM empleados WHERE id = ?').get(id);
  if (id && !previous) fail(404, 'Empleado no encontrado');
  const nombre = str(body.nombre, 'nombre', true);
  const address = email(body.email, true);
  const password = typeof body.password === 'string' ? body.password : '';
  if ((!previous && !password) || password.length > 500) fail(400, 'Revisa el campo contraseña');
  if (password && password.length < 12) fail(400, 'Usa al menos 12 caracteres en la contraseña');
  const rol = body.rol;
  if (!['Administrador', 'Empleado'].includes(rol)) fail(400, 'Rol inválido');
  const activo = body.activo === false || body.activo === 0 ? 0 : 1;
  if (id === user.id && (!activo || rol !== user.rol)) fail(409, 'Conserva activa tu cuenta de administrador');
  if (db.prepare('SELECT id FROM empleados WHERE email = ? AND id <> ?').get(address, id || 0)) fail(409, 'El correo ya está registrado');
  if (previous) {
    db.prepare('UPDATE empleados SET nombre=?, email=?, clave=?, rol=?, activo=? WHERE id=?')
      .run(nombre, address, password ? secret(password) : previous.clave, rol, activo, id);
    if (!activo || password) db.prepare('DELETE FROM sesiones WHERE empleado=?').run(id);
  } else {
    id = Number(db.prepare('INSERT INTO empleados(nombre,email,clave,rol,activo) VALUES (?,?,?,?,?)')
      .run(nombre, address, secret(password), rol, activo).lastInsertRowid);
  }
  return db.prepare('SELECT ' + publicEmployee + ' FROM empleados WHERE id = ?').get(id);
}

function resource(method, mod, id, body, user) {
  if (!Object.hasOwn(campos, mod)) fail(404, 'Ruta no encontrada');
  if (method === 'GET' && !id) return list(mod);
  if (method === 'POST' && !id) {
    const newId = mod === 'ventas' ? createSale(body, user) : mod === 'pedidos' ? createOrder(body) : insert(mod, catalogData(mod, body));
    return find(mod, newId);
  }
  if (!id) fail(405, 'Método no permitido');
  const previous = find(mod, id);
  if (!previous) fail(404, 'Registro no encontrado');
  if (mod === 'ventas' && method === 'PATCH') return saleStatus(previous, body.estado);
  if (mod === 'pedidos' && method === 'PATCH') {
    if (!['Recibido', 'Cancelado'].includes(body.estado) || (previous.estado !== 'En tránsito' && previous.estado !== body.estado))
      fail(409, 'Cambio de estado no permitido');
    update(mod, id, { ...previous, estado: body.estado });
    return find(mod, id);
  }
  if (['ventas', 'pedidos'].includes(mod)) fail(405, 'Método no permitido');
  if (method === 'PUT') {
    const data = catalogData(mod, body, id);
    if (mod === 'categorias' && data.nombre !== previous.nombre) {
      for (const p of list('productos').filter(p => p.id_categoria === id)) update('productos', p.id, { ...p, categoria: data.nombre });
    }
    update(mod, id, data);
    return find(mod, id);
  }
  if (method === 'DELETE') {
    if ((mod === 'categorias' && list('productos').some(p => p.id_categoria === id))
        || (mod === 'tipos' && list('productos').some(p => p.id_tipo === id))
        || (mod === 'productos' && list('ventas').some(v => v.items.some(p => p.id_producto === id)))
        || (mod === 'proveedores' && list('pedidos').some(p => p.id_proveedor === id))) {
      fail(409, 'El registro está asociado a otros movimientos');
    }
    db.prepare('DELETE FROM registros WHERE modulo=? AND id=?').run(mod, id);
    return { eliminado: true };
  }
  fail(405, 'Método no permitido');
}

export async function handleRequest(req, res) {
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(data));
  };
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const match = /^\/api\/([a-z]+)(?:\/(\d+))?$/.exec(path);
    if (!match) fail(404, 'Ruta no encontrada');
    const [, mod, rawId] = match;
    const id = rawId && Number(rawId);
    const method = req.method;
    if (method === 'GET' && path === '/api/salud') return send(200, { ok: true });
    if (method !== 'GET' && req.headers['sec-fetch-site'] === 'cross-site') fail(403, 'Origen no permitido');
    if (method === 'POST' && path === '/api/login') return send(200, login(req, res, await readBody(req)));
    const token = req.headers.cookie?.match(/(?:^|; *)riblue=([a-f0-9]{64})(?:;|$)/)?.[1];
    const user = token && db.prepare(`SELECT e.id, e.nombre, e.email, e.rol, e.activo FROM empleados e
      JOIN sesiones s ON s.empleado=e.id WHERE s.token=? AND s.vence>? AND e.activo=1`).get(hash(token), Date.now());
    if (!user) fail(401, 'Inicia sesión para continuar');
    if (method === 'GET' && path === '/api/sesion') return send(200, user);
    if (method === 'POST' && path === '/api/salir') {
      db.prepare('DELETE FROM sesiones WHERE token=?').run(hash(token));
      res.setHeader('Set-Cookie', cookie('', 0));
      return send(200, { ok: true });
    }
    if (method === 'GET' && path === '/api/dashboard') return send(200, transaction(dashboard));
    const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readBody(req) : null;
    const action = () => mod === 'empleados' ? employeeRoute(method, id, body, user) : resource(method, mod, id, body, user);
    return send(method === 'POST' ? 201 : 200, transaction(action));
  } catch (error) {
    if (!error.status) console.error(error);
    send(error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  http.createServer(handleRequest).listen(Number(process.env.RIBLUE_PORT || 3001), '127.0.0.1',
    () => console.log('API de Riblue lista'));
}
