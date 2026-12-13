import test from 'node:test';
import assert from 'node:assert/strict';
import { diaMexico, filtrar, indicadores, prepararReporte, series } from '../src/reports/datos.js';

test('México, ingresos y PDF comparten el cálculo de ventas válidas', () => {
  const ventas = [
    { id_venta: 1, fecha: '2026-12-13T03:00:00Z', activo: 1, estado: 'Registrada', total: 400, items: [] },
    { id_venta: 2, fecha: '2026-12-13T03:00:00Z', activo: 1, estado: 'Cancelada', total: 999, items: [] },
    { id_venta: 3, fecha: '2026-12-13T03:00:00Z', activo: 0, estado: 'Registrada', total: 999, items: [] },
    { id_venta: 4, fecha: '2026-12-12T03:00:00Z', activo: 1, estado: 'Entregada', total: 300, items: [] },
  ];
  assert.equal(diaMexico(ventas[0].fecha), '2026-12-12');
  const filtros = { desde: '2026-12-12', hasta: '2026-12-12', grupo: 'mes' };
  const filas = filtrar('ventas', ventas, filtros);
  assert.deepEqual(filas.map(row => row.id_venta), [1,2,3]);
  assert.equal(indicadores('ventas',filas)[0][1],1);
  assert.match(prepararReporte('ventas',filas).total,/400/);
  const graficas = series('ventas', filas, ventas, filtros);
  assert.deepEqual(graficas[0].datos,[['2026-12',400]]);
  assert.deepEqual(graficas.at(-1).datos,[['Anterior',300],['Actual',400]]);
});

test('el inventario separa piezas y líquidos y los pedidos conservan cantidades enteras', () => {
  const articulos = [
    { nombre: 'Copa', unidad: 'pieza', tipo: 'Producto', existencia: 2 },
    { nombre: 'Jarabe', unidad: 'litro', tipo: 'Insumo', existencia: 1.25 },
  ];
  const graficas = series('inventario',articulos,articulos,{});
  assert.deepEqual(graficas.map(x => x.datos),[[['Copa',2]],[['Jarabe',1.25]]]);
  const pedidos = [{ activo: 1, estado: 'Recibido' }, { activo: 1, estado: 'Recibido' }];
  assert.deepEqual(series('pedidos',pedidos,pedidos,{})[0].datos,[['Recibido',2]]);
});
