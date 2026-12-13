import { execute, one } from '../config/db.mjs';
import { records } from '../repositories/records.mjs';
import { fail, number } from '../validations/datos.mjs';

export function inventoryController({ number, fail, find, isService, execute, one }) {
  function stockQuantity(value, product, allowZero = false) {
    const quantity = number(value, 'la cantidad', product);
    if ((!allowZero && quantity === 0) || Number(quantity.toFixed(3)) !== quantity) {
      fail(400, 'Revisa la cantidad. Los insumos admiten hasta tres decimales');
    }
    return quantity;
  }

  async function inventoryItem(line) {
    if (!line || typeof line !== 'object' || Boolean(line.id_insumo) === Boolean(line.id_producto)) {
      fail(400, 'Vincula cada partida con un insumo o producto de venta');
    }
    const product = Boolean(line.id_producto);
    const id = number(line.id_producto || line.id_insumo, 'el artículo', true);
    const item = await find(product ? 'productos' : 'insumos', id);
    if (!item?.activo || (product && await isService(item))) fail(409, 'Selecciona un artículo activo con existencias');
    return { id, product, nombre: item.nombre, unidad: product ? 'pieza' : item.unidad };
  }

  async function changeStock({ id, product, nombre }, delta) {
    const [table, pk, stock] = product ? ['productos', 'id_producto', 'stock_actual'] : ['insumos', 'id_insumo', 'existencia'];
    const result = await execute(
      `UPDATE ${table} SET ${stock} = COALESCE(${stock}, 0) + ? WHERE ${pk} = ? AND COALESCE(${stock}, 0) + ? BETWEEN 0 AND 100000000`,
      delta, id, delta);
    if (!result.affectedRows) fail(409, 'Revisa la existencia disponible de ' + nombre);
  }

  async function receiveOrder(order, lines) {
    if (!Array.isArray(lines) || !order.productos.length || lines.length !== order.productos.length) {
      fail(400, 'Captura la cantidad recibida de cada partida');
    }
    const amounts = new Map(lines.map(line => [line?.id, line?.cantidad]));
    if (amounts.size !== order.productos.length || !order.productos.every(line => amounts.has(line.id))) {
      fail(400, 'El pedido cambió. Vuelve a abrir la recepción');
    }
    if (!order.productos.every(line => Boolean(line.id_insumo) !== Boolean(line.id_producto) && line.cantidad > 0)) {
      fail(409, 'Edita el pedido y completa el artículo y la cantidad pedida en cada partida antes de recibirlo');
    }
    let received = false;
    for (const line of order.productos) {
      const item = await inventoryItem(line);
      const amount = stockQuantity(amounts.get(line.id), item.product, true);
      if (amount > 0) {
        await changeStock(item, amount);
        received = true;
      }
      await execute('UPDATE detalle_pedido SET cantidad_recibida=? WHERE id_detalle=?', amount, line.id);
    }
    if (!received) fail(400, 'Registra al menos una cantidad recibida mayor que cero');
  }

  async function registerProduction(body, user) {
    if (user.rol !== 'Administrador') fail(403, 'Se requiere una cuenta de administrador');
    if (!/^[a-f0-9-]{36}$/.test(body.referencia ?? '')) fail(400, 'Referencia de elaboración inválida');
    if (await one('SELECT 1 FROM elaboraciones WHERE referencia=?', body.referencia)) return { registrado: true };
    if (!Array.isArray(body.insumos) || !body.insumos.length || body.insumos.length > 100) {
      fail(400, 'Agrega entre 1 y 100 insumos utilizados');
    }
    const output = await inventoryItem(body.resultado);
    const quantity = stockQuantity(body.resultado.cantidad, output.product);
    for (const line of body.insumos) {
      const input = await inventoryItem({ id_insumo: line?.id_insumo });
      if (!output.product && input.id === output.id) fail(400, 'Elige un insumo de salida distinto de los utilizados');
      await changeStock(input, -stockQuantity(line.cantidad, false));
    }
    await changeStock(output, quantity);
    await execute('INSERT INTO elaboraciones (referencia) VALUES (?)', body.referencia);
    return { registrado: true };
  }

  return { stockQuantity, inventoryItem, receiveOrder, registerProduction };
}

const { find } = records(execute);
async function isService(product) {
  return (await find('tipos', product.id_tipo))?.codigo === 'servicio';
}

export const { stockQuantity, inventoryItem, receiveOrder, registerProduction } = inventoryController({ number, fail, find, isService, execute, one });
