// Utilidades de presentación; el backend es la fuente de datos.
export const modules = [['menu','Inicio'],['productos','Productos'],['categorias','Categorías'],['tipos','Tipos'],['clientes','Clientes'],['proveedores','Proveedores'],['ciudades','Ciudades'],['empleados','Empleados'],['roles','Roles'],['ventas','Ventas'],['pedidos','Pedidos'],['inventario','Inventario'],['reportes','Reportes']];
export const money = n => Number(n).toLocaleString('es-MX',{style:'currency',currency:'MXN'});
export const round = n => Math.round((n + Number.EPSILON)*100)/100;
export const uid = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const now = () => new Date().toISOString();
export const dateLabel = v => v ? new Date(v).toLocaleString('es-MX') : '—';
export const price = p => p.precioOferta !== '' && p.precioOferta != null ? Number(p.precioOferta) : Number(p.precioRegular);
export const nameOf = (db,table,id) => db[table].find(x=>x.id===id)?.nombre ?? '—';
