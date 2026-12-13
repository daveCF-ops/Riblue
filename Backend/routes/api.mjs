import { Router, json } from 'express';
import { transaction } from '../config/db.mjs';
import { resource } from '../controllers/recursos.mjs';
import { dashboard } from '../controllers/dashboard.mjs';
import { employeeRoute } from '../controllers/empleados.mjs';
import { cookie, login } from '../services/sesiones.mjs';
import { avisarFactor, estadoFactor, gestionarFactor } from '../services/segundo-factor.mjs';
import { restablecer, solicitarRecuperacion } from '../services/recuperacion.mjs';
import { autenticar, cerrarSesion, origenSeguro } from '../middlewares/http.mjs';
import { fail } from '../validations/datos.mjs';

export const api = Router();
api.get('/salud', (req, res) => res.json({ ok: true }));
api.use(origenSeguro, json({ limit: 128000 }));

function datos(req) {
  if (req.method === 'DELETE' && !req.get('content-type')) return {};
  if (!req.is('application/json')) fail(415, 'Envía JSON');
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) fail(400, 'Se esperaba un objeto');
  return req.body;
}

api.post('/login', async (req, res) => {
  const body = datos(req);
  res.json(await transaction(() => login(req, res, body)));
});
api.post('/recuperacion', async (req, res) => res.json(await solicitarRecuperacion(datos(req), req.ip)));
api.post('/restablecimiento', async (req, res) => res.json(await restablecer(datos(req))));
api.use(autenticar);
api.get('/sesion', (req, res) => res.json(req.usuario));
api.get('/seguridad', async (req, res) => res.json(await estadoFactor(req.usuario)));
api.post('/seguridad', async (req, res) => {
  const body = datos(req);
  const result = await transaction(() => gestionarFactor(req.usuario, req.sesion, body));
  if (result.mensaje) await avisarFactor(req.usuario, result.mensaje);
  res.json(result.respuesta ?? result);
});
api.post('/salir', async (req, res) => {
  await cerrarSesion(req);
  res.setHeader('Set-Cookie', cookie('', 0));
  res.json({ ok: true });
});
api.get('/dashboard', async (req, res) => res.json(await transaction(dashboard, false)));
api.all(/^\/([a-z]+)(?:\/(\d+))?$/, async (req, res) => {
  const { 0: modulo, 1: rawId } = req.params;
  const method = req.method === 'HEAD' ? 'GET' : req.method;
  if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    res.set('Allow', 'GET, HEAD, POST, PUT, PATCH, DELETE');
    fail(405, 'Método no permitido');
  }
  const id = rawId === undefined ? undefined : Number(rawId);
  if (rawId && (!Number.isSafeInteger(id) || id < 1)) fail(400, 'Identificador inválido');
  const body = method === 'GET' ? {} : datos(req);
  const controller = modulo === 'empleados'
    ? () => employeeRoute(method, id, body, req.usuario)
    : () => resource(method, modulo, id, body, req.usuario);
  res.status(method === 'POST' ? 201 : 200).json(await transaction(controller, method !== 'GET'));
});
