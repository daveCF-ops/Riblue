import { execute } from '../config/db.mjs';
import { records } from '../repositories/records.mjs';
import { cents } from '../validations/datos.mjs';

const { list } = records(execute);

export async function dashboard() {
  const ventas = (await list('ventas')).filter(row => row.activo);
  const categorias = new Set((await list('categorias')).filter(row => row.activo).map(row => row.id_categoria));
  const productos = (await list('productos')).filter(row => row.activo && categorias.has(row.id_categoria));
  const tipos = new Map((await list('tipos')).map(t => [t.id, t]));
  const stockBajo = productos.filter(p => p.stock <= 5 && tipos.get(p.id_tipo)?.codigo !== 'servicio').sort((a, b) => a.stock - b.stock);
  return {
    totalVentas: ventas.reduce((sum, v) => sum + (v.estado === 'Cancelada' ? 0 : cents(v.total)), 0) / 100,
    cantidadVentas: ventas.filter(row => row.estado !== 'Cancelada').length, cantidadProductos: productos.length, cantidadClientes: (await list('clientes')).filter(row => row.activo).length,
    cantidadStockBajo: stockBajo.length, stockBajo: stockBajo.slice(0, 5), catalogo: productos.slice(0, 4).map(p => ({ ...p, tipo_nombre: tipos.get(p.id_tipo)?.nombre })), ventasRecientes: ventas.slice(0, 5),
  };
}
