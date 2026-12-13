import { execute, one } from '../config/db.mjs';
import { records } from '../repositories/records.mjs';
import { fail, number, cents } from '../validations/datos.mjs';

const { find, insert, update } = records(execute);

export async function createSale(body, employee) {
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
export async function saleStatus(sale, estado) {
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
  const result = { ...sale, estado, ...(estado === 'Cancelada' && { fecha_cancelacion: new Date() }) };
  await update('ventas', sale.id_venta, result);
  return result;
}
