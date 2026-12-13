import { X } from 'lucide-react';
import '../pages/Categorias/Categorias.css';

export default function FormularioTipo({ error, busy, mostrarModal, onClose, onSave, tipoEditando }) {
  if (!mostrarModal) return null;

  function handleSubmit(event) {
    event.preventDefault();
    onSave(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="tipo-form-title">
        <div className="modal-header">
          <h3 id="tipo-form-title">{tipoEditando ? 'Editar tipo' : 'Nuevo tipo'}</h3>
          <button type="button" className="btn-cerrar" aria-label="Cerrar" onClick={onClose}><X size={20} /></button>
        </div>
        <form className="categoria-form" key={tipoEditando?.id ?? 'nuevo'} onSubmit={handleSubmit}>
          {error && <p className="rib-error" role="alert">{error}</p>}
          <div className="form-group">
            <label htmlFor="tipo-nombre">Nombre *</label>
            <input id="tipo-nombre" name="nombre" defaultValue={tipoEditando?.nombre} maxLength={500} required
              onChange={event => { event.currentTarget.value = event.currentTarget.value.toUpperCase(); }} />
          </div>
          <div className="form-group">
            <label htmlFor="tipo-descripcion">Descripción</label>
            <textarea id="tipo-descripcion" name="descripcion" defaultValue={tipoEditando?.descripcion}
              rows={3} maxLength={500} />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-cancelar" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-guardar" disabled={busy}>Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
