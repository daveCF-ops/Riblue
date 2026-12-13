import { execute, one } from '../config/db.mjs';
import { fechaBaja } from '../repositories/records.mjs';
import { secret } from '../services/credenciales.mjs';
import { email, fail, name } from '../validations/datos.mjs';

export async function employeeRoute(method, id, body, user) {
  if (user.rol !== 'Administrador') fail(403, 'Se requiere una cuenta de administrador');
  const consulta = 'SELECT c.id,c.nombre,c.email,c.rol,c.activo,e.fecha_baja FROM cuentas c JOIN empleados e ON e.id_empleado=c.id';
  if (method === 'GET' && !id) return execute(consulta + ' ORDER BY c.id');
  if (method === 'DELETE' || method === 'PATCH') {
    const previous = await one('SELECT c.*,e.fecha_baja FROM cuentas c JOIN empleados e ON e.id_empleado=c.id WHERE c.id = ?', id ?? null);
    if (!previous) fail(404, 'Empleado no encontrado');
    const activo = method === 'PATCH' && body.activo === true ? 1 : 0;
    if (method === 'PATCH' && !activo) fail(400, 'Usa la baja para desactivar al empleado');
    if (id === user.id && !activo) fail(409, 'Conserva activa tu cuenta de administrador');
    await execute('UPDATE empleados SET activo=?, estado=?, fecha_baja=? WHERE id_empleado=?',
      activo, activo, fechaBaja(previous, activo), id);
    if (!activo) await execute('DELETE FROM sesiones WHERE empleado=?', id);
    return one(consulta + ' WHERE c.id = ?', id);
  }
  if ((method !== 'POST' || id) && (method !== 'PUT' || !id)) fail(405, 'Método no permitido');
  const previous = id && await one('SELECT c.*,e.fecha_baja FROM cuentas c JOIN empleados e ON e.id_empleado=c.id WHERE c.id = ?', id);
  if (id && !previous) fail(404, 'Empleado no encontrado');
  const nombre = name(body.nombre, 'nombre', true);
  const address = email(body.email, true);
  const password = typeof body.password === 'string' ? body.password : '';
  if ((!previous && !password) || password.length > 500) fail(400, 'Revisa el campo contraseña');
  if (password && password.length < 12) fail(400, 'Usa al menos 12 caracteres en la contraseña');
  const rol = body.rol;
  if (!['Administrador', 'Empleado'].includes(rol)) fail(400, 'Rol inválido');
  const activo = body.activo === false || body.activo === 0 ? 0 : 1;
  if (id === user.id && (!activo || rol !== user.rol)) fail(409, 'Conserva activa tu cuenta de administrador');
  if (await one('SELECT id FROM cuentas WHERE email = ? AND id <> ?', address, id || 0)) fail(409, 'El correo ya está registrado');
  const role = await one('SELECT id_rol FROM roles WHERE nombre=?', rol);
  if (previous) {
    await execute('UPDATE empleados SET nombre=?, id_rol=?, activo=?, estado=?, fecha_baja=? WHERE id_empleado=?',
      nombre, role.id_rol, activo, activo, fechaBaja(previous, activo), id);
    await execute('UPDATE usuarios SET email=?, clave=? WHERE id_empleado=?',
      address, password ? secret(password) : previous.clave, id);
    if (!activo || password || rol !== previous.rol || address !== previous.email) {
      await execute('DELETE FROM sesiones WHERE empleado=?', id);
      await execute('DELETE FROM restablecimientos WHERE empleado=?', id);
    }
  } else {
    id = (await execute('INSERT INTO empleados (nombre,id_rol,activo,estado,fecha_baja) VALUES (?,?,?,?,?)', nombre, role.id_rol, activo, activo, fechaBaja(null, activo))).insertId;
    await execute('INSERT INTO usuarios (id_empleado,email,clave) VALUES (?,?,?)', id, address, secret(password));
  }
  return one(consulta + ' WHERE c.id = ?', id);
}
