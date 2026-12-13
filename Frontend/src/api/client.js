export async function api(path, method = 'GET', body) {
  const response = await fetch('/api/' + path, {
    method,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  if (response.status === 401 && path !== 'login' && path !== 'sesion') {
    window.dispatchEvent(new Event('riblue-session-expired'));
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || result === null) throw new Error(result?.error || 'No se pudo conectar con el servidor');
  return result;
}
