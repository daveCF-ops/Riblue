import { execute } from '../config/db.mjs';
import { records } from '../repositories/records.mjs';
import { stockQuantity, inventoryItem } from './inventario.mjs';
import { fail, str, number, cents } from '../validations/datos.mjs';

const { find } = records(execute);

export async function orderData(body) {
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
