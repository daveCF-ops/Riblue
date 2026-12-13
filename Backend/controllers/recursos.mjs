import { execute, one } from '../config/db.mjs';
import { records } from '../repositories/records.mjs';
import { inventoryController } from '../services/inventario.mjs';
import { secret, check, publicEmployee } from '../services/sesiones.mjs';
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

async function createSale(body, employee) {
  const referencia = body.referencia;
  if (referencia !== undefined) {
    if (typeof referencia !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(referencia)) {
      fail(400, 'Referencia de venta inválida');
    }
    const repetida = await one('SELECT id_venta FROM referencias_venta WHERE id_empleado=? AND referencia=?', employee.id, referencia);
    if (repetida) return repetida.id_venta;
  }
  if (!['Efectivo', 'Tarjeta', 'Transferencia'].includes(body.metodo_pago)) fail(400, 'Selecciona un método de pago');
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 100) fail(400, 'Agrega entre 1 y 100 partidas');
  const clientId = body.id_cliente ? number(body.id_cliente, 'cliente', true) : null;
  const client = clientId && await find('clientes', clientId);
  if (clientId && !client?.activo) fail(400, 'El cliente ya no existe');
  let total = 0;
  const items = [];
  for (const [index, item] of body.items.entries()) {
    if (!item || typeof item !== 'object') fail(400, 'Partida inválida');
    const product = await one(`SELECT p.id_producto id, p.nombre, p.precio_regular precio, p.stock_actual stock,
      c.nombre categoria, t.nombre tipo, t.codigo FROM productos p
      JOIN categorias c ON c.id_categoria=p.id_categoria AND c.activo=1
      JOIN tipo_producto t ON t.id_Tipo=p.id_tipo AND t.activo=1
      WHERE p.id_producto=? AND p.activo=1`, number(item.id_producto, 'producto', true));
    if (!product) fail(400, 'El producto no está disponible');
    const cantidad = number(item.cantidad, 'cantidad', true);
    if (!cantidad) fail(400, 'La cantidad debe ser mayor a cero');
    const stockManaged = product.codigo !== 'servicio';
    if (stockManaged && (product.stock ?? 0) < cantidad) fail(409, 'Stock insuficiente para ' + product.nombre);
    if (stockManaged) await update('productos', product.id, { stock: product.stock - cantidad });
    const precio = cents(product.precio);
    const subtotal = precio * cantidad;
    total += subtotal;
    if (!Number.isSafeInteger(total)) fail(400, 'El total excede el importe permitido');
    items.push({ id_item: index + 1, id_producto: product.id, nombre: product.nombre, categoria: product.categoria,
      tipo: product.tipo, cantidad, precio: precio / 100, subtotal: subtotal / 100, stockManaged });
  }
  const id = await insert('ventas', { id_cliente: clientId, cliente_nombre: client ? [client.nombre, client.apellido].filter(Boolean).join(' ') : 'Sin cliente',
    id_empleado: employee.id, metodo_pago: body.metodo_pago, fecha: new Date().toISOString(),
    total: total / 100, estado: 'Registrada', items });
  if (referencia) await execute('INSERT INTO referencias_venta (id_empleado,referencia,id_venta) VALUES (?,?,?)', employee.id, referencia, id);
  return id;
}

async function isService(product) {
  return (await find('tipos', product.id_tipo))?.codigo === 'servicio';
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
        await update('productos', product.id, { stock: (product.stock ?? 0) + item.cantidad });
      }
    }
  }
  const result = { ...sale, estado };
  await update('ventas', sale.id_venta, result);
  return result;
}

const { stockQuantity, inventoryItem, receiveOrder, registerProduction } = inventoryController({ number, fail, find, isService, execute, one });

async function orderData(body) {
  const provider = await find('proveedores', number(body.id_proveedor, 'proveedor', true));
  if (!provider?.activo) fail(400, 'El proveedor ya no existe');
  if (!Array.isArray(body.productos) || !body.productos.length || body.productos.length > 100) fail(400, 'Agrega entre 1 y 100 insumos');
  const fechaEntrega = str(body.fechaEntrega, 'fecha de entrega', true);
  const deliveryDate = new Date(fechaEntrega);
  if (!/^[1-9]\d{3}-/.test(fechaEntrega) || !Number.isFinite(deliveryDate.getTime()) ||
    deliveryDate.toISOString() !== fechaEntrega) fail(400, 'Fecha de entrega inválida');
  const productos = [];
  for (const line of body.productos) {
    const item = await inventoryItem(line);
    productos.push({
      [item.product ? 'id_producto' : 'id_insumo']: item.id,
      nombre: item.nombre, unidad: item.unidad,
      cantidad: stockQuantity(line.cantidad, item.product), costo: cents(line.costo) / 100,
    });
  }
  return { id_proveedor: provider.id, proveedor: provider.empresa, fechaEntrega, productos,
    costoTotal: productos.reduce((sum, p) => sum + cents(p.costo), 0) / 100 };
}

async function dashboard() {
  const ventas = (await list('ventas')).filter(row => row.activo);
  const categorias = new Set((await list('categorias')).filter(row => row.activo).map(row => row.id_categoria));
  const productos = (await list('productos')).filter(row => row.activo && categorias.has(row.id_categoria));
  const tipos = new Set((await list('tipos')).filter(t => t.codigo === 'servicio').map(t => t.id));
  const stockBajo = productos.filter(p => p.stock <= 5 && !tipos.has(p.id_tipo)).sort((a, b) => a.stock - b.stock);
  return {
    totalVentas: ventas.reduce((sum, v) => sum + (v.estado === 'Cancelada' ? 0 : cents(v.total)), 0) / 100,
    cantidadVentas: ventas.length, cantidadProductos: productos.length, cantidadClientes: (await list('clientes')).filter(row => row.activo).length,
    cantidadStockBajo: stockBajo.length, stockBajo: stockBajo.slice(0, 5), catalogo: productos.slice(0, 4), ventasRecientes: ventas.slice(0, 5),
  };
}

async function employeeRoute(method, id, body, user) {
  if (user.rol !== 'Administrador') fail(403, 'Se requiere una cuenta de administrador');
  if (method === 'GET' && !id) return execute('SELECT ' + publicEmployee + ' FROM cuentas ORDER BY id');
  if (method === 'DELETE' || method === 'PATCH') {
    const previous = await one('SELECT * FROM cuentas WHERE id = ?', id ?? null);
    if (!previous) fail(404, 'Empleado no encontrado');
    const activo = method === 'PATCH' && body.activo === true ? 1 : 0;
    if (method === 'PATCH' && !activo) fail(400, 'Usa la baja para desactivar al empleado');
    if (id === user.id && !activo) fail(409, 'Conserva activa tu cuenta de administrador');
    await execute('UPDATE empleados SET activo=?, estado=? WHERE id_empleado=?', activo, activo, id);
    if (!activo) await execute('DELETE FROM sesiones WHERE empleado=?', id);
    return one('SELECT ' + publicEmployee + ' FROM cuentas WHERE id = ?', id);
  }
  if ((method !== 'POST' || id) && (method !== 'PUT' || !id)) fail(405, 'Método no permitido');
  const previous = id && await one('SELECT * FROM cuentas WHERE id = ?', id);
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
  if (await one('SELECT id FROM cuentas WHERE email = ? AND id <> ?', address, id || 0)) fail(409, 'El correo ya está registrado');
  const role = await one('SELECT id_rol FROM roles WHERE nombre=?', rol);
  if (previous) {
    await execute('UPDATE empleados SET nombre=?, id_rol=?, activo=?, estado=? WHERE id_empleado=?',
      nombre, role.id_rol, activo, activo, id);
    await execute('UPDATE usuarios SET email=?, clave=? WHERE id_empleado=?',
      address, password ? secret(password) : previous.clave, id);
    if (!activo || password || rol !== previous.rol || address !== previous.email) {
      await execute('DELETE FROM sesiones WHERE empleado=?', id);
      await execute('DELETE FROM restablecimientos WHERE empleado=?', id);
    }
  } else {
    id = (await execute('INSERT INTO empleados (nombre,id_rol,activo,estado) VALUES (?,?,?,?)', nombre, role.id_rol, activo, activo)).insertId;
    await execute('INSERT INTO usuarios (id_empleado,email,clave) VALUES (?,?,?)', id, address, secret(password));
  }
  return one('SELECT ' + publicEmployee + ' FROM cuentas WHERE id = ?', id);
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
    await update(mod, id, { activo: 1 });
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
    await update(mod, id, { activo: 0 });
    return { eliminado: true };
  }
  if (method === 'PATCH' && user.rol === 'Administrador' && body.activo === true) {
    if (mod === 'ventas') fail(409, 'Las ventas dadas de baja conservan su cancelación');
    if (mod === 'productos' && !(await find('categorias', previous.id_categoria))?.activo)
      fail(409, 'Activa primero la categoría');
    await update(mod, id, { activo: 1 });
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

export { dashboard, employeeRoute, resource };
