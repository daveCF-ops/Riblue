const tables = {
  clientes: ['clientes', 'id_cliente', { nombre: 'nombre', apellido: 'apellido', email: 'email', telefono: 'telefono', empresa: 'empresa', fecha_registro: 'fecha_registro' }],
  categorias: ['categorias', 'id_categoria', { nombre: 'nombre', descripcion: 'descripcion' }],
  tipos: ['tipo_producto', 'id_Tipo', { nombre: 'nombre', descripcion: 'descripcion', codigo: 'codigo', orden: 'orden' }],
  productos: ['productos', 'id_producto', { nombre: 'nombre', id_categoria: 'id_categoria', id_tipo: 'id_tipo', precio: 'precio_regular', stock: 'stock_actual' }],
  proveedores: ['proveedores', 'id_proveedor', { empresa: 'nombre_comercial', contacto: 'contacto_vendedor', telefono: 'telefono', email: 'email', ciudad: 'ciudad' }],
  insumos: ['insumos', 'id_insumo', { nombre: 'nombre', unidad: 'unidad', existencia: 'existencia' }],
  pedidos: ['pedidos', 'id_pedido', { id_proveedor: 'id_proveedor', proveedor: 'proveedor', fechaEntrega: 'fecha_entrega', fechaPedido: 'fecha_pedido', costoTotal: 'costo_total', estado: 'estado' }],
  ventas: ['ventas', 'id_venta', { id_cliente: 'id_cliente', id_empleado: 'id_empleado', cliente_nombre: 'cliente_nombre', metodo_pago: 'tipo_pago', fecha: 'fecha', total: 'total', estado: 'estado_venta', fecha_cancelacion: 'fecha_cancelacion' }],
};

const publicId = mod => ({ clientes: 'id_cliente', categorias: 'id_categoria', ventas: 'id_venta' })[mod] || 'id';
const money = new Set(['precio', 'total', 'costoTotal']);
const dates = new Set(['fecha', 'fechaEntrega', 'fechaPedido', 'fecha_registro', 'fecha_baja', 'fecha_cancelacion']);
const dbValue = (key, value) => dates.has(key) && value ? new Date(value) : value;

export function records(execute) {
  async function load(mod, id) {
    const [table, pk, fields] = tables[mod];
    const order = mod === 'tipos' ? 'orden IS NULL, orden, id_Tipo' : pk + ' DESC';
    const select = mod === 'productos'
      ? 'SELECT t.*, c.nombre AS categoria FROM productos t LEFT JOIN categorias c USING (id_categoria)'
      : mod === 'categorias' ? 'SELECT t.*, (SELECT COUNT(*) FROM productos p WHERE p.id_categoria=t.id_categoria) AS productos_asociados FROM categorias t'
      : mod === 'ventas' ? 'SELECT t.*, e.nombre AS empleado FROM ventas t LEFT JOIN empleados e USING (id_empleado)' : `SELECT t.* FROM ${table} t`;
    const rows = await execute(`${select}${id ? ' WHERE t.' + pk + '=?' : ''} ORDER BY ${order}`, ...(id ? [id] : []));
    const child = mod === 'ventas' ? 'detalle_venta' : mod === 'pedidos' ? 'detalle_pedido' : null;
    const children = child && rows.length
      ? await execute(`SELECT * FROM ${child}${id ? ' WHERE ' + pk + '=?' : ''} ORDER BY id_detalle`, ...(id ? [id] : [])) : [];
    const grouped = new Map();
    for (const line of children) {
      if (!grouped.has(line[pk])) grouped.set(line[pk], []);
      grouped.get(line[pk]).push(mod === 'ventas' ? {
        id_item: line.id_detalle, id_producto: line.id_producto, nombre: line.nombre, categoria: line.categoria,
        tipo: line.tipo, cantidad: line.cantidad, precio: Number(line.precio_unitario), subtotal: Number(line.subtotal),
        stockManaged: Boolean(line.stock_gestionado),
      } : {
        id: line.id_detalle, nombre: line.nombre, unidad: line.unidad, costo: Number(line.costo),
        id_insumo: line.id_insumo, id_producto: line.id_producto,
        cantidad: line.cantidad == null ? null : Number(line.cantidad),
        cantidad_recibida: line.cantidad_recibida == null ? null : Number(line.cantidad_recibida),
      });
    }
    return rows.map(row => {
      const data = { [publicId(mod)]: row[pk], activo: row.activo };
      if ('fecha_baja' in row) data.fecha_baja = row.fecha_baja?.toISOString() ?? null;
      for (const [key, col] of Object.entries(fields)) {
        const value = row[col];
        data[key] = money.has(key) || key === 'existencia' ? Number(value) : dates.has(key) && value ? new Date(value).toISOString() : value;
      }
      if (mod === 'productos') data.categoria = row.categoria || '';
      if (mod === 'categorias') data.productos_asociados = Number(row.productos_asociados);
      if (mod === 'ventas') data.empleado = row.empleado;
      if (child) data[mod === 'ventas' ? 'items' : 'productos'] = grouped.get(row[pk]) || [];
      return data;
    });
  }

  function columns(mod, data) {
    return Object.entries({ ...tables[mod][2], activo: 'activo', fecha_baja: 'fecha_baja' })
      .filter(([key]) => Object.hasOwn(data, key)).map(([key, col]) => [col, dbValue(key, data[key]) ?? null]);
  }
  async function insertOrderItems(id, items) {
    for (const item of items) {
      await execute('INSERT INTO detalle_pedido (id_pedido,nombre,unidad,costo,id_insumo,id_producto,cantidad) VALUES (?,?,?,?,?,?,?)',
        id, item.nombre, item.unidad, item.costo, item.id_insumo ?? null, item.id_producto ?? null, item.cantidad ?? null);
    }
  }
  async function insert(mod, data, id) {
    const [table, pk] = tables[mod];
    const cols = columns(mod, data);
    if (id !== undefined) cols.unshift([pk, id]);
    const result = await execute(`INSERT INTO ${table} (${cols.map(([col]) => col).join(',')}) VALUES (${cols.map(() => '?').join(',')})`, ...cols.map(([, value]) => value));
    const key = id ?? result.insertId;
    for (const item of data.items || []) {
      await execute('INSERT INTO detalle_venta (id_venta,id_producto,nombre,categoria,tipo,cantidad,precio_unitario,subtotal,stock_gestionado) VALUES (?,?,?,?,?,?,?,?,?)',
        key, item.id_producto ?? null, item.nombre, item.categoria, item.tipo, item.cantidad, item.precio, item.subtotal, item.stockManaged ? 1 : 0);
    }
    if (data.productos) await insertOrderItems(key, data.productos);
    return key;
  }
  async function update(mod, id, data) {
    const [table, pk] = tables[mod];
    const cols = columns(mod, data);
    if (!cols.length) return;
    await execute(`UPDATE ${table} SET ${cols.map(([col]) => col + '=?').join(',')} WHERE ${pk}=?`, ...cols.map(([, value]) => value), id);
    if (mod === 'pedidos' && data.productos) {
      await execute('DELETE FROM detalle_pedido WHERE id_pedido=?', id);
      await insertOrderItems(id, data.productos);
    }
  }
  return { list: mod => load(mod), find: async (mod, id) => id ? (await load(mod, id))[0] : undefined, insert, update };
}

export function fechaBaja(previous, activo) {
  if (activo) return null;
  return previous && !previous.activo ? previous.fecha_baja ?? null : new Date();
}
