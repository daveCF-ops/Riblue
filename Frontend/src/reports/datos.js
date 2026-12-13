import { formatMoney } from '../utils/fields.js';

const fecha = value => value ? new Date(value).toLocaleString('es-MX') : '—';
const columna = (titulo, value) => [titulo, typeof value === 'function' ? value : row => row[value]];
const dinero = key => row => formatMoney(row[key]);
const comunes = {
  ventas: [columna('Folio', 'id_venta'), columna('Fecha', row => fecha(row.fecha)), columna('Cliente', 'cliente_nombre'), columna('Estado', 'estado'), columna('Total', dinero('total'))],
  pedidos: [columna('Folio', 'id'), columna('Proveedor', 'proveedor'), columna('Entrega', row => fecha(row.fechaEntrega)), columna('Estado', 'estado'), columna('Total', dinero('costoTotal'))],
  productos: [columna('Producto','nombre'),columna('Categoría','categoria'),columna('Existencia','stock'),columna('Precio',dinero('precio'))],
  clientes: [columna('Nombre',row => row.nombre + ' ' + row.apellido),columna('Empresa','empresa'),columna('Estado',row => row.activo ? 'Activo' : 'Inactivo')],
  proveedores: [columna('Empresa','empresa'),columna('Ciudad','ciudad'),columna('Estado',row => row.activo ? 'Activo' : 'Inactivo')],
  inventario: [columna('Artículo','nombre'),columna('Tipo','tipo'),columna('Unidad','unidad'),columna('Existencia','existencia')],
  venta: [columna('Artículo','nombre'),columna('Cantidad','cantidad'),columna('Precio',dinero('precio')),columna('Subtotal',dinero('subtotal'))],
  pedido: [columna('Artículo','nombre'),columna('Unidad','unidad'),columna('Pedido','cantidad'),columna('Recibido','cantidad_recibida'),columna('Costo',dinero('costo'))],
};

export const reportes = {
  ventas: 'Ventas', venta: 'Detalle de venta', inventario: 'Inventario', productos: 'Productos', clientes: 'Clientes',
  proveedores: 'Proveedores', pedidos: 'Pedidos', pedido: 'Detalle de pedido',
};

export function prepararReporte(tipo, filas, detalle, filtros) {
  const columns = comunes[tipo];
  const campos = columns.map(([nombre]) => nombre);
  const registros = filas.map(row => columns.map(([, get]) => String(get(row) ?? '—')));
  const contexto = detalle?.id_venta ? ['Folio ' + detalle.id_venta, fecha(detalle.fecha), detalle.cliente_nombre, detalle.estado, detalle.metodo_pago] :
    detalle?.id ? ['Folio ' + detalle.id, detalle.proveedor, fecha(detalle.fechaEntrega), detalle.estado] : [];
  const total = detalle?.total ?? detalle?.costoTotal ??
    (tipo === 'ventas' || tipo === 'pedidos' ? filas.reduce((acc, row) => acc + Math.round(Number(row.total ?? row.costoTotal) * 100), 0) / 100 : null);
  return { titulo: reportes[tipo], campos, registros, contexto: contexto.filter(Boolean).join(' · '),
    filtros, total: total == null ? null : formatMoney(total) };
}
