import { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { api } from '../../api/client.js';
import './Seguridad.css';

export default function Seguridad() {
  const [estado, setEstado] = useState(null);
  const [qr, setQr] = useState('');
  const [codigos, setCodigos] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmaBaja, setConfirmaBaja] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    let vigente = true;
    api('seguridad').then(value => { if (vigente) setEstado(value); })
      .catch(err => { if (vigente) setError(err.message); });
    return () => { vigente = false; };
  }, []);

  async function enviar(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const accion = estado.activo ? 'desactivar' : qr ? 'confirmar' : 'preparar';
    setBusy(true);
    setError('');
    try {
      const result = await api('seguridad', 'POST', { ...Object.fromEntries(new FormData(form)), accion });
      form.reset();
      if (result.qr) setQr(result.qr);
      else {
        setEstado(value => ({ ...value, activo: result.activo }));
        setCodigos(result.codigos ?? []);
        setQr('');
        setConfirmaBaja(false);
        setMensaje(result.activo ? 'Verificación en dos pasos activada.' : 'Verificación en dos pasos desactivada.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="security-page">
    <header className="rib-card-heading"><h2>Verificación en dos pasos</h2></header>
    <article className="rib-card security-card admin-card">
    {error && <p className="rib-error" role="alert">{error}</p>}
    {mensaje && <p className="catalog-notice" role="status">{mensaje}</p>}
    {estado && <p className="security-state"><ShieldCheck size={19} /> {estado.activo ? 'Activa' : 'Desactivada'}</p>}
    {estado?.activo && !confirmaBaja && <button type="button" className="btn-cancelar" onClick={() => { setError(''); setConfirmaBaja(true); }}>Desactivar verificación</button>}
    {estado && (estado.activo ? confirmaBaja : estado.disponible) && <form className="categoria-form security-form" onSubmit={enviar}>
      {confirmaBaja && <p>Confirma la desactivación con tu contraseña y un código válido.</p>}
      {qr && <div className="security-qr">
        <p>Escanea el código con Google Authenticator e ingresa el código de seis dígitos.</p>
        <img src={qr} alt="Código QR para configurar el autenticador" width="164" height="164" />
      </div>}
      {!qr && <label className="form-group">Contraseña
        <input name="password" type="password" autoComplete="current-password" maxLength={500} required />
      </label>}
      {(qr || estado.activo) && <label className="form-group">{qr ? 'Código del autenticador' : 'Código del autenticador o de recuperación'}
        <input name="codigo" autoComplete="one-time-code" inputMode={qr ? 'numeric' : undefined} pattern={qr ? '[0-9]{6}' : undefined} maxLength={qr ? 6 : 40} required />
      </label>}
      <div className="modal-footer">
      <button className="btn-guardar" disabled={busy}>{estado.activo ? 'Desactivar' : qr ? 'Confirmar activación' : 'Generar código QR'}</button>
      {(qr || confirmaBaja) && <button type="button" className="btn-cancelar" disabled={busy} onClick={() => { setQr(''); setConfirmaBaja(false); setError(''); }}>Cancelar</button>}
      </div>
    </form>}
    {estado && !estado.disponible && !estado.activo && <p>La clave de seguridad se configura en el servidor.</p>}
    </article>
    {codigos.length > 0 && <section className="rib-card security-card admin-card">
      <h3 className="security-state"><KeyRound size={18} /> Códigos de recuperación</h3>
      <p>Guárdalos en un lugar privado. Cada código solo puede usarse una vez.</p>
      <div className="security-codes">{codigos.map(codigo => <code key={codigo}>{codigo}</code>)}</div>
      <button type="button" className="btn-cancelar" onClick={() => setCodigos([])}>Ocultar códigos</button>
    </section>}
  </section>;
}
