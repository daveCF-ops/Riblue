import { readFile } from 'node:fs/promises';
import { pool } from '../config/db.mjs';
import { secret } from '../services/credenciales.mjs';

const clave = process.env.RIBLUE_DEMO_PASSWORD;
const db = await pool.getConnection();
try {
  const [[{ base }]] = await db.query('SELECT DATABASE() base');
  if (base !== 'riblue_demo' || !process.env.RIBLUE_ADMIN_EMAIL?.endsWith('@riblue.test'))
    throw Error('Usa riblue_demo y un administrador @riblue.test');
  if (!clave || clave.length < 12 || clave === process.env.RIBLUE_ADMIN_PASSWORD)
    throw Error('Define RIBLUE_DEMO_PASSWORD con 12 caracteres o más y distinta a la del administrador');
  await db.beginTransaction();
  const [[estado]] = await db.query(`SELECT (SELECT COUNT(*) FROM usuarios) cuentas,
    (SELECT COUNT(*) FROM usuarios WHERE id_empleado=1 AND email=?) admin,
    (SELECT COUNT(*) FROM tipo_producto WHERE (id_tipo,codigo) IN ((1,'fisico'),(2,'servicio'),(3,'kit'))) tipos,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()
      AND table_name IN ('productos','ventas','pedidos','insumos','clientes','categorias','proveedores')
      AND AUTO_INCREMENT > 1) usadas`, [process.env.RIBLUE_ADMIN_EMAIL]);
  if (estado.cuentas !== 1 || !estado.admin || estado.tipos !== 3 || estado.usadas)
    throw Error('La demostración requiere una base nueva preparada con db:setup');
  await db.execute('SET @clave_empleado=?', [secret(clave)]);
  const sql = await readFile(new URL('./demo.sql', import.meta.url), 'utf8');
  for (const sentencia of sql.split(';')) if (sentencia.trim()) await db.query(sentencia);
  await db.commit();
  console.log('Demostración cargada');
} finally {
  await db.rollback();
  db.release();
  await pool.end();
}
