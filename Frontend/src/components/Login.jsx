import { useState } from 'react';
import { Martini } from 'lucide-react';
import { api } from '../api';

export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try { onLogin(await api('login', 'POST', fields)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <main className="rib-login">
    <form onSubmit={submit} className="rib-card">
      <div className="rib-brand"><span><Martini size={24} /></span><div><strong>RIBLUE</strong><small>Gestión de coctelería</small></div></div>
      <h1>Iniciar sesión</h1>
      {error && <p className="rib-error" role="alert">{error}</p>}
      <label>Correo electrónico<input name="email" type="email" autoComplete="username" required /></label>
      <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
      <button disabled={busy} className="rib-primary">{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  </main>;
}
