import Ventana from '../components/Ventana.jsx';
import { X } from 'lucide-react';
import '../pages/Clientes/Clientes.css';

export default function AutorizarBaja({ title, busy, error, onClose, onApprove }) {
  return <Ventana>
    <div className="modal-content" aria-labelledby="approval-title">
      <div className="modal-header">
        <h3 id="approval-title">{title}</h3>
        <button type="button" className="btn-cerrar" aria-label="Cerrar" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
      </div>
      <form className="cliente-form" onSubmit={event => {
        event.preventDefault();
        onApprove(Object.fromEntries(new FormData(event.currentTarget)));
      }}>
        <p>Un administrador debe autorizar esta operación con su cuenta.</p>
        {error && <p role="alert" className="rib-error">{error}</p>}
        <div className="form-group">
          <label htmlFor="approval-email">Correo del administrador *</label>
          <input id="approval-email" name="adminEmail" type="email" autoComplete="off" maxLength={254} required />
        </div>
        <div className="form-group">
          <label htmlFor="approval-password">Contraseña del administrador *</label>
          <input id="approval-password" name="adminPassword" type="password" autoComplete="off" maxLength={500} required />
        </div>
        {error?.toLowerCase().includes('código de verificación') && <div className="form-group">
          <label htmlFor="approval-code">Código del autenticador o de recuperación</label>
          <input id="approval-code" name="adminCodigo" autoComplete="one-time-code" maxLength={40} required />
        </div>}
        <div className="modal-footer">
          <button type="button" className="btn-cancelar" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-guardar" disabled={busy}>Autorizar</button>
        </div>
      </form>
    </div>
  </Ventana>;
}
