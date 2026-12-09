const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const formatMoney = value => currency.format(value);

export function formatPhone(value) {
  const digits = String(value ?? '').replace(/[^0-9]/g, '').slice(0, 10);
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join('-');
}
