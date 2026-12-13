import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { execute, one } from '../config/db.mjs';
import { fail } from '../validations/datos.mjs';
import { check, hash } from './credenciales.mjs';
import { notificar } from './correo.mjs';

function clave() {
  const key = process.env.RIBLUE_SECURITY_KEY;
  if (!/^[a-f0-9]{64}$/i.test(key ?? '')) fail(503, 'La verificación en dos pasos requiere configurar una clave del servidor');
  return Buffer.from(key, 'hex');
}

function cifrar(texto) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', clave(), iv);
  return Buffer.concat([iv, cipher.update(texto), cipher.final(), cipher.getAuthTag()]).toString('base64');
}

function descifrar(valor) {
  const buffer = Buffer.from(valor, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', clave(), buffer.subarray(0, 12));
  cipher.setAuthTag(buffer.subarray(-16));
  return Buffer.concat([cipher.update(buffer.subarray(12, -16)), cipher.final()]).toString('utf8');
}

function paso(secreto, codigo) {
  if (!/^\d{6}$/.test(codigo ?? '')) return null;
  const epoch = Date.now();
  const reloj = authenticator.clone();
  reloj.options = { step: 30, window: 1, epoch };
  const delta = reloj.checkDelta(String(codigo), descifrar(secreto));
  return delta === null ? null : Math.floor(epoch / 30000) + delta;
}

// Se llama dentro de la misma transacción que crea la sesión o autoriza el cambio.
export async function verificarFactor(empleado, codigo) {
  if (typeof codigo !== 'string' || codigo.length > 40) return false;
  const seguridad = await one('SELECT secreto,ultimo_paso FROM seguridad_usuarios WHERE empleado=? FOR UPDATE', empleado);
  if (!seguridad?.secreto) return false;
  const normalizado = codigo.trim().toUpperCase().replaceAll('-', '');
  if (/^[A-F0-9]{20}$/.test(normalizado)) {
    const result = await execute('DELETE FROM codigos_recuperacion WHERE empleado=? AND codigo=?', empleado, hash(normalizado));
    return result.affectedRows === 1;
  }
  const actual = paso(seguridad.secreto, normalizado);
  if (actual === null || (seguridad.ultimo_paso != null && actual <= Number(seguridad.ultimo_paso))) return false;
  await execute('UPDATE seguridad_usuarios SET ultimo_paso=? WHERE empleado=?', actual, empleado);
  return true;
}

export async function estadoFactor(usuario) {
  const fila = await one('SELECT secreto FROM seguridad_usuarios WHERE empleado=?', usuario.id);
  return { activo: Boolean(fila?.secreto), disponible: /^[a-f0-9]{64}$/i.test(process.env.RIBLUE_SECURITY_KEY ?? '') };
}

export async function gestionarFactor(usuario, sesion, body) {
  if (!['preparar', 'confirmar', 'desactivar'].includes(body.accion)) fail(400, 'Acción inválida');
  const cuenta = await one('SELECT clave FROM cuentas WHERE id=?', usuario.id);
  const fila = await one('SELECT * FROM seguridad_usuarios WHERE empleado=? FOR UPDATE', usuario.id);
  if (body.accion !== 'confirmar' && (typeof body.password !== 'string' || body.password.length > 500 || !check(body.password, cuenta?.clave))) {
    fail(403, 'Contraseña incorrecta');
  }
  if (body.accion === 'preparar') {
    if (fila?.secreto) fail(409, 'La verificación en dos pasos ya está activa');
    const secreto = authenticator.generateSecret(20);
    const pendiente = cifrar(secreto);
    const vence = Date.now() + 600000;
    await execute(`INSERT INTO seguridad_usuarios (empleado,pendiente,vence_pendiente) VALUES (?,?,?)
      ON DUPLICATE KEY UPDATE pendiente=?,vence_pendiente=?`, usuario.id, pendiente, vence, pendiente, vence);
    return { qr: await QRCode.toDataURL(authenticator.keyuri(usuario.email, 'Riblue', secreto), { margin: 2 }) };
  }
  let respuesta = { activo: false };
  let mensaje = 'Desactivaste la verificación en dos pasos.';
  if (body.accion === 'confirmar') {
    if (fila?.secreto || !fila?.pendiente || Number(fila.vence_pendiente) <= Date.now()) fail(409, 'Genera un código QR nuevo');
    const usado = paso(fila.pendiente, body.codigo);
    if (usado === null) fail(400, 'Código de verificación inválido');
    await execute('UPDATE seguridad_usuarios SET secreto=pendiente, pendiente=NULL, vence_pendiente=NULL, ultimo_paso=? WHERE empleado=?', usado, usuario.id);
    const codigos = Array.from({ length: 8 }, () => randomBytes(10).toString('hex').toUpperCase());
    for (const codigo of codigos) await execute('INSERT INTO codigos_recuperacion VALUES (?,?)', usuario.id, hash(codigo));
    respuesta = { activo: true, codigos: codigos.map(codigo => codigo.match(/.{5}/g).join('-')) };
    mensaje = 'Activaste la verificación en dos pasos.';
  } else {
    if (!await verificarFactor(usuario.id, body.codigo)) fail(403, 'Código de verificación inválido o utilizado');
    await execute('DELETE FROM codigos_recuperacion WHERE empleado=?', usuario.id);
    await execute('DELETE FROM seguridad_usuarios WHERE empleado=?', usuario.id);
  }
  await execute('DELETE FROM sesiones WHERE empleado=? AND token<>?', usuario.id, sesion);
  return { respuesta, mensaje };
}

export function avisarFactor(usuario, mensaje) {
  return notificar(usuario.email, 'Cambio de seguridad en Riblue', mensaje);
}
