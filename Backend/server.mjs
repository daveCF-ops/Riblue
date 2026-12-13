import { pathToFileURL } from 'node:url';
import { app } from './app.mjs';
import { pool, one } from './config/db.mjs';

export { app as handleRequest };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await one('SELECT id FROM escritura WHERE id=1');
    const server = app.listen(Number(process.env.RIBLUE_PORT || 3001), process.env.RIBLUE_HOST || '127.0.0.1',
      () => console.log('API de Riblue lista'));
    function cerrar() {
      server.close(async () => { await pool.end(); });
    }
    process.once('SIGINT', cerrar);
    process.once('SIGTERM', cerrar);
  } catch (error) {
    console.error('No se pudo iniciar Riblue. Revisa la conexión y ejecuta npm run db:setup.', error.code || error.name);
    await pool.end();
    process.exitCode = 1;
  }
}
