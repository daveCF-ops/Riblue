import { pool } from '../config/db.mjs';

const query = async (sql, values = []) => (await pool.query(sql, values))[0];
const identifier = name => '\`' + name.replaceAll('\`', '\`\`') + '\`';
const texto = new Set(['char', 'varchar', 'text', 'tinytext', 'mediumtext', 'longtext']);
try {
  const [motor] = await query('SELECT VERSION() AS version, @@version_comment AS nombre, @@time_zone AS zona');
  const columns = await query(`SELECT c.TABLE_NAME tabla,c.COLUMN_NAME campo,c.COLUMN_TYPE tipo,
    c.IS_NULLABLE nullable,c.COLUMN_DEFAULT valor,c.COLUMN_KEY clave,c.EXTRA extra,c.DATA_TYPE dato
    FROM information_schema.COLUMNS c JOIN information_schema.TABLES t USING (TABLE_SCHEMA,TABLE_NAME)
    WHERE c.TABLE_SCHEMA=DATABASE() AND t.TABLE_TYPE='BASE TABLE'
    ORDER BY c.TABLE_NAME,c.ORDINAL_POSITION`);
  const tablas = Object.groupBy(columns, column => column.tabla);
  for (const [tabla, cols] of Object.entries(tablas)) {
    const select = cols.flatMap((col, i) => {
      const nombre = identifier(col.campo);
      const vacias = texto.has(col.dato) ? `COALESCE(SUM(CHAR_LENGTH(TRIM(${nombre}))=0),0)` : '0';
      return [`COUNT(*)-COUNT(${nombre}) n${i}`,
        `COUNT(${nombre})-COUNT(DISTINCT ${nombre}) d${i}`, `${vacias} e${i}`];
    });
    const [fila] = await query(`SELECT COUNT(*) AS total,${select.join(',')} FROM ${identifier(tabla)}`);
    cols.forEach((col, i) => Object.assign(col, {
      filas: Number(fila.total), nulos: Number(fila['n' + i]),
      repetidos: Number(fila['d' + i]), vacios: Number(fila['e' + i]),
    }));
  }
  const relaciones = await query(`SELECT TABLE_NAME tabla, COLUMN_NAME campo,
    REFERENCED_TABLE_NAME destino, REFERENCED_COLUMN_NAME llave
    FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL`);
  for (const row of relaciones) {
    const [count] = await query(`SELECT COUNT(*) n FROM ${identifier(row.tabla)} a LEFT JOIN ${identifier(row.destino)} b
      ON a.${identifier(row.campo)}=b.${identifier(row.llave)}
      WHERE a.${identifier(row.campo)} IS NOT NULL AND b.${identifier(row.llave)} IS NULL`);
    row.huerfanos = Number(count.n);
  }
  const [reglas] = await query(`SELECT
    (SELECT COUNT(*) FROM productos WHERE stock_actual < 0) stock_producto_negativo,
    (SELECT COUNT(*) FROM insumos WHERE existencia < 0) stock_insumo_negativo,
    (SELECT COUNT(*) FROM ventas v WHERE v.total <> (SELECT COALESCE(SUM(d.subtotal),0) FROM detalle_venta d WHERE d.id_venta=v.id_venta)) descuadres_venta,
    (SELECT COUNT(*) FROM pedidos p WHERE p.costo_total <> (SELECT COALESCE(SUM(d.costo),0) FROM detalle_pedido d WHERE d.id_pedido=p.id_pedido)) descuadres_pedido,
    (SELECT COUNT(*) FROM detalle_pedido d JOIN pedidos p USING(id_pedido)
      WHERE p.activo=1 AND p.estado='En tránsito' AND d.cantidad IS NULL) partidas_en_transito_sin_cantidad`);
  console.log(JSON.stringify({ motor, tablas, relaciones, reglas }, null, 2));
} finally {
  await pool.end();
}
