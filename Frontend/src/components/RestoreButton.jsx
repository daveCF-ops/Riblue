import { useState } from 'react';
import { ArchiveRestore, UserCheck } from 'lucide-react';
import Dialogo from './Dialogo.jsx';

export default function RestoreButton({ disabled, onClick, nombre, empleados = false }) {
  const [confirmar, setConfirmar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const Icon = empleados ? UserCheck : ArchiveRestore;
  const label = nombre ? 'Reactivar ' + nombre : 'Reactivar registro';
  const close = () => { if (!guardando) setConfirmar(false); };

  return <>
    <button type="button" className="btn-accion catalog-positive-action" title={label} aria-label={label}
      disabled={disabled} onClick={() => setConfirmar(true)}><Icon size={16} aria-hidden="true" /></button>
    {confirmar && <Dialogo titulo={label} onClose={close}>
      <p>El registro volverá a aparecer entre los activos.</p>
      <div className="rib-dialog-actions">
        <button type="button" className="btn-cancelar" autoFocus disabled={guardando} onClick={close}>Cancelar</button>
        <button type="button" className="btn-guardar" disabled={guardando} onClick={async () => {
          setGuardando(true);
          try { await onClick(); }
          finally { setGuardando(false); setConfirmar(false); }
        }}>Reactivar</button>
      </div>
    </Dialogo>}
  </>;
}
