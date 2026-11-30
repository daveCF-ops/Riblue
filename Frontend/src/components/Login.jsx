import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../api';
import logo from '../assets/logo/logo.jpeg';
import './Login.css';

export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try { onLogin(await api('login', 'POST', fields)); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="riblue-sign-in">
    <section className="login-left">
      <form onSubmit={submit} className="login-card">
        <div className="login-logo"><img src={logo} alt="" /></div>
        <h1>Bienvenido a<br />Riblue</h1>
        <p>Gestión de coctelería</p>
        <div className="login-email">
          <label htmlFor="login-email">Correo electrónico</label>
          <input id="login-email" name="email" type="email" autoComplete="username" placeholder="admin@riblue.test" maxLength={254} required />
        </div>
        <div className="login-password">
          <label htmlFor="login-password">Contraseña</label>
          <div className="login-password-field">
            <input id="login-password" name="password" type={visible ? 'text' : 'password'}
              autoComplete="current-password" maxLength={500} required />
            <button type="button" onClick={() => setVisible(!visible)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {visible ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>
        {error && <p className="login-error" role="alert">{error}</p>}
        <button disabled={busy} className="btn-entrar">{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </section>
    <section className="login-right">
      <img src={logo} alt="" />
      <h2>RIBLUE</h2>
      <p>Productos, ventas e inventario en un solo lugar.</p>
      <small>Sistema administrativo</small>
    </section>
  </main>;
}
