import express from 'express';
import { api } from './routes/api.mjs';
import { errores } from './middlewares/http.mjs';

export const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  });
  next();
});
app.use('/api', api);
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(errores);
