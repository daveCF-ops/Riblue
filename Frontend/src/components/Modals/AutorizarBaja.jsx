export default function AutorizarBaja({ title, busy, error, onClose, onApprove }) {
  return <div className="modal-overlay">
    <form className="modal-content" role="dialog" aria-modal="true" aria-labelledby="approval-title"
      onSubmit={event => {
        event.preventDefault();
        onApprove(Object.fromEntries(new FormData(event.currentTarget)));
      }}>
      <h3 id="approval-title">{title}</h3>
      <p>Un administrador debe autorizar esta operación con su cuenta.</p>
      {error && <p role="alert" className="rib-error">{error}</p>}
      <div className="form-group">
        <label htmlFor="approval-email">Correo del administrador</label>
        <input id="approval-email" name="adminEmail" type="email" autoComplete="off" maxLength={254} required />
      </div>
      <div className="form-group">
        <label htmlFor="approval-password">Contraseña del administrador</label>
        <input id="approval-password" name="adminPassword" type="password" autoComplete="off" maxLength={500} required />
      </div>
      <div className="modal-footer">
        <button type="button" onClick={onClose}>Volver</button>
        <button type="submit" disabled={busy}>Autorizar</button>
      </div>
    </form>
  </div>;
}
