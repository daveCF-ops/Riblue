const archivos = import.meta.glob('./*.webp', { eager: true, query: '?url', import: 'default' });
const reglas = [
  ['maracuya', /maracuya/], ['frutos-rojos', /frutos rojos|fresa|frambuesa/], ['jamaica', /jamaica/],
  ['jengibre', /jengibre|tonico/], ['kombucha', /kombucha/], ['helado', /helado|nieve/], ['kit', /\bkits?\b/],
  ['regalo', /regalo|obsequio/], ['curso', /curso|servicio|taller/], ['bebida', /bebida|concentrado|coctel|jugo/],
];
const normalizar = texto => (texto ?? '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function imagenProducto(producto) {
  const especifica = './producto-' + producto.id + '.webp';
  if (archivos[especifica]) return archivos[especifica];
  for (const texto of [producto.nombre, producto.categoria, producto.tipo_nombre]) {
    const regla = reglas.find(([, patron]) => patron.test(normalizar(texto)));
    if (regla) return archivos['./' + regla[0] + '.webp'];
  }
  return archivos['./general.webp'];
}
