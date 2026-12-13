import { useState } from 'react';
import Dialogo from './Dialogo.jsx';
import { Estado, Folio } from './Indicadores.jsx';
import { formatMoney } from '../utils/fields.js';
import { fechaMexico, prepararReporte } from '../reports/datos.js';

export default function DetalleVenta({ venta, onClose }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function exportar() {
    setBusy(true);
    setError('');
    try {
      const { descargarPDF } = await import('../reports/pdf.js');
      await descargarPDF(prepararReporte('venta', venta.items, venta));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <Dialogo titulo={'Detalle de venta #' + String(venta.id_venta).padStart(3, '0')} onClose={onClose}>
    <dl className="rib-detail">
      <div><dt>Folio</dt><dd><Folio id={venta.id_venta} /></dd></div>
      <div><dt>Fecha</dt><dd>{fechaMexico(venta.fecha)}</dd></div>
      <div><dt>Cliente</dt><dd>{venta.cliente_nombre}</dd></div>
      <div><dt>Empleado</dt><dd>{venta.empleado || 'Sin registro'}</dd></div>
      <div><dt>Método de pago</dt><dd>{venta.metodo_pago}</dd></div>
      <div><dt>Estado</dt><dd><Estado valor={venta.estado} /></dd></div>
      {venta.fecha_cancelacion && <div><dt>Cancelada el</dt><dd>{fechaMexico(venta.fecha_cancelacion)}</dd></div>}
    </dl>
    <div className="rib-scroll"><table className="rib-table"><thead><tr>
      <th>Producto o servicio</th><th>Categoría</th><th>Tipo</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th>
    </tr></thead><tbody>{venta.items.map(item => <tr key={item.id_item}>
      <td>{item.nombre}</td><td>{item.categoria || "—"}</td><td>{item.tipo || "—"}</td><td>{item.cantidad}</td><td>{formatMoney(item.precio)}</td><td>{formatMoney(item.subtotal)}</td>
    </tr>)}</tbody></table></div>
    <p><strong>Total {formatMoney(venta.total)}</strong></p>
    {error && <p className="rib-error" role="alert">{error}</p>}
    <footer className="rib-dialog-actions"><button className="rib-outline" onClick={onClose}>Cerrar</button>
      <button className="rib-primary" onClick={exportar} disabled={busy}>Descargar PDF</button></footer>
  </Dialogo>;
}
