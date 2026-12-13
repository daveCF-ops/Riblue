import mysql from 'mysql2/promise';
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync } from 'node:fs';

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'riblue_app',
  charset: 'utf8mb4',
  timezone: 'Z',
  connectionLimit: 10,
  ...(process.env.MYSQL_TLS_CA && { ssl: { ca: readFileSync(process.env.MYSQL_TLS_CA) } }),
});

const connections = new AsyncLocalStorage();
const execute = async (sql, ...values) => {
  const [result] = await (connections.getStore() || pool).execute(sql, values);
  return result;
};
const one = async (sql, ...values) => (await execute(sql, ...values))[0];
const transaction = async (action, escritura = true) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // Los flujos de existencias comparten este bloqueo. Las consultas de lectura usan una instantánea.
    if (escritura) await connection.execute('SELECT id FROM escritura WHERE id = 1 FOR UPDATE');
    const result = await connections.run(connection, action);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export { execute, one, transaction };
