import { execute, one } from '../config/db.mjs';
import { hash } from '../services/sesiones.mjs';
import { fail } from '../validations/datos.mjs';

export async function autenticar(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|; *)riblue=([a-f0-9]{64})(?:;|$)/)?.[1];
  const sesion = token && hash(token);
  req.usuario = sesion && await one(`SELECT e.id,e.nombre,e.email,e.rol,e.activo
    FROM cuentas e JOIN sesiones s ON s.empleado=e.id
    WHERE s.token=? AND s.vence>? AND e.activo=1`, sesion, Date.now());
  if (!req.usuario) fail(401, 'Inicia sesión para continuar');
  req.sesion = sesion;
  next();
}

export async function cerrarSesion(req) {
  await execute('DELETE FROM sesiones WHERE token=?', req.sesion);
}

export function origenSeguro(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const direct = [`http://${req.get('host')}`, `https://${req.get('host')}`, process.env.RIBLUE_PUBLIC_URL];
  if (req.get('sec-fetch-site') === 'cross-site' || (origin && !direct.includes(origin))) {
    fail(403, 'Origen no permitido');
  }
  next();
}

export function errores(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'El registro ya existe' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Solicitud demasiado grande' });
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error('Error de API', error.code || error.name);
  return res.status(status).json({ error: status === 500 ? 'Error interno del servidor' : error.message });
}
