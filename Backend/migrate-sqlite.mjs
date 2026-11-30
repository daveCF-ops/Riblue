import { DatabaseSync } from 'node:sqlite';
import { initializeSchema, pool } from './mysql.mjs';

const source = process.argv[2];
if (!source) throw new Error('Indica la ruta de la base anterior: npm run migrate -- ruta/riblue.sqlite');
const sqlite = new DatabaseSync(source, { readOnly: true });
let connection;
const nameKeys = ['nombre', 'apellido', 'empresa', 'contacto', 'ciudad', 'categoria', 'tipo', 'proveedor', 'cliente_nombre'];
const uppercase = name => name.trim().replace(/\s+/g, ' ').toUpperCase();
function normalize(data) {
  for (const key of nameKeys) {
    if (typeof data[key] === 'string') data[key] = uppercase(data[key]);
  }
  if (typeof data.telefono === 'string' && /^[0-9]{10}$/.test(data.telefono)) {
    data.telefono = data.telefono.replace(/^(.{3})(.{3})(.{4})$/, '$1-$2-$3');
  }
  for (const key of ['items', 'productos']) if (Array.isArray(data[key])) data[key].forEach(normalize);
  return JSON.stringify(data);
}

try {
  await initializeSchema();
  connection = await pool.getConnection();
  await connection.beginTransaction();
  await connection.query('SELECT id FROM escritura WHERE id = 1 FOR UPDATE');
  const [[target]] = await connection.query('SELECT (SELECT COUNT(*) FROM empleados) + (SELECT COUNT(*) FROM registros) AS total');
  if (Number(target.total)) throw new Error('Usa una base MySQL vacía y ejecuta la migración antes de iniciar Riblue.');
  sqlite.exec('BEGIN');
  const employees = sqlite.prepare('SELECT * FROM empleados ORDER BY id').all();
  const records = sqlite.prepare('SELECT * FROM registros ORDER BY id').all();
  for (const row of employees) {
    await connection.execute('INSERT INTO empleados (id,nombre,email,clave,rol,activo) VALUES (?,?,?,?,?,?)',
      [row.id, uppercase(row.nombre), row.email, row.clave, row.rol, row.activo]);
  }
  for (const row of records) {
    await connection.execute('INSERT INTO registros (id,modulo,datos) VALUES (?,?,?)',
      [row.id, row.modulo, normalize(JSON.parse(row.datos))]);
  }
  await connection.commit();
  console.log('Empleados migrados:', employees.length, '| Registros migrados:', records.length);
} catch (error) {
  await connection?.rollback();
  throw error;
} finally {
  connection?.release();
  sqlite.close();
  await pool.end();
}
