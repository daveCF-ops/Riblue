import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';

export default function Dialogo({ titulo, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className="rib-dialog" aria-label={titulo} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="modal-header"><h3>{titulo}</h3><button className="btn-cerrar" type="button" aria-label="Cerrar" onClick={onClose}><X size={20} /></button></header>
    <div className="rib-dialog-body">{children}</div>
  </dialog>;
}
