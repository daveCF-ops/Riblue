import nodemailer from 'nodemailer';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { randomBytes } from 'node:crypto';

export async function notificar(to, subject, text) {
  const mode = process.env.RIBLUE_MAIL_MODE;
  if (!['local','smtp'].includes(mode)) return;
  try {
    const local = mode === 'local';
    const directory = process.env.RIBLUE_MAIL_OUTBOX;
    if (local && (!directory || !isAbsolute(directory))) throw new Error('Ruta de correo local ausente');
    if (!local && !process.env.SMTP_HOST) throw new Error('SMTP sin host');
    const transport = nodemailer.createTransport(local ? { jsonTransport: true } : {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === '1',
      requireTLS: process.env.SMTP_SECURE !== '1',
      connectionTimeout: 8000,
      ...(process.env.SMTP_USER && { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } }),
    });
    const message = await transport.sendMail({ from: process.env.RIBLUE_MAIL_FROM || 'Riblue <notificaciones@riblue.test>', to, subject, text });
    if (local) {
      await mkdir(directory, { recursive: true, mode: 0o700 });
      await writeFile(join(directory, randomBytes(16).toString('hex') + '.json'), message.message, { flag: 'wx', mode: 0o600 });
    }
  } catch (error) {
    console.error('No se pudo entregar un correo de Riblue', error.code || error.name);
  }
}
