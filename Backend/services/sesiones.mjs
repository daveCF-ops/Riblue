import { randomBytes } from 'node:crypto';
import { hash, secret, check } from './credenciales.mjs';
import { verificarFactor } from './segundo-factor.mjs';
import { execute, one, transaction } from '../config/db.mjs';
import { email, fail } from '../validations/datos.mjs';

const publicEmployee = 'id, nombre, email, rol, activo';
export function prepararAdministrador() {
  return transaction(async () => {
  if (await one("SELECT 1 FROM cuentas WHERE rol = 'Administrador' AND activo = 1 LIMIT 1")) return;
  const password = process.env.RIBLUE_ADMIN_PASSWORD;
  if (!password || password.length < 12 || password.length > 500) throw new Error('Define RIBLUE_ADMIN_PASSWORD con entre 12 y 500 caracteres.');
  const result = await execute('INSERT INTO empleados (nombre,id_rol,activo,estado) VALUES (?,1,1,1)', 'ADMINISTRADOR');
  await execute('INSERT INTO usuarios (id_empleado,email,clave) VALUES (?,?,?)',
    result.insertId, email(process.env.RIBLUE_ADMIN_EMAIL || 'admin@riblue.local', true), secret(password));
  });
}

const cookie = (token, age) => 'riblue=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age
  + (process.env.RIBLUE_SECURE_COOKIE === '1' ? '; Secure' : '');
const attempts = new Map();
async function login(req, res, body) {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const key = req.socket.remoteAddress;
  const attempt = attempts.get(key) || { count: 0, until: now + 60000 };
  if (attempt.count >= 12) fail(429, 'Espera un minuto antes de volver a intentar');
  const user = await one(`SELECT c.*, s.secreto FROM cuentas c
    LEFT JOIN seguridad_usuarios s ON s.empleado=c.id WHERE c.email=? AND c.activo=1`, email(body.email, true));
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password || password.length > 500) fail(400, 'Revisa el campo contraseña');
  if (!user || !check(password, user.clave)) {
    attempt.count++;
    attempts.set(key, attempt);
    fail(401, 'Correo o contraseña incorrectos');
  }
  if (user.secreto && !body.codigo) return { segundoFactor: true };
  if (user.secreto && !await verificarFactor(user.id, body.codigo)) {
    attempt.count++;
    attempts.set(key, attempt);
    fail(401, 'C?digo de verificaci?n inv?lido o utilizado');
  }
  attempts.delete(key);
  const token = randomBytes(32).toString('hex');
  await execute('DELETE FROM sesiones WHERE vence <= ?', now);
  await execute('INSERT INTO sesiones VALUES (?,?,?)', hash(token), user.id, now + 28800000);
  res.setHeader('Set-Cookie', cookie(token, 28800));
  return one('SELECT ' + publicEmployee + ' FROM cuentas WHERE id = ?', user.id);
}

export { hash, secret, check, publicEmployee, cookie, login };
