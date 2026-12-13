import { useEffect, useId, useRef, useState } from 'react';
import { ArchiveRestore, UserCheck } from 'lucide-react';

export default function RestoreButton({ disabled, onClick, nombre, empleados = false }) {
  const [confirmar, setConfirmar] = useState(false);
  const dialog = useRef(null);
  const id = useId();
  const Icon = empleados ? UserCheck : ArchiveRestore;
  useEffect(() => { if (confirmar) dialog.current.showModal(); }, [confirmar]);
  const label = nombre ? 'Reactivar ' + nombre : 'Reactivar registro';
  return <>
    <button type="button" className="btn-accion catalog-positive-action" title={label} aria-label={label}
      disabled={disabled} onClick={() => setConfirmar(true)}><Icon size={16} aria-hidden="true" /></button>
    {confirmar && <dialog ref={dialog} className="modal-content rib-native-dialog" aria-labelledby={id}
      onCancel={() => setConfirmar(false)}>
      <header className="modal-header"><h3 id={id}>{label}</h3></header>
      <p>El registro volverá a aparecer entre los activos.</p>
      <div className="modal-footer">
        <button type="button" className="btn-cancelar" onClick={() => setConfirmar(false)}>Cancelar</button>
        <button type="button" className="btn-guardar" onClick={() => { setConfirmar(false); onClick(); }}>Reactivar</button>
      </div>
    </dialog>}
  </>;
}
