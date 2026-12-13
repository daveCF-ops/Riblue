import { api } from '../api/client.js';
import { formatMoney } from '../utils/fields.js';
import { filtrar, indicadores, inventario, prepararReporte, series } from './datos.js';

export const opcionesGeneral = [
  ['resumen', 'Resumen ejecutivo'], ['ventas', 'Ventas'], ['ingresos', 'Ingresos efectivos'],
  ['canceladas', 'Ventas canceladas'], ['vendidos', 'Productos más vendidos'], ['pedidos', 'Pedidos'],
  ['recepcion', 'Pedidos recibidos y pendientes'], ['inventario', 'Inventario actual'], ['insumos', 'Insumos'],
  ['productos', 'Productos'], ['categorias', 'Categorías'], ['clientes', 'Clientes'], ['proveedores', 'Proveedores'],
  ['indicadores', 'Indicadores'], ['graficas', 'Gráficas'],
];

export async function general({ secciones }, filtros) {
  const seleccion = new Set(secciones);
  const necesita = (...claves) => claves.some(clave => seleccion.has(clave));
  const fuentes = new Set();
  if (necesita('resumen', 'ventas', 'ingresos', 'canceladas', 'vendidos', 'indicadores', 'graficas')) fuentes.add('ventas');
  if (necesita('resumen', 'pedidos', 'recepcion', 'indicadores', 'graficas')) fuentes.add('pedidos');
  if (necesita('inventario', 'insumos', 'indicadores', 'graficas')) {
    for (const fuente of ['insumos', 'productos', 'tipos']) fuentes.add(fuente);
  }
  for (const fuente of ['productos', 'categorias', 'clientes', 'proveedores']) if (seleccion.has(fuente)) fuentes.add(fuente);
  const datos = Object.fromEntries(await Promise.all([...fuentes].map(async clave => [clave, await api(clave)])));
  const periodo = filtros.desde || filtros.hasta
    ? 'Periodo ' + (filtros.desde || 'sin inicio') + ' a ' + (filtros.hasta || 'sin límite')
    : 'Periodo completo';
  const fechas = { desde: filtros.desde, hasta: filtros.hasta, grupo: filtros.grupo || 'mes' };
  const ventas = filtrar('ventas', datos.ventas ?? [], fechas);
  const pedidos = filtrar('pedidos', datos.pedidos ?? [], fechas);
  const existencias = datos.insumos ? inventario(datos) : [];
  const efectivas = ventas.filter(row => row.activo && row.estado !== 'Cancelada');
  const canceladas = ventas.filter(row => row.estado === 'Cancelada');
  const ingresos = formatMoney(efectivas.reduce((total, row) => total + Math.round(row.total * 100), 0) / 100);
  const recepcion = pedidos.filter(row => row.activo && row.estado !== 'Cancelado');
  const notaStock = 'Existencias actuales al generar el documento.';
  const etiquetas = new Map(opcionesGeneral);
  function tabla(clave, campos, registros, contexto) {
    return { titulo: etiquetas.get(clave), campos, registros, contexto, alineados: [] };
  }
  const reportes = {
    resumen: () => tabla('resumen', ['Indicador', 'Resultado'], [
      ['Ventas efectivas', efectivas.length], ['Ingresos efectivos', ingresos],
      ['Ventas canceladas', canceladas.length], ['Pedidos recibidos', recepcion.filter(p => p.estado === 'Recibido').length],
      ['Pedidos pendientes', recepcion.filter(p => p.estado !== 'Recibido').length],
    ], periodo),
    ventas: () => prepararReporte('ventas', ventas, null, periodo),
    ingresos: () => ({ ...prepararReporte('ventas', efectivas, null, periodo), titulo: etiquetas.get('ingresos'), total: ingresos }),
    canceladas: () => ({ ...prepararReporte('ventas', canceladas, null, periodo), titulo: etiquetas.get('canceladas') }),
    vendidos: () => {
      const conteo = new Map();
      for (const { items } of efectivas) for (const item of items) {
        const id = item.id_producto ?? item.nombre;
        const anterior = conteo.get(id);
        conteo.set(id, [anterior?.[0] ?? item.nombre, (anterior?.[1] ?? 0) + item.cantidad]);
      }
      return tabla('vendidos', ['Producto', 'Unidades vendidas'], [...conteo.values()].sort((a,b) => b[1] - a[1]), periodo);
    },
    pedidos: () => prepararReporte('pedidos', pedidos, null, periodo),
    recepcion: () => ({ ...prepararReporte('pedidos', recepcion, null, periodo), titulo: etiquetas.get('recepcion') }),
    inventario: () => prepararReporte('inventario', existencias, null, notaStock),
    insumos: () => tabla('insumos', ['Folio', 'Insumo', 'Unidad', 'Existencia', 'Estado'],
      datos.insumos.map(row => [folio(row.id), row.nombre, row.unidad, row.existencia, row.activo ? 'Activo' : 'Inactivo']), notaStock),
    productos: () => prepararReporte('productos', datos.productos),
    categorias: () => tabla('categorias', ['Folio', 'Categoría', 'Productos asociados', 'Estado'],
      datos.categorias.map(row => [folio(row.id_categoria), row.nombre, row.productos_asociados, row.activo ? 'Activo' : 'Inactivo'])),
    clientes: () => tabla('clientes', ['Folio', 'Estado'],
      datos.clientes.map(row => [folio(row.id_cliente), row.activo ? 'Activo' : 'Inactivo'])),
    proveedores: () => tabla('proveedores', ['Folio', 'Empresa', 'Estado'],
      datos.proveedores.map(row => [folio(row.id), row.empresa, row.activo ? 'Activo' : 'Inactivo'])),
    indicadores: () => tabla('indicadores', ['Área', 'Indicador', 'Valor'], [
      ...indicadores('ventas', ventas).map(row => ['Ventas', ...row]),
      ...indicadores('pedidos', pedidos).map(row => ['Pedidos', ...row]),
      ...indicadores('inventario', existencias).map(row => ['Inventario actual', ...row]),
    ], periodo),
    graficas: () => ({ ...tabla('graficas', [], [], periodo + ' · ' + notaStock), incluirTabla: false,
      graficas: [['ventas', ventas], ['pedidos', pedidos], ['inventario', existencias]].flatMap(([clave, filas]) =>
        series(clave, filas, filas, fechas)).filter(serie => serie.datos.some(([, valor]) => valor > 0)).map(serie => {
        const mayor = Math.max(...serie.datos.map(([, valor]) => valor));
        return { titulo: serie.titulo, proporcion: 1, valores: serie.datos.slice(0, 12).map(([nombre, valor]) => [
          nombre, serie.dinero ? formatMoney(valor) : new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 }).format(valor), valor / mayor,
        ]) };
      }),
    }),
  };
  return { titulo: 'Informe general completo', filtros: periodo,
    secciones: opcionesGeneral.filter(([clave]) => seleccion.has(clave)).map(([clave]) => reportes[clave]()) };
}

const folio = id => '#' + String(id).padStart(3, '0');
