import Ventana, { Cerrar } from '../components/Ventana.jsx';
import { useState } from 'react';

export default function FormularioRecepcion({ pedido, busy, error, onClose, onSave, onCompletar }) {
  const [cantidades, setCantidades] = useState(() =>
    Object.fromEntries(pedido.productos.map(line => [line.id, line.cantidad ?? ''])));
  const incompletas = pedido.productos.filter(line => Boolean(line.id_insumo) === Boolean(line.id_producto) || !(line.cantidad > 0));
  const vinculado = pedido.productos.length > 0 && incompletas.length === 0;

  function guardar(event) {
    event.preventDefault();
    onSave(pedido.productos.map(line => ({ id: line.id, cantidad: cantidades[line.id] })));
  }

  return <Ventana>
    <div className="modal-content pedido-modal" aria-labelledby="recepcion-titulo">
      <div className="modal-header"><h3 id="recepcion-titulo">Recibir pedido de {pedido.proveedor}</h3><Cerrar /></div>
      <form className="categoria-form" onSubmit={guardar}>
        {error && <p className="rib-error" role="alert">{error}</p>}
        {vinculado ? <>
          <p>Confirma las cantidades que llegaron. Al guardar se actualizan las existencias y se cierra el pedido.</p>
          <div className="rib-scroll"><table className="rib-table">
            <thead><tr><th>Artículo</th><th>Pedido</th><th>Recibido</th><th>Diferencia</th></tr></thead>
            <tbody>{pedido.productos.map(line => <tr key={line.id}>
              <td>{line.nombre}</td><td>{line.cantidad} {line.unidad}</td>
              <td><input type="number" min="0" max="100000000" step={line.id_producto ? '1' : '0.001'}
                aria-label={'Cantidad recibida de ' + line.nombre}
                value={cantidades[line.id]} required onChange={e => setCantidades(values => ({ ...values, [line.id]: e.target.value }))} /></td>
              <td>{cantidades[line.id] === '' ? '—' : Number((Number(cantidades[line.id]) - line.cantidad).toFixed(3))}</td>
            </tr>)}</tbody>
          </table></div>
        </> : <>
          <p className="rib-error" role="alert">Completa las partidas del pedido antes de recibirlo.</p>
          {incompletas.length > 0 && <div className="rib-scroll"><table className="rib-table">
            <thead><tr><th>Partida</th><th>Información pendiente</th></tr></thead>
            <tbody>{incompletas.map(line => <tr key={line.id}><td>{line.nombre}</td><td>{[
              Boolean(line.id_insumo) === Boolean(line.id_producto) && 'Artículo de inventario',
              !(line.cantidad > 0) && 'Cantidad pedida',
            ].filter(Boolean).join(' · ')}</td></tr>)}</tbody>
          </table></div>}
        </>}
        <div className="modal-footer">
          <button type="button" className="btn-cancelar" disabled={busy} onClick={onClose}>Cancelar</button>
          {!vinculado && <button type="button" className="btn-guardar" disabled={busy} onClick={onCompletar}>Completar pedido</button>}
          {vinculado && <button type="submit" className="btn-guardar" disabled={busy || !vinculado}>Confirmar recepción</button>}
        </div>
      </form>
    </div>
  </Ventana>;
}
