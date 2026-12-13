import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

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
