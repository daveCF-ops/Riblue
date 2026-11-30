import { useEffect, useState } from 'react';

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

export function useRecords(module) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    api(module).then(data => {
      if (active) setRows(data);
    }).catch(err => {
      if (active) setError(err.message);
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; };
  }, [module]);

  async function change(method, id, data) {
    if (busy) return false;
    setBusy(true);
    setError('');
    try {
      await api(id ? module + '/' + id : module, method, data);
    } catch (err) {
      setError(err.message);
      setBusy(false);
      return false;
    }
    try {
      setRows(await api(module));
    } catch (err) {
      setError('El cambio se guardó. Recarga la página para actualizar la lista. ' + err.message);
    } finally {
      setBusy(false);
    }
    return true;
  }
  return { rows, error, busy, change };
}
