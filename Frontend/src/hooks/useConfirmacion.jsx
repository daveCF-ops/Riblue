import { useState } from 'react';
import Dialogo from '../components/Dialogo.jsx';

export default function useConfirmacion() {
  const [solicitud, setSolicitud] = useState(null);
  function terminar(valor) {
    solicitud.resolve(valor);
    setSolicitud(null);
  }
  return [
    mensaje => new Promise(resolve => setSolicitud({ mensaje, resolve })),
    solicitud && <Dialogo titulo="Confirmar acción" onClose={() => terminar(false)}>
      <p>{solicitud.mensaje}</p>
      <footer className="rib-dialog-actions">
        <button className="rib-outline" autoFocus onClick={() => terminar(false)}>Cancelar</button>
        <button className="rib-primary" onClick={() => terminar(true)}>Confirmar</button>
      </footer>
    </Dialogo>,
  ];
}
