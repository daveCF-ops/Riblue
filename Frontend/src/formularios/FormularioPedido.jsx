import Ventana, { Cerrar } from '../components/Ventana.jsx';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatMoney } from '../utils/fields.js';
import '../pages/Categorias/Categorias.css';

export default function FormularioPedido({ error, busy, onClose, onSave, proveedores, pedido, articulos }) {
  const entrega = new Date(pedido.fechaEntrega);
  const entregaLocal = Number.isFinite(entrega.getTime())
    ? new Date(entrega.getTime() - entrega.getTimezoneOffset() * 60000).toISOString() : '';
  const [proveedor, setProveedor] = useState(String(pedido.id_proveedor ?? proveedores[0]?.id ?? ''));
  const [fecha, setFecha] = useState(entregaLocal.slice(0, 10));
  const [hora, setHora] = useState(entregaLocal.slice(11, 16) || '12:00');
  const [partidas, setPartidas] = useState(pedido.productos?.length ? pedido.productos.map(line => ({
    articulo: line.id_producto ? 'producto-' + line.id_producto : line.id_insumo ? 'insumo-' + line.id_insumo : '',
    cantidad: line.cantidad ?? '', costo: line.costo, anterior: line.nombre + ' · ' + line.unidad,
  })) : [{ articulo: '', cantidad: '', costo: '' }]);
  const proveedorActivo = proveedores.some(p => String(p.id) === proveedor);
  const total = partidas.reduce((sum, line) => sum + Math.round(Number(line.costo) * 100), 0) / 100;

  function editar(index, datos) {
    setPartidas(rows => rows.map((row, i) => i === index ? { ...row, ...datos } : row));
  }

  function guardar(event) {
    event.preventDefault();
    const fechaLocal = fecha + 'T' + hora;
    onSave({
      id_proveedor: Number(proveedor),
      fechaEntrega: fechaLocal === entregaLocal.slice(0, 16) ? pedido.fechaEntrega : new Date(fechaLocal).toISOString(),
      productos: partidas.map(line => ({
        ...articulos.find(item => item.clave === line.articulo).destino,
        cantidad: line.cantidad, costo: line.costo,
      })),
    });
  }

  return (
    <Ventana>
      <div className="modal-content pedido-modal" aria-labelledby="pedido-titulo">
        <div className="modal-header"><h3 id="pedido-titulo">{pedido.id ? 'Editar pedido a proveedor' : 'Agendar pedido a proveedor'}</h3><Cerrar /></div>
        <form className="categoria-form" onSubmit={guardar}>
          {error && <p className="rib-error" role="alert">{error}</p>}
          <div className="pedido-campos">
            <label className="form-group">Proveedor
              <select aria-label="Proveedor" value={proveedorActivo ? proveedor : ''} onChange={e => setProveedor(e.target.value)} required>
                <option value="" disabled>{proveedores.length ? 'Selecciona un proveedor' : 'Sin proveedores activos'}</option>
                {proveedores.map(p => <option key={p.id} value={p.id}>{p.empresa}</option>)}
              </select>
            </label>
            <label className="form-group">Fecha de entrega<input type="date" value={fecha} onChange={e => setFecha(e.target.value)} required /></label>
            <label className="form-group">Hora de entrega<input type="time" value={hora} onChange={e => setHora(e.target.value)} required /></label>
          </div>
          <div className="pedido-partidas">
            <h4>Artículos del pedido</h4>
            <p>Captura el total en la unidad de inventario. Si pides dos cajas de 12 helados, registra 24 piezas.</p>
            {!articulos.length && <p>Agrega un insumo en <Link to="/almacen">Almacén</Link> o un artículo en <Link to="/productos">Productos</Link> para registrar el pedido.</p>}
            {partidas.map((line, index) => {
              const item = articulos.find(article => article.clave === line.articulo);
              return <div className="pedido-linea" key={index}>
                <label className="form-group">Artículo
                  <select aria-label={'Artículo ' + (index + 1)} value={item?.clave ?? ''} onChange={e => editar(index, { articulo: e.target.value, cantidad: '' })} required>
                    <option value="" disabled>{line.anterior || 'Selecciona un artículo'}</option>
                    {articulos.map(article => <option key={article.clave} value={article.clave}>{article.tipo} · {article.nombre}</option>)}
                  </select>
                </label>
                <label className="form-group">Cantidad{item ? ' (' + item.unidad + ')' : ''}
                  <input aria-label={'Cantidad del artículo ' + (index + 1)} type="number" min={item?.destino.id_producto ? '1' : '0.001'}
                    step={item?.destino.id_producto ? '1' : '0.001'} max="100000000" value={line.cantidad}
                    onChange={e => editar(index, { cantidad: e.target.value })} required />
                </label>
                <label className="form-group">Costo total
                  <input aria-label={'Costo del artículo ' + (index + 1)} type="number" min="0" step="0.01" max="100000000"
                    value={line.costo} onChange={e => editar(index, { costo: e.target.value })} required />
                </label>
                <button type="button" className="btn-accion btn-eliminar" aria-label={'Quitar artículo ' + (index + 1)}
                  disabled={partidas.length === 1} onClick={() => setPartidas(rows => rows.filter((_, i) => i !== index))}><Trash2 size={18} /></button>
              </div>;
            })}
            <button type="button" className="btn-agregar" disabled={partidas.length >= 100}
              onClick={() => setPartidas(rows => [...rows, { articulo: '', cantidad: '', costo: '' }])}><Plus size={18} /> Agregar artículo</button>
          </div>
          <p className="pedido-total">Total del pedido: {formatMoney(total)}</p>
          <div className="modal-footer">
            <button type="button" className="btn-cancelar" disabled={busy} onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn-guardar" disabled={busy || !proveedorActivo || !articulos.length}>
              {pedido.id ? 'Guardar cambios' : 'Agendar pedido'}
            </button>
          </div>
        </form>
      </div>
    </Ventana>
  );
}
