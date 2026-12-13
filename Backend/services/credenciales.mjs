import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

const hash = token => createHash('sha256').update(token).digest('hex');
const secret = (password, salt = randomBytes(16).toString('hex')) =>
  salt + ':' + scryptSync(password, salt, 64).toString('hex');
const check = (password, saved) => /^[0-9a-f]{32}:[0-9a-f]{128}$/.test(saved ?? '') &&
  timingSafeEqual(Buffer.from(saved), Buffer.from(secret(password, saved.split(':')[0])));
export { hash, secret, check };
