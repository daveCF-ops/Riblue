import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { check, secret, hash } from '../services/credenciales.mjs';
import { email, number, phone } from '../validations/datos.mjs';

test('normalización y validación de datos', () => {
  assert.equal(email(' ANA@EXAMPLE.TEST '), 'ana@example.test');
  assert.equal(phone('5551234567'), '555-123-4567');
  assert.equal(number('1.125', 'peso'), 1.125);
  for (const invalid of ['', -1, Infinity, true, null]) assert.throws(() => number(invalid, 'cantidad'));
  assert.throws(() => number(1.25, 'piezas', true));
  assert.throws(() => email('invalido', true));
});

test('Scrypt usa sal y rechaza hashes inválidos', () => {
  const password = randomUUID();
  const digest = secret(password);
  assert.notEqual(digest, secret(password));
  assert.ok(check(password, digest));
  assert.equal(check('incorrecta', digest), false);
  assert.equal(check(password, 'malformada'), false);
  assert.equal(hash('token').length, 64);
});
