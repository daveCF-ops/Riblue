import { pool } from '../../config/db.mjs';
import { initializeSchema } from '../preparar.mjs';
import { records } from '../../repositories/records.mjs';

const [mode, source] = process.argv.slice(2);
if (!source || !['mysql', 'sqlite'].includes(mode)) throw new Error('Indica mysql <base anterior> o sqlite <archivo>.');
const target = process.env.MYSQL_DATABASE || 'riblue_app';
if (mode === 'mysql' && (!/^[a-zA-Z0-9_]+$/.test(source) || source.toLowerCase() === target.toLowerCase())) {
  throw new Error('Usa un nombre de base válido y distinto del destino.');
}
const upper = value => typeof value === 'string' ? value.trim().toUpperCase() : value;
const phone = value => typeof value === 'string' && /^[0-9]{10}$/.test(value)
  ? value.replace(/^(.{3})(.{3})(.{4})$/, '$1-$2-$3') : value;
let connection;
let sqlite;
try {
  if (mode === 'sqlite') {
    const { DatabaseSync } = await import('node:sqlite');
    sqlite = new DatabaseSync(source, { readOnly: true });
    sqlite.exec('BEGIN');
  }
  await initializeSchema();
  connection = await pool.getConnection();
  const run = async (sql, ...params) => (await connection.execute(sql, params))[0];
  const read = (table, order) => sqlite ? sqlite.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).all()
    : run(`SELECT * FROM \`${source}\`.${table} ORDER BY ${order}`);
  await connection.beginTransaction();
  await run('SELECT id FROM escritura WHERE id=1 FOR UPDATE');
  const [count] = await run(`SELECT (SELECT COUNT(*) FROM empleados)+(SELECT COUNT(*) FROM clientes)+
    (SELECT COUNT(*) FROM productos)+(SELECT COUNT(*) FROM categorias)+(SELECT COUNT(*) FROM proveedores)+
    (SELECT COUNT(*) FROM ventas)+(SELECT COUNT(*) FROM pedidos)+(SELECT COUNT(*) FROM insumos) AS total`);
  if (Number(count.total)) throw new Error('El destino debe estar vacío. Ejecuta la migración antes de iniciar el backend actualizado.');
  const employees = await read('empleados', 'id');
  const oldRows = await read('registros', 'id');
  const decoded = oldRows.map(({ id, modulo, datos }) => ({ id, mod: modulo, data: typeof datos === 'string' ? JSON.parse(datos) : datos }));
  for (const row of employees) {
    await run('INSERT INTO empleados (id_empleado,nombre,id_rol,activo,estado) VALUES (?,?,?,?,?)',
      row.id, upper(row.nombre), row.rol === 'Administrador' ? 1 : 2, row.activo, row.activo);
    await run('INSERT INTO usuarios (id_empleado,email,clave) VALUES (?,?,?)', row.id, row.email, row.clave);
  }
  const types = new Map((await run('SELECT id_Tipo,codigo FROM tipo_producto')).map(row => [row.codigo, row.id_Tipo]));
  const oldTypes = new Map(decoded.filter(row => row.mod === 'tipos').map(({ id, data }) => {
    const name = upper(data.nombre);
    const code = name?.includes('SERVICIO') ? 'servicio' : name?.includes('KIT') ? 'kit' : 'fisico';
    return [id, types.get(code)];
  }));
  const categoryNames = new Map(decoded.filter(row => row.mod === 'categorias').map(row => [upper(row.data.nombre), row.id]));
  const hasId = (mod, id) => decoded.some(row => row.mod === mod && row.id === id);
  const { insert } = records(run);
  for (const module of ['categorias', 'clientes', 'proveedores', 'productos', 'pedidos', 'ventas']) {
    for (const { id, data } of decoded.filter(row => row.mod === module)) {
      for (const field of ['nombre', 'apellido', 'empresa', 'contacto', 'ciudad', 'cliente_nombre', 'proveedor']) {
        if (Object.hasOwn(data, field)) data[field] = upper(data[field]);
      }
      if (Object.hasOwn(data, 'telefono')) data.telefono = phone(data.telefono);
      if (module === 'productos') {
        data.id_tipo = oldTypes.get(data.id_tipo) || types.get('fisico');
        data.id_categoria = hasId('categorias', data.id_categoria) ? data.id_categoria : categoryNames.get(upper(data.categoria)) ?? null;
      }
      if (module === 'ventas' && !hasId('clientes', data.id_cliente)) data.id_cliente = null;
      await insert(module, data, id);
    }
  }
  await connection.commit();
  console.log(`Migración completa. ${employees.length} cuentas y ${decoded.filter(row => row.mod !== 'tipos').length} registros.`);
} catch (error) {
  await connection?.rollback();
  throw error;
} finally {
  sqlite?.close();
  connection?.release();
  await pool.end();
}
