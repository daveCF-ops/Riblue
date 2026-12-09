import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';

export const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'riblue_app',
  charset: 'utf8mb4',
  timezone: 'Z',
  connectionLimit: 10,
});

export async function initializeSchema() {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.split(';')) {
    if (statement.trim()) await pool.query(statement);
  }
}
