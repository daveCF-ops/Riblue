import { useRecords } from './useRecords.js';

export default function useInventory() {
  const ingredients = useRecords('insumos');
  const products = useRecords('productos');
  const types = useRecords('tipos');
  const insumos = ingredients.rows.filter(item => item.activo).map(item => ({
    ...item, clave: 'insumo-' + item.id, tipo: 'Insumo', destino: { id_insumo: item.id },
  }));
  const venta = products.rows.filter(item => item.activo && types.rows.some(type =>
    type.activo && type.id === item.id_tipo && type.codigo !== 'servicio')).map(item => ({
    ...item, clave: 'producto-' + item.id, tipo: 'Producto de venta', unidad: 'pieza',
    existencia: item.stock, destino: { id_producto: item.id },
  }));
  return { ingredients, products, insumos, venta, articulos: [...insumos, ...venta],
    busy: ingredients.busy || products.busy || types.busy, error: ingredients.error || products.error || types.error };
}
