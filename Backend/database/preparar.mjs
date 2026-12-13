import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { pool } from '../config/db.mjs';
import { prepararAdministrador } from '../services/sesiones.mjs';

export async function initializeSchema() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.split(';')) {
    if (statement.trim()) await pool.query(statement);
  }
  for (const [table, column, definition] of [
    ...['categorias', 'tipo_producto', 'clientes', 'empleados', 'proveedores', 'productos', 'insumos']
      .map(table => [table, 'fecha_baja', 'DATETIME(3) DEFAULT NULL']),
    ['ventas', 'fecha_cancelacion', 'DATETIME(3) DEFAULT NULL'],
    ['tipo_producto', 'orden', 'INT UNSIGNED DEFAULT NULL'],
    ['detalle_pedido', 'id_insumo', 'INT DEFAULT NULL'],
    ['detalle_pedido', 'id_producto', 'INT DEFAULT NULL'],
    ['detalle_pedido', 'cantidad', 'DECIMAL(15,3) DEFAULT NULL'],
    ['detalle_pedido', 'cantidad_recibida', 'DECIMAL(15,3) DEFAULT NULL'],
  ]) {
    const [columns] = await pool.query(`SHOW COLUMNS FROM ${table} WHERE Field = ?`, [column]);
    if (columns.length) continue;
    try {
      await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    } catch (error) {
      if (error.code !== 'ER_DUP_FIELDNAME') throw error;
    }
  }
  const [restricciones] = await pool.query(`SELECT CONSTRAINT_NAME nombre FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='detalle_pedido'`);
  const presentes = new Set(restricciones.map(row => row.nombre));
  // Conservar partidas históricas sin vínculo y exigir un destino válido para las vinculadas.
  for (const [nombre, sql] of [
    ['pedido_insumo_fk', 'FOREIGN KEY (id_insumo) REFERENCES insumos(id_insumo)'],
    ['pedido_producto_fk', 'FOREIGN KEY (id_producto) REFERENCES productos(id_producto)'],
    ['pedido_partida_inventario', `CHECK (
      (id_insumo IS NULL AND id_producto IS NULL AND cantidad IS NULL AND cantidad_recibida IS NULL)
      OR ((id_insumo IS NULL) <> (id_producto IS NULL)
        AND cantidad IS NOT NULL AND cantidad > 0
        AND (cantidad_recibida IS NULL OR cantidad_recibida >= 0)))`],
  ]) {
    if (!presentes.has(nombre)) await pool.query(`ALTER TABLE detalle_pedido ADD CONSTRAINT ${nombre} ${sql}`);
  }
  // Solo corrige la variante dañada de un estado conocido, sin inferir cantidades ni productos.
  await pool.execute('UPDATE pedidos SET estado=? WHERE CAST(estado AS BINARY)=?', ['En tránsito', 'En tr?nsito']);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await initializeSchema();
    await prepararAdministrador();
    console.log('Base de datos preparada');
  } finally {
    await pool.end();
  }
}
