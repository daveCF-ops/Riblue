import { useState } from 'react';

export default function FormularioRecepcion({ pedido, busy, error, onClose, onSave }) {
  const [cantidades, setCantidades] = useState(() =>
    Object.fromEntries(pedido.productos.map(line => [line.id, line.cantidad ?? ''])));
  const incompletas = pedido.productos.filter(line => Boolean(line.id_insumo) === Boolean(line.id_producto) || !(line.cantidad > 0));
  const vinculado = pedido.productos.length > 0 && incompletas.length === 0;

  function guardar(event) {
    event.preventDefault();
    onSave(pedido.productos.map(line => ({ id: line.id, cantidad: cantidades[line.id] })));
  }

  return <div className="modal-overlay pedido-overlay">
    <div className="modal-content pedido-modal" role="dialog" aria-modal="true" aria-labelledby="recepcion-titulo">
      <div className="modal-header"><h3 id="recepcion-titulo">Recibir pedido de {pedido.proveedor}</h3></div>
      <form className="categoria-form" onSubmit={guardar}>
        {error && <p className="rib-error" role="alert">{error}</p>}
        {vinculado ? <>
          <p>Confirma las cantidades que llegaron. Al guardar se actualizan las existencias y se cierra el pedido.</p>
          <div className="pedido-partidas">
            {pedido.productos.map(line => <label key={line.id} className="form-group">
              {line.nombre} · Pedido: {line.cantidad} {line.unidad}
              <input type="number" min="0" max="100000000" step={line.id_producto ? '1' : '0.001'}
                value={cantidades[line.id]} required onChange={e => setCantidades(values => ({ ...values, [line.id]: e.target.value }))} />
            </label>)}
          </div>
        </> : <p className="rib-error" role="alert">{incompletas.length ? 'Partidas pendientes: ' + incompletas.map(line => line.nombre).join(', ') + '. ' : ''}Abre Editar pedido, selecciona el artículo de inventario y captura la cantidad pedida.</p>}
        <div className="modal-footer">
          <button type="button" className="btn-cancelar" disabled={busy} onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-guardar" disabled={busy || !vinculado}>Confirmar recepción</button>
        </div>
      </form>
    </div>
  </div>;
}
