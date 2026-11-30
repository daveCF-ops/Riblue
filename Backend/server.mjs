import http from 'node:http';
import { AsyncLocalStorage } from 'node:async_hooks';
import { initializeSchema, pool } from './mysql.mjs';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const connections = new AsyncLocalStorage();
const execute = async (sql, ...values) => {
  const [result] = await (connections.getStore() || pool).execute(sql, values);
  return result;
};
const one = async (sql, ...values) => (await execute(sql, ...values))[0];
await initializeSchema();

const campos = {
  clientes: ['id_cliente', 'nombre', 'apellido', 'email', 'telefono', 'empresa'],
  categorias: ['id_categoria', 'nombre', 'descripcion'],
  tipos: ['id', 'nombre', 'descripcion'],
  productos: ['id', 'nombre', 'categoria', 'precio', 'stock', 'id_tipo'],
  proveedores: ['id', 'empresa', 'contacto', 'telefono', 'email', 'ciudad'],
  pedidos: ['id'],
  ventas: ['id_venta'],
};
const query = execute;
const unpack = (mod, row) => ({
  ...(typeof row.datos === 'string' ? JSON.parse(row.datos) : row.datos), [campos[mod][0]]: row.id,
});
const list = async mod => (await query('SELECT id, datos FROM registros WHERE modulo = ? ORDER BY id DESC', mod))
  .map(row => unpack(mod, row));
const find = async (mod, id) => {
  if (!id) return undefined;
  const row = await one('SELECT id, datos FROM registros WHERE modulo = ? AND id = ?', mod, id);
  return row && unpack(mod, row);
};
const insert = async (mod, data) => (await execute('INSERT INTO registros(modulo, datos) VALUES (?,?)',
  mod, JSON.stringify(data))).insertId;
const update = (mod, id, data) => execute('UPDATE registros SET datos = ? WHERE modulo = ? AND id = ?',
  JSON.stringify(data), mod, id);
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
  if (result && (result.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result))) fail(400, 'Correo inválido');
  return result;
};
const transaction = async action => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('SELECT id FROM escritura WHERE id = 1 FOR UPDATE');
    const result = await connections.run(connection, action);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

await transaction(async () => {
  if (await one('SELECT 1 FROM empleados LIMIT 1')) return;
  const password = process.env.RIBLUE_ADMIN_PASSWORD;
  if (!password || password.length < 12 || password.length > 500) throw new Error('Define RIBLUE_ADMIN_PASSWORD con entre 12 y 500 caracteres.');
  await execute('INSERT INTO empleados(nombre,email,clave,rol) VALUES (?,?,?,?)',
    'ADMINISTRADOR', email(process.env.RIBLUE_ADMIN_EMAIL || 'admin@riblue.local', true), secret(password), 'Administrador');
});

const name = (value, field, required = false) => str(value, field, required).replace(/\s+/g, ' ').toUpperCase();
const phone = value => {
  const input = str(value, 'teléfono', true);
  if (!/^(?:[0-9]{10}|[0-9]{3}-[0-9]{3}-[0-9]{4})$/.test(input)) fail(400, 'El teléfono debe tener exactamente 10 dígitos');
  return input.replaceAll('-', '').replace(/^([0-9]{3})([0-9]{3})([0-9]{4})$/, '$1-$2-$3');
};

async function catalogData(mod, body, id) {
  const data = Object.fromEntries(campos[mod].slice(1).map(key =>
    [key, str(body[key], key, key === 'nombre' || (mod === 'proveedores' && key === 'empresa'))]));
  for (const key of ['nombre', 'apellido', 'empresa', 'contacto', 'categoria', 'ciudad']) {
    if (key in data) data[key] = name(body[key], key, ['nombre', 'apellido'].includes(key) || (key === 'empresa' && mod === 'proveedores'));
  }
  if (mod === 'clientes') data.email = email(body.email, true);
  if (mod === 'proveedores') data.email = email(body.email);
  if ('telefono' in data) data.telefono = phone(body.telefono);
  if (['categorias', 'tipos'].includes(mod) && (await list(mod)).some(row =>
    row[campos[mod][0]] !== id && row.nombre.toLowerCase() === data.nombre.toLowerCase())) {
    fail(409, 'El nombre ya está registrado');
  }
  if (mod === 'productos') {
    data.precio = cents(body.precio) / 100;
    data.stock = number(body.stock, 'existencias', true);
    const category = (await list('categorias')).find(row => row.nombre.toUpperCase() === data.categoria);
    if (!category) fail(400, 'Selecciona una categoría registrada');
    data.id_categoria = category.id_categoria;
    data.id_tipo = body.id_tipo ? number(body.id_tipo, 'tipo', true) : null;
    if (data.id_tipo && !(await find('tipos', data.id_tipo))) fail(400, 'El tipo ya no existe');
  }
  return data;
}

async function createSale(body, employee) {
  if (!['Efectivo', 'Tarjeta', 'Transferencia'].includes(body.metodo_pago)) fail(400, 'Selecciona un método de pago');
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 100) fail(400, 'Agrega entre 1 y 100 partidas');
  const clientId = body.id_cliente ? number(body.id_cliente, 'cliente', true) : null;
  const client = clientId && await find('clientes', clientId);
  if (clientId && !client) fail(400, 'El cliente ya no existe');
  let total = 0;
  const items = [];
  for (const [index, item] of body.items.entries()) {
    if (!item || typeof item !== 'object') fail(400, 'Partida inválida');
    const product = await find('productos', number(item.id_producto, 'producto', true));
    if (!product) fail(400, 'El producto ya no existe');
    const cantidad = number(item.cantidad, 'cantidad', true);
    if (!cantidad) fail(400, 'La cantidad debe ser mayor a cero');
    const stockManaged = !(await isService(product));
    if (stockManaged && product.stock < cantidad) fail(409, 'Stock insuficiente para ' + product.nombre);
    if (stockManaged) await update('productos', product.id, { ...product, stock: product.stock - cantidad });
    const precio = cents(product.precio);
    const subtotal = precio * cantidad;
    total += subtotal;
    if (!Number.isSafeInteger(total)) fail(400, 'El total excede el importe permitido');
    items.push({ id_item: index + 1, id_producto: product.id, nombre: product.nombre, categoria: product.categoria,
      tipo: (await find('tipos', product.id_tipo))?.nombre || '', cantidad, precio: precio / 100, subtotal: subtotal / 100, stockManaged });
  }
  return insert('ventas', { id_cliente: clientId, cliente_nombre: client ? [client.nombre, client.apellido].filter(Boolean).join(' ') : 'Sin cliente',
    id_empleado: employee.id, metodo_pago: body.metodo_pago, fecha: new Date().toISOString(),
    total: total / 100, estado: 'Registrada', items });
}

async function isService(product) {
  return (await find('tipos', product.id_tipo))?.nombre.toLowerCase() === 'servicio';
}

async function saleStatus(sale, estado) {
  if (!sale) fail(404, 'Venta no encontrada');
  if (sale.estado === estado) return sale;
  if (sale.estado === 'Cancelada' || !['Cancelada', 'Entregada'].includes(estado)) fail(409, 'Cambio de estado no permitido');
  if (estado === 'Cancelada') {
    for (const item of sale.items) {
      if (item.stockManaged) {
        const product = await find('productos', item.id_producto);
        if (!product) fail(409, 'No se encontró un producto para devolver a inventario');
        await update('productos', product.id, { ...product, stock: product.stock + item.cantidad });
      }
    }
  }
  const result = { ...sale, estado };
  await update('ventas', sale.id_venta, result);
  return result;
}

async function createOrder(body) {
  const provider = await find('proveedores', number(body.id_proveedor, 'proveedor', true));
  if (!provider) fail(400, 'El proveedor ya no existe');
  if (!Array.isArray(body.productos) || !body.productos.length || body.productos.length > 100) fail(400, 'Agrega entre 1 y 100 insumos');
  const fechaEntrega = str(body.fechaEntrega, 'fecha de entrega', true);
  const deliveryDate = new Date(fechaEntrega);
  if (!Number.isFinite(deliveryDate.getTime()) || deliveryDate.toISOString() !== fechaEntrega) fail(400, 'Fecha de entrega inválida');
  const productos = body.productos.map((p, index) => {
    if (!p || typeof p !== 'object') fail(400, 'Insumo inválido');
    return { id: index + 1, nombre: name(p.nombre, 'insumo', true), unidad: str(p.unidad, 'unidad', true), costo: cents(p.costo) / 100 };
  });
  return insert('pedidos', { id_proveedor: provider.id, proveedor: provider.empresa, fechaEntrega, productos,
    fechaPedido: new Date().toISOString(), costoTotal: productos.reduce((sum, p) => sum + cents(p.costo), 0) / 100, estado: 'En tránsito' });
}

async function dashboard() {
  const ventas = await list('ventas');
  const productos = await list('productos');
  const tipos = new Set((await list('tipos')).filter(t => t.nombre.toLowerCase() === 'servicio').map(t => t.id));
  const stockBajo = productos.filter(p => p.stock <= 5 && !tipos.has(p.id_tipo)).sort((a, b) => a.stock - b.stock);
  return {
    totalVentas: ventas.reduce((sum, v) => sum + (v.estado === 'Cancelada' ? 0 : cents(v.total)), 0) / 100,
    cantidadVentas: ventas.length, cantidadProductos: productos.length, cantidadClientes: (await list('clientes')).length,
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
async function login(req, res, body) {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const key = req.socket.remoteAddress;
  const attempt = attempts.get(key) || { count: 0, until: now + 60000 };
  if (attempt.count >= 12) fail(429, 'Espera un minuto antes de volver a intentar');
  const user = await one('SELECT * FROM empleados WHERE email = ? AND activo = 1', email(body.email, true));
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password || password.length > 500) fail(400, 'Revisa el campo contraseña');
  if (!user || !check(password, user.clave)) {
    attempt.count++;
    attempts.set(key, attempt);
    fail(401, 'Correo o contraseña incorrectos');
  }
  attempts.delete(key);
  const token = randomBytes(32).toString('hex');
  await execute('DELETE FROM sesiones WHERE vence <= ?', now);
  await execute('INSERT INTO sesiones VALUES (?,?,?)', hash(token), user.id, now + 28800000);
  res.setHeader('Set-Cookie', cookie(token, 28800));
  return one('SELECT ' + publicEmployee + ' FROM empleados WHERE id = ?', user.id);
}

async function employeeRoute(method, id, body, user) {
  if (user.rol !== 'Administrador') fail(403, 'Se requiere una cuenta de administrador');
  if (method === 'GET' && !id) return query('SELECT ' + publicEmployee + ' FROM empleados ORDER BY id');
  if ((method !== 'POST' || id) && (method !== 'PUT' || !id)) fail(405, 'Método no permitido');
  const previous = id && await one('SELECT * FROM empleados WHERE id = ?', id);
  if (id && !previous) fail(404, 'Empleado no encontrado');
  const nombre = name(body.nombre, 'nombre', true);
  const address = email(body.email, true);
  const password = typeof body.password === 'string' ? body.password : '';
  if ((!previous && !password) || password.length > 500) fail(400, 'Revisa el campo contraseña');
  if (password && password.length < 12) fail(400, 'Usa al menos 12 caracteres en la contraseña');
  const rol = body.rol;
  if (!['Administrador', 'Empleado'].includes(rol)) fail(400, 'Rol inválido');
  const activo = body.activo === false || body.activo === 0 ? 0 : 1;
  if (id === user.id && (!activo || rol !== user.rol)) fail(409, 'Conserva activa tu cuenta de administrador');
  if (await one('SELECT id FROM empleados WHERE email = ? AND id <> ?', address, id || 0)) fail(409, 'El correo ya está registrado');
  if (previous) {
    await execute('UPDATE empleados SET nombre=?, email=?, clave=?, rol=?, activo=? WHERE id=?',
      nombre, address, password ? secret(password) : previous.clave, rol, activo, id);
    if (!activo || password) await execute('DELETE FROM sesiones WHERE empleado=?', id);
  } else {
    id = (await execute('INSERT INTO empleados(nombre,email,clave,rol,activo) VALUES (?,?,?,?,?)',
      nombre, address, secret(password), rol, activo)).insertId;
  }
  return one('SELECT ' + publicEmployee + ' FROM empleados WHERE id = ?', id);
}

const approvalAttempts = new Map();
async function approveDeletion(user, body) {
  const address = email(body.adminEmail, true);
  const password = typeof body.adminPassword === 'string' ? body.adminPassword : '';
  if (!password || password.length > 500) fail(400, 'Ingresa la contraseña del administrador');
  const now = Date.now();
  for (const [id, item] of approvalAttempts) if (item.until <= now) approvalAttempts.delete(id);
  const attempt = approvalAttempts.get(user.id) || { count: 0, until: now + 60000 };
  if (attempt.count >= 5) fail(429, 'Espera un minuto antes de volver a solicitar autorización');
  const admin = await one("SELECT clave FROM empleados WHERE email = ? AND rol = 'Administrador' AND activo = 1", address);
  if (!admin || !check(password, admin.clave)) {
    attempt.count++;
    approvalAttempts.set(user.id, attempt);
    fail(403, 'Las credenciales del administrador son incorrectas');
  }
  approvalAttempts.delete(user.id);
}

async function resource(method, mod, id, body, user) {
  if (!Object.hasOwn(campos, mod)) fail(404, 'Ruta no encontrada');
  if (method === 'GET' && !id) return list(mod);
  if (user.rol !== 'Administrador') {
    const canCreate = method === 'POST' && !id && ['clientes', 'ventas'].includes(mod);
    const canDeliver = method === 'PATCH' && id && mod === 'ventas' && body.estado === 'Entregada';
    const approval = id && ((method === 'DELETE' && ['clientes', 'ventas'].includes(mod))
      || (method === 'PATCH' && mod === 'ventas' && body.estado === 'Cancelada'));
    if (approval) await approveDeletion(user, body);
    else if (!canCreate && !canDeliver) fail(403, 'Tu cuenta no tiene permiso para esta acción');
  }
  if (method === 'POST' && !id) {
    const newId = mod === 'ventas' ? await createSale(body, user) : mod === 'pedidos' ? await createOrder(body)
      : await insert(mod, await catalogData(mod, body));
    return find(mod, newId);
  }
  if (!id) fail(405, 'Método no permitido');
  const previous = await find(mod, id);
  if (!previous) fail(404, 'Registro no encontrado');
  if (mod === 'ventas' && method === 'PATCH') return saleStatus(previous, body.estado);
  if (mod === 'pedidos' && method === 'PATCH') {
    if (!['Recibido', 'Cancelado'].includes(body.estado) || (previous.estado !== 'En tránsito' && previous.estado !== body.estado))
      fail(409, 'Cambio de estado no permitido');
    await update(mod, id, { ...previous, estado: body.estado });
    return find(mod, id);
  }
  if (mod === 'ventas' && method === 'DELETE') {
    await saleStatus(previous, 'Cancelada');
    await execute('DELETE FROM registros WHERE modulo=? AND id=?', mod, id);
    return { eliminado: true };
  }
  if (['ventas', 'pedidos'].includes(mod)) fail(405, 'Método no permitido');
  if (method === 'PUT') {
    const data = await catalogData(mod, body, id);
    if (mod === 'categorias' && data.nombre !== previous.nombre) {
      for (const p of (await list('productos')).filter(p => p.id_categoria === id)) await update('productos', p.id, { ...p, categoria: data.nombre });
    }
    await update(mod, id, data);
    return find(mod, id);
  }
  if (method === 'DELETE') {
    if ((mod === 'categorias' && (await list('productos')).some(p => p.id_categoria === id))
        || (mod === 'tipos' && (await list('productos')).some(p => p.id_tipo === id))
        || (mod === 'productos' && (await list('ventas')).some(v => v.items.some(p => p.id_producto === id)))
        || (mod === 'proveedores' && (await list('pedidos')).some(p => p.id_proveedor === id))) {
      fail(409, 'El registro está asociado a otros movimientos');
    }
    await execute('DELETE FROM registros WHERE modulo=? AND id=?', mod, id);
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
    if (method === 'POST' && path === '/api/login') return send(200, await login(req, res, await readBody(req)));
    const token = req.headers.cookie?.match(/(?:^|; *)riblue=([a-f0-9]{64})(?:;|$)/)?.[1];
    const user = token && await one(`SELECT e.id, e.nombre, e.email, e.rol, e.activo FROM empleados e
      JOIN sesiones s ON s.empleado=e.id WHERE s.token=? AND s.vence>? AND e.activo=1`, hash(token), Date.now());
    if (!user) fail(401, 'Inicia sesión para continuar');
    if (method === 'GET' && path === '/api/sesion') return send(200, user);
    if (method === 'POST' && path === '/api/salir') {
      await execute('DELETE FROM sesiones WHERE token=?', hash(token));
      res.setHeader('Set-Cookie', cookie('', 0));
      return send(200, { ok: true });
    }
    if (method === 'GET' && path === '/api/dashboard') return send(200, await transaction(dashboard));
    if (rawId && (!Number.isSafeInteger(id) || id < 1)) fail(400, 'Identificador inválido');
    const body = ['POST', 'PUT', 'PATCH'].includes(method) || (method === 'DELETE' && req.headers['content-type'])
      ? await readBody(req) : {};
    const action = () => mod === 'empleados' ? employeeRoute(method, id, body, user) : resource(method, mod, id, body, user);
    return send(method === 'POST' ? 201 : 200, await transaction(action));
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return send(409, { error: 'El registro ya existe' });
    if (!error.status) console.error(error);
    send(error.status || 500, { error: error.status ? error.message : 'Error interno del servidor' });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  http.createServer(handleRequest).listen(Number(process.env.RIBLUE_PORT || 3001), '127.0.0.1',
    () => console.log('API de Riblue lista'));
}
