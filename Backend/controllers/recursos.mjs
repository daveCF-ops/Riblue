import { execute, one } from '../config/db.mjs';
import { records, fechaBaja } from '../repositories/records.mjs';
import { stockQuantity, receiveOrder, registerProduction } from '../services/inventario.mjs';
import { createSale, saleStatus } from '../services/ventas.mjs';
import { orderData } from '../services/pedidos.mjs';
import { check } from '../services/credenciales.mjs';
import { verificarFactor } from '../services/segundo-factor.mjs';
import { fail, str, number, cents, email, name, phone } from '../validations/datos.mjs';

const campos = {
  clientes: ['id_cliente', 'nombre', 'apellido', 'email', 'telefono', 'empresa'],
  categorias: ['id_categoria', 'nombre', 'descripcion'],
  tipos: ['id', 'nombre', 'descripcion'],
  insumos: ['id', 'nombre', 'unidad'],
  productos: ['id', 'nombre', 'categoria', 'precio', 'stock', 'id_tipo'],
  proveedores: ['id', 'empresa', 'contacto', 'telefono', 'email', 'ciudad'],
  pedidos: ['id'],
  ventas: ['id_venta'],
};
const { list, find, insert, update } = records(execute);
async function catalogData(mod, body, id) {
  const data = Object.fromEntries(campos[mod].slice(1).map(key =>
    [key, str(body[key], key, key === 'nombre' || (mod === 'proveedores' && key === 'empresa'))]));
  for (const key of ['nombre', 'apellido', 'empresa', 'contacto', 'categoria', 'ciudad']) {
    if (key in data) data[key] = name(body[key], key, ['nombre', 'apellido'].includes(key) || (key === 'empresa' && mod === 'proveedores'));
  }
  if (mod === 'clientes') {
    data.email = email(body.email, true);
    const anterior = id && await find(mod, id);
    if (data.email !== anterior?.email && await one('SELECT 1 FROM clientes WHERE email=? AND id_cliente<>? LIMIT 1', data.email, id || 0)) {
      fail(409, 'El correo ya está registrado para otro cliente');
    }
    if (id === undefined) data.fecha_registro = new Date();
  }
  if (mod === 'proveedores') data.email = email(body.email) || null;
  for (const key of ['empresa', 'ciudad', 'descripcion']) {
    if (data[key] === '') data[key] = null;
  }
  if ('telefono' in data) data.telefono = phone(body.telefono);
  if (['categorias', 'tipos'].includes(mod) && (await list(mod)).some(row =>
    row[campos[mod][0]] !== id && (mod !== 'tipos' || row.activo) &&
    row.nombre?.toLowerCase() === data.nombre.toLowerCase())) {
    fail(409, 'El nombre ya está registrado');
  }
  if (mod === 'productos') {
    data.precio = cents(body.precio) / 100;

    const category = await find('categorias', number(body.id_categoria, 'la categoría', true));
    if (!category?.activo) fail(400, 'Selecciona una categoría registrada');
    data.id_categoria = category.id_categoria;
    data.id_tipo = body.id_tipo ? number(body.id_tipo, 'tipo', true) : null;
    const type = await find('tipos', data.id_tipo);
    if (!type?.activo) fail(400, 'Selecciona un tipo de producto activo');
    data.stock = type.codigo === 'servicio' ? 0 : number(body.stock, 'existencias', true);
  }
  return data;
}

const catalogosConBaja = new Set(['clientes', 'categorias', 'tipos', 'productos', 'proveedores']);

const approvalAttempts = new Map();
async function approveDeletion(user, body) {
  const address = email(body.adminEmail, true);
  const password = typeof body.adminPassword === 'string' ? body.adminPassword : '';
  if (!password || password.length > 500) fail(400, 'Ingresa la contraseña del administrador');
  const now = Date.now();
  for (const [id, item] of approvalAttempts) if (item.until <= now) approvalAttempts.delete(id);
  const attempt = approvalAttempts.get(user.id) || { count: 0, until: now + 60000 };
  if (attempt.count >= 5) fail(429, 'Espera un minuto antes de volver a solicitar autorización');
  const admin = await one(`SELECT c.id,c.clave,s.secreto FROM cuentas c LEFT JOIN seguridad_usuarios s ON s.empleado=c.id
    WHERE c.email=? AND c.rol='Administrador' AND c.activo=1`, address);
  if (!admin || !check(password, admin.clave)) {
    attempt.count++;
    approvalAttempts.set(user.id, attempt);
    fail(403, 'Las credenciales del administrador son incorrectas');
  }
  if (admin.secreto) {
    if (!body.adminCodigo) fail(422, 'Ingresa el código de verificación del administrador');
    if (!await verificarFactor(admin.id, body.adminCodigo)) {
      attempt.count++;
      approvalAttempts.set(user.id, attempt);
      fail(403, 'El código de verificación del administrador es inválido o ya fue utilizado');
    }
  }
  approvalAttempts.delete(user.id);
}

async function resource(method, mod, id, body, user) {
  if (mod === 'elaboraciones' && method === 'POST' && !id) return registerProduction(body, user);
  if (!Object.hasOwn(campos, mod)) fail(404, 'Ruta no encontrada');
  if (method === 'GET' && !id) {
    const rows = await list(mod);
    if (user.rol === 'Administrador') return rows;
    const categories = mod === 'productos' ? new Set((await list('categorias')).filter(row => row.activo).map(row => row.id_categoria)) : null;
    return rows.filter(row => row.activo && (!categories || categories.has(row.id_categoria)));
  }
  if (user.rol !== 'Administrador') {
    const canCreate = method === 'POST' && !id && ['clientes', 'ventas'].includes(mod);
    const canDeliver = method === 'PATCH' && id && mod === 'ventas' && body.estado === 'Entregada';
    const approval = id && ((method === 'DELETE' && ['clientes', 'ventas'].includes(mod))
      || (method === 'PATCH' && mod === 'ventas' && body.estado === 'Cancelada'));
    if (approval) await approveDeletion(user, body);
    else if (!canCreate && !canDeliver) fail(403, 'Tu cuenta no tiene permiso para esta acción');
  }
  if (mod === 'insumos') {
    if (method !== 'POST' || id) fail(405, 'Método no permitido');
    const nombre = name(body.nombre, 'nombre', true);
    const unidad = str(body.unidad, 'unidad', true);
    if (nombre.length > 191 || unidad.length > 50) fail(400, 'Revisa el nombre y la unidad del insumo');
    return find(mod, await insert(mod, { nombre, unidad, existencia: stockQuantity(body.existencia ?? 0, false, true) }));
  }
  if (method === 'POST' && !id) {
    const newId = mod === 'ventas' ? await createSale(body, user) : mod === 'pedidos'
      ? await insert(mod, { ...await orderData(body), fechaPedido: new Date().toISOString(), estado: 'En tránsito' })
      : await insert(mod, await catalogData(mod, body));
    return find(mod, newId);
  }
  if (!id) fail(405, 'Método no permitido');
  const previous = await find(mod, id);
  if (!previous) fail(404, 'Registro no encontrado');
  if (mod === 'tipos' && method === 'PATCH' && body.activo === true) {
    const repetido = (await list('tipos')).some(row => row.id !== id && row.activo &&
      row.nombre?.toLowerCase() === previous.nombre?.toLowerCase());
    if (repetido) fail(409, 'Ya existe un tipo activo con el mismo nombre');
    await update(mod, id, { activo: 1, ...(catalogosConBaja.has(mod) && { fecha_baja: null }) });
    return find(mod, id);
  }
  if (mod === 'tipos' && !previous.activo) fail(404, 'Registro no encontrado');
  if (mod === 'tipos' && method === 'PATCH') {
    if (!['arriba', 'abajo'].includes(body.direccion)) fail(400, 'Selecciona una dirección válida');
    const types = (await list('tipos')).filter(row => row.activo);
    const index = types.findIndex(row => row.id === id);
    const next = index + (body.direccion === 'arriba' ? -1 : 1);
    if (next < 0 || next >= types.length) fail(409, 'El tipo ya está en el extremo de la lista');
    [types[index], types[next]] = [types[next], types[index]];
    for (const [position, type] of types.entries()) {
      if (type.orden !== position) await update(mod, type.id, { orden: position });
    }
    return find(mod, id);
  }
  if (method === 'DELETE') {
    if (mod === 'tipos' && await one('SELECT 1 FROM productos WHERE id_tipo = ? LIMIT 1', id)) {
      fail(409, 'Reasigna los productos asociados antes de eliminar este tipo');
    }
    if (mod === 'ventas' && previous.activo) await saleStatus(previous, 'Cancelada');
    await update(mod, id, { activo: 0, ...(catalogosConBaja.has(mod) && { fecha_baja: fechaBaja(previous, false) }) });
    return { eliminado: true };
  }
  if (method === 'PATCH' && user.rol === 'Administrador' && body.activo === true) {
    if (mod === 'ventas') fail(409, 'Las ventas dadas de baja conservan su cancelación');
    if (mod === 'productos' && !(await find('categorias', previous.id_categoria))?.activo)
      fail(409, 'Activa primero la categoría');
    if (mod === 'productos' && !(await find('tipos', previous.id_tipo))?.activo)
      fail(409, 'Activa primero el tipo de producto');
    await update(mod, id, { activo: 1, ...(catalogosConBaja.has(mod) && { fecha_baja: null }) });
    return find(mod, id);
  }
  if (mod === 'ventas' && method === 'PATCH' && previous.activo) return saleStatus(previous, body.estado);
  if (mod === 'pedidos' && method === 'PATCH' && previous.activo) {
    if (!['Recibido', 'Cancelado'].includes(body.estado) || (previous.estado !== 'En tránsito' && previous.estado !== body.estado))
      fail(409, 'Cambio de estado no permitido');
    if (previous.estado === body.estado) return previous;
    if (body.estado === 'Recibido') await receiveOrder(previous, body.partidas);
    await update(mod, id, { estado: body.estado });
    return find(mod, id);
  }
  if (mod === 'pedidos' && method === 'PUT') {
    if (!previous.activo || previous.estado !== 'En tránsito') fail(409, 'Solo puedes editar pedidos activos en tránsito');
    await update(mod, id, await orderData(body));
    return find(mod, id);
  }
  if (method === 'PUT' && !['ventas', 'pedidos'].includes(mod)) {
    const data = await catalogData(mod, body, id);
    await update(mod, id, data);
    return find(mod, id);
  }
  fail(405, 'Método no permitido');
}

export { resource };
