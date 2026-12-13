import { formatMoney } from '../utils/fields.js';

export const zona = 'America/Mexico_City';
const formatoDia = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: zona });
const formatoFecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: zona });
export const diaMexico = value => value && Number.isFinite(new Date(value).getTime()) ? formatoDia.format(new Date(value)) : '';
export const fechaMexico = value => diaMexico(value) ? formatoFecha.format(new Date(value)) : '—';
const centavos = value => Math.round(Number(value ?? 0) * 100);
export const operativa = row => Boolean(row.activo) && !['Cancelada', 'Cancelado'].includes(row.estado);
const textoEstado = row => row.activo ? 'Activo' : 'Inactivo';
const folio = id => '#' + String(id).padStart(3, '0');
const columna = (titulo, value, numero = false) => ({
  titulo, get: typeof value === 'function' ? value : row => row[value], numero,
});
const dinero = key => row => formatMoney(row[key]);
const comunes = {
  ventas: [columna('Folio', row => folio(row.id_venta)), columna('Fecha', row => fechaMexico(row.fecha)), columna('Cliente','cliente_nombre'), columna('Estado',row => row.activo ? row.estado : 'Inactiva · ' + row.estado), columna('Total MXN',dinero('total'),true)],
  pedidos: [columna('Folio', row => folio(row.id)), columna('Proveedor','proveedor'), columna('Entrega',row => fechaMexico(row.fechaEntrega)), columna('Estado',row => row.activo ? row.estado : 'Inactivo · ' + row.estado), columna('Costo MXN',dinero('costoTotal'),true)],
  productos: [columna('Producto','nombre'), columna('Categoría','categoria'), columna('Existencias','stock',true), columna('Estado',textoEstado), columna('Precio MXN',dinero('precio'),true)],
  clientes: [columna('Nombre',row => [row.nombre,row.apellido].filter(Boolean).join(' ')), columna('Empresa','empresa'), columna('Estado',textoEstado)],
  proveedores: [columna('Empresa','empresa'), columna('Ciudad','ciudad'), columna('Estado',textoEstado)],
  inventario: [columna('Artículo','nombre'), columna('Tipo','tipo'), columna('Categoría','categoria'), columna('Unidad','unidad'), columna('Existencias','existencia',true)],
  venta: [columna('Artículo','nombre'), columna('Cantidad','cantidad',true), columna('Precio MXN',dinero('precio'),true), columna('Subtotal MXN',dinero('subtotal'),true)],
  pedido: [columna('Artículo','nombre'), columna('Unidad','unidad'), columna('Pedido','cantidad',true), columna('Recibido','cantidad_recibida',true), columna('Costo MXN',dinero('costo'),true)],
};

export const reportes = {
  ventas: 'Ventas', venta: 'Detalle de venta', inventario: 'Inventario', productos: 'Productos', clientes: 'Clientes',
  proveedores: 'Proveedores', pedidos: 'Pedidos', pedido: 'Detalle de pedido',
};
const estados = {
  ventas: ['Registrada','Entregada','Cancelada','Inactivos'],
  pedidos: ['En tránsito','Recibido','Cancelado','Inactivos'],
  inventario: ['Sin existencias','Con existencias'],
};
export const opcionesEstado = tipo => estados[tipo] ?? ['Activos','Inactivos'];

const fechaClave = { ventas: 'fecha', pedidos: 'fechaEntrega' };

export function inventario({ productos = [], insumos = [], tipos = [] }) {
  const tiposConStock = new Set(tipos.filter(row => row.activo && row.codigo !== 'servicio').map(row => row.id));
  return [
    ...productos.filter(row => row.activo && tiposConStock.has(row.id_tipo)).map(row =>
      ({ ...row, clave: 'producto-' + row.id, tipo: 'Producto', unidad: 'pieza', existencia: row.stock ?? 0 })),
    ...insumos.filter(row => row.activo).map(row => ({ ...row, clave: 'insumo-' + row.id, tipo: 'Insumo' })),
  ];
}

export function filtrar(tipo, rows, filtros) {
  return rows.filter(row => {
    if (fechaClave[tipo] && (filtros.desde || filtros.hasta)) {
      const dia = diaMexico(row[fechaClave[tipo]]);
      if (!dia || (filtros.desde && dia < filtros.desde) || (filtros.hasta && dia > filtros.hasta)) return false;
    }
    if (tipo === 'inventario') {
      return (!filtros.articulo || row.tipo === filtros.articulo) &&
        (!filtros.clave || row.clave === filtros.clave) &&
        (!filtros.categoria || row.categoria === filtros.categoria) &&
        (!filtros.unidad || row.unidad === filtros.unidad) &&
        (!filtros.estado || (row.existencia <= 0 ? 'Sin existencias' : 'Con existencias') === filtros.estado);
    }
    if (!filtros.estado) return true;
    if (filtros.estado === 'Inactivos') return !row.activo;
    if (filtros.estado === 'Activos') return Boolean(row.activo);
    return row.estado === filtros.estado;
  });
}

function totalOperativo(tipo, filas) {
  return filas.filter(operativa).reduce((sum, row) => sum + centavos(tipo === 'ventas' ? row.total : row.costoTotal), 0) / 100;
}

export function indicadores(tipo, filas) {
  const count = test => filas.filter(test).length;
  if (tipo === 'ventas') {
    const validas = count(operativa);
    const total = totalOperativo(tipo, filas);
    return [['Ventas válidas', validas], ['Ingresos', formatMoney(total)],
      ['Promedio por venta', formatMoney(validas ? total / validas : 0)], ['Canceladas', count(row => row.estado === 'Cancelada')]];
  }
  if (tipo === 'pedidos') return [['Pedidos', filas.length], ...estados.pedidos.map(estado =>
    [estado, count(row => estado === 'Inactivos' ? !row.activo : row.activo && row.estado === estado)])];
  if (tipo === 'inventario') return [['Productos con inventario', count(row => row.tipo === 'Producto')],
    ['Insumos', count(row => row.tipo === 'Insumo')], ['Sin existencias', count(row => row.existencia <= 0)]];
  return [];
}

function clavePeriodo(dia, grupo) {
  if (grupo === 'año') return dia.slice(0,4);
  if (grupo === 'mes') return dia.slice(0,7);
  const date = new Date(dia + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0,10);
}

function sumar(filas, clave, valor) {
  const grupos = new Map();
  for (const fila of filas) {
    const nombre = clave(fila);
    if (nombre) grupos.set(nombre, (grupos.get(nombre) ?? 0) + valor(fila));
  }
  return [...grupos];
}

function categoriasVentas(items) {
  const cadaCategoria = sumar(items,row => row.categoria || 'Sin categoría',row => centavos(row.subtotal))
    .sort((a,b) => b[1] - a[1]);
  if (cadaCategoria.length > 9) {
    const restantes = cadaCategoria.splice(8);
    cadaCategoria.push(['Otras categorías (' + restantes.length + ')', restantes.reduce((n,[,importe]) => n + importe,0)]);
  }
  return cadaCategoria.map(([nombre,importe]) => [nombre,importe / 100]);
}

function anterior(desde, hasta) {
  const inicio = Date.parse(desde + 'T00:00:00Z');
  const fin = Date.parse(hasta + 'T00:00:00Z');
  const dia = 86400000;
  if (!desde || !hasta || fin < inicio || !Number.isFinite(inicio) || !Number.isFinite(fin)) return null;
  const iso = value => new Date(value).toISOString().slice(0,10);
  return { desde: iso(inicio - (fin - inicio + dia)), hasta: iso(inicio - dia) };
}

export function series(tipo, filas, origen, filtros) {
  if (tipo === 'ventas') {
    const ventas = filas.filter(operativa);
    const items = ventas.flatMap(row => row.items);
    const periodo = sumar(ventas, row => {
      const dia = diaMexico(row.fecha);
      return dia && clavePeriodo(dia,filtros.grupo);
    }, row => centavos(row.total)).sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => [k,v / 100]);
    const resultados = [
      { titulo: 'Ingresos por ' + filtros.grupo, clase: 'line', datos: periodo, dinero: true },
      { titulo: 'Productos más vendidos', clase: 'horizontal', datos: sumar(items,row => row.nombre,row => Number(row.cantidad)).sort((a,b) => b[1] - a[1]).slice(0,10) },
      { titulo: 'Ventas por categoría', clase: 'doughnut', dinero: true, datos: categoriasVentas(items) },
    ];
    const previo = anterior(filtros.desde,filtros.hasta);
    if (previo) {
      const actuales = totalOperativo(tipo,filas);
      const previos = totalOperativo(tipo,filtrar(tipo,origen,{...filtros,...previo}));
      resultados.push({ titulo: 'Comparación de periodos', clase: 'bar', dinero: true,
        datos: [['Anterior',previos],['Actual',actuales]], nota: 'Diferencia: ' + formatMoney(actuales - previos) });
    }
    return resultados;
  }
  if (tipo === 'pedidos') return [{ titulo: 'Pedidos por estado', clase: 'doughnut',
    datos: sumar(filas,row => row.activo ? row.estado : 'Inactivo · ' + row.estado,() => 1) }];
  if (tipo === 'inventario') {
    const grupos = Object.groupBy(filas, row => row.tipo + ' · ' + row.unidad);
    return Object.entries(grupos).map(([unidad,rows]) => ({ titulo: unidad, clase: 'horizontal',
      decimales: unidad.startsWith('Insumo'), datos: [...rows].sort((a,b) => b.existencia - a.existencia).slice(0,10).map(row => [row.nombre,row.existencia]) }));
  }
  return [];
}

export function prepararReporte(tipo, filas, detalle, filtros) {
  const columns = comunes[tipo];
  const campos = columns.map(({ titulo }) => titulo);
  const registros = filas.map(row => columns.map(({ get }) => String(get(row) ?? '—')));
  const contexto = detalle?.id_venta ? ['Folio ' + folio(detalle.id_venta), fechaMexico(detalle.fecha), detalle.cliente_nombre, detalle.empleado, detalle.estado, detalle.metodo_pago] :
    detalle?.id ? ['Folio ' + detalle.id, detalle.proveedor, fechaMexico(detalle.fechaEntrega), detalle.estado] : [];
  const total = detalle?.total ?? detalle?.costoTotal ?? (fechaClave[tipo] ? totalOperativo(tipo, filas) : null);
  const etiquetaTotal = detalle ? 'Total histórico' : tipo === 'ventas' ? 'Ingresos' : 'Costo de pedidos vigentes';
  return { titulo: reportes[tipo], campos, registros, alineados: columns.map(({ numero }) => numero),
    contexto: contexto.filter(Boolean).join(' · '), filtros, total: total == null ? null : etiquetaTotal + ' · ' + formatMoney(total) };
}
