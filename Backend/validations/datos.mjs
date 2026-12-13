const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const str = (value, field, required = false) => {
  const result = typeof value === 'string' ? value.trim() : '';
  if ((required && !result) || result.length > 500) fail(400, 'Revisa el campo ' + field);
  return result;
};
const number = (value, field, integer = false) => {
  if (!['string', 'number'].includes(typeof value) || String(value).trim() === '') fail(400, 'Revisa ' + field);
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100000000 || (integer && !Number.isInteger(parsed))) fail(400, 'Revisa ' + field);
  return parsed;
};
const cents = value => Math.round(number(value, 'importe') * 100);
const email = (value, required = false) => {
  const result = str(value, 'correo', required).toLowerCase();
  if (result && (result.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result))) fail(400, 'Correo inválido');
  return result;
};
const name = (value, field, required = false) => str(value, field, required).replace(/\s+/g, ' ').toUpperCase();
const phone = value => {
  const input = str(value, 'teléfono', true);
  if (!/^(?:[0-9]{10}|[0-9]{3}-[0-9]{3}-[0-9]{4})$/.test(input)) fail(400, 'El teléfono debe tener exactamente 10 dígitos');
  return input.replaceAll('-', '').replace(/^([0-9]{3})([0-9]{3})([0-9]{4})$/, '$1-$2-$3');
};


export { fail, str, number, cents, email, name, phone };
