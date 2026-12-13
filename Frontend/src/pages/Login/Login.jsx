import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { api } from '../../api/client.js';
import logo from '../../assets/logo/logo.jpeg';
import './Login.css';

export default function Login({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(() => new URLSearchParams(window.location.hash.slice(1)).has('recuperar') ? 'restablecer' : 'login');
  const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('recuperar'));
  const [notice, setNotice] = useState('');

  useEffect(() => {
    function abrirEnlace() {
      const codigo = new URLSearchParams(window.location.hash.slice(1)).get('recuperar');
      setToken(codigo);
      setStep(codigo === null ? 'login' : 'restablecer');
      setVisible(false);
      setNotice('');
      setError('');
    }
    window.addEventListener('hashchange', abrirEnlace);
    return () => window.removeEventListener('hashchange', abrirEnlace);
  }, []);

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      if (step === 'recuperar') {
        await api('recuperacion', 'POST', fields);
        setNotice('Si la cuenta está activa, recibirás un enlace de recuperación.');
        setStep('login');
      } else if (step === 'restablecer') {
        await api('restablecimiento', 'POST', { ...fields, token });
        window.history.replaceState(window.history.state, '', window.location.pathname);
        setNotice('Contraseña actualizada. Inicia sesión.');
        setStep('login');
      } else {
        const result = await api('login', 'POST', fields);
        if (result.segundoFactor) setStep('codigo');
        else onLogin(result);
      }
    }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const login = step === 'login' || step === 'codigo';

  return <main className="riblue-sign-in">
    <section className="login-left">
      <form onSubmit={submit} className="login-card">
        <div className="login-logo"><img src={logo} alt="" /></div>
        <h1>Bienvenido a<br />Riblue</h1>
        <p>Gestión de coctelería</p>
        {step !== 'restablecer' && <div className="login-email">
          <label htmlFor="login-email">Correo electrónico</label>
          <input id="login-email" name="email" type="email" autoComplete="username" placeholder="admin@riblue.test" maxLength={254} required />
        </div>}
        {step !== 'recuperar' && <div className="login-password">
          <label htmlFor="login-password">{step === 'restablecer' ? 'Nueva contraseña' : 'Contraseña'}</label>
          <div className="login-password-field">
            <input id="login-password" name="password" type={visible ? 'text' : 'password'}
              autoComplete={step === 'restablecer' ? 'new-password' : 'current-password'}
              minLength={step === 'restablecer' ? 12 : undefined} maxLength={500} required />
            <button type="button" onClick={() => setVisible(!visible)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
              {visible ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>}
        {step === 'codigo' && <div className="login-email">
          <label htmlFor="login-codigo">Código de autenticación o de recuperación</label>
          <input id="login-codigo" name="codigo" autoComplete="one-time-code" maxLength={40} required />
        </div>}
        {notice && <p role="status">{notice}</p>}
        {error && <p className="login-error" role="alert">{error}</p>}
        <button disabled={busy} className="btn-entrar">
          {busy ? 'Enviando…' : login ? 'Entrar' : step === 'recuperar' ? 'Solicitar enlace' : 'Guardar contraseña'}
        </button>
        {step !== 'restablecer' && <button type="button" className="login-recuperar" disabled={busy} onClick={() => {
          setError('');
          setNotice('');
          setStep(step === 'recuperar' ? 'login' : 'recuperar');
        }}>{step === 'recuperar' ? 'Volver al inicio de sesión' : 'Olvidé mi contraseña'}</button>}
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
