import { randomBytes } from 'node:crypto';
import { execute, one, transaction } from '../config/db.mjs';
import { email, fail } from '../validations/datos.mjs';
import { hash, secret } from './credenciales.mjs';
import { notificar } from './correo.mjs';

const solicitudes = new Map();

export async function solicitarRecuperacion(body, ip) {
  const correo = email(body.email, true);
  const ahora = Date.now();
  for (const [key, vence] of solicitudes) if (vence <= ahora) solicitudes.delete(key);
  const limite = [ip + ':' + correo, 'ip:' + ip];
  if (limite.some(key => solicitudes.has(key))) return { solicitado: true };
  solicitudes.set(limite[0], ahora + 60000);
  solicitudes.set(limite[1], ahora + 5000);
  if (!['local','smtp'].includes(process.env.RIBLUE_MAIL_MODE)) return { solicitado: true };
  const origen = new URL(process.env.RIBLUE_PUBLIC_URL || 'http://localhost:5173');
  if (!['http:', 'https:'].includes(origen.protocol) || (process.env.RIBLUE_MAIL_MODE === 'smtp' && origen.protocol !== 'https:')) {
    fail(503, 'La recuperación requiere una URL HTTPS válida');
  }
  const token = randomBytes(32).toString('hex');
  const cuenta = await transaction(async () => {
    const fila = await one('SELECT id FROM cuentas WHERE email=? AND activo=1', correo);
    if (!fila) return null;
    const digest = hash(token);
    const vence = ahora + 900000;
    await execute(`INSERT INTO restablecimientos (empleado,token,vence) VALUES (?,?,?)
      ON DUPLICATE KEY UPDATE token=?,vence=?`, fila.id, digest, vence, digest, vence);
    return fila;
  });
  if (cuenta) {
    const enlace = origen.origin + '/#recuperar=' + token;
    await notificar(correo, 'Recuperación de acceso a Riblue', 'Abre este enlace de un solo uso dentro de 15 minutos:\n' + enlace);
  }
  return { solicitado: true };
}

export async function restablecer(body) {
  if (typeof body.token !== 'string' || !/^[a-f0-9]{64}$/.test(body.token)) fail(400, 'Enlace inválido o vencido');
  const password = body.password;
  if (typeof password !== 'string' || password.length < 12 || password.length > 500) fail(400, 'Usa entre 12 y 500 caracteres');
  const correo = await transaction(async () => {
    const fila = await one(`SELECT r.empleado,c.email FROM restablecimientos r JOIN cuentas c ON c.id=r.empleado
      WHERE r.token=? AND r.vence>? AND c.activo=1 FOR UPDATE`, hash(body.token), Date.now());
    if (!fila) fail(400, 'Enlace inválido o vencido');
    await execute('UPDATE usuarios SET clave=? WHERE id_empleado=?', secret(password), fila.empleado);
    await execute('DELETE FROM restablecimientos WHERE empleado=?', fila.empleado);
    await execute('DELETE FROM sesiones WHERE empleado=?', fila.empleado);
    return fila.email;
  });
  await notificar(correo, 'Contraseña actualizada en Riblue', 'Tu contraseña de Riblue fue actualizada. Se cerraron las sesiones activas.');
  return { actualizado: true };
}
