const labels = new Map([
  ['fisico', 'Productos físicos'],
  ['servicio', 'Servicios'],
  ['kit', 'Kits'],
]);

export function productTypeLabel(type) {
  return labels.get(type.codigo) ?? type.nombre;
}
