import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Cerrar() {
  return <button type="button" className="btn-cerrar" aria-label="Cerrar"
    onClick={event => event.currentTarget.closest('dialog').requestClose()}><X size={20} /></button>;
}

export default function Ventana({ children }) {
  const ref = useRef(null);
  const cancelar = () => ref.current.querySelector('.btn-cancelar')?.click();
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.setAttribute('aria-label', dialog.querySelector('h3')?.textContent || 'Formulario');
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className="rib-window" ref={ref} onCancel={event => { event.preventDefault(); cancelar(); }}>
    {children}
  </dialog>;
}
