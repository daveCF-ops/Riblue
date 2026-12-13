import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';

export default function Seguridad() {
  const [estado, setEstado] = useState(null);
  const [qr, setQr] = useState('');
  const [codigos, setCodigos] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="proveedor-container">
    <div className="proveedor-header catalog-header"><h2>Verificación en dos pasos</h2></div>
    {error && <p className="rib-error" role="alert">{error}</p>}
    {estado && <p role="status">{estado.activo ? 'Activa' : 'Desactivada'}</p>}
    {estado && (estado.disponible || estado.activo) && <form className="categoria-form pedido-partidas" onSubmit={enviar}>
      {qr && <div>
        <p>Escanea el código con Google Authenticator e ingresa el código de seis dígitos.</p>
        <img src={qr} alt="Código QR para configurar el autenticador" width="164" height="164" />
      </div>}
      {!qr && <label className="form-group">Contraseña
        <input name="password" type="password" autoComplete="current-password" maxLength={500} required />
      </label>}
      {(qr || estado.activo) && <label className="form-group">{qr ? 'Código del autenticador' : 'Código del autenticador o de recuperación'}
        <input name="codigo" autoComplete="one-time-code" maxLength={40} required />
      </label>}
      <button className="btn-guardar" disabled={busy}>{estado.activo ? 'Desactivar' : qr ? 'Confirmar activación' : 'Generar código QR'}</button>
      {qr && <button type="button" className="btn-cancelar" disabled={busy} onClick={() => setQr('')}>Volver</button>}
    </form>}
    {estado && !estado.disponible && !estado.activo && <p>La clave de seguridad se configura en el servidor.</p>}
    {codigos.length > 0 && <section className="pedido-partidas">
      <h3>Códigos de recuperación</h3>
      <p>Guárdalos en un lugar privado. Cada código solo puede usarse una vez.</p>
      <ul>{codigos.map(codigo => <li key={codigo}><code>{codigo}</code></li>)}</ul>
    </section>}
  </div>;
}
