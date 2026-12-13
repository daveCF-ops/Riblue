import Ventana, { Cerrar } from '../../components/Ventana.jsx';
import { Estado, Folio } from '../../components/Indicadores.jsx';
import Inactivos from '../../components/Inactivos.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import { useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { FlaskConical, Plus, Trash2 } from 'lucide-react';
import { api } from '../../api/client.js';
import useInventory from '../../hooks/useInventory.js';
import '../Proveedores/Proveedores.css';
import '../Categorias/Categorias.css';

export default function Almacen() {
  const [revision, setRevision] = useState(0);
  return <Inventario key={revision} onElaborado={() => setRevision(value => value + 1)} />;
}

function Inventario({ onElaborado }) {
  const { rol } = useOutletContext();
  const admin = rol === 'Administrador';
  const [confirmar, confirmacion] = useConfirmacion();
  const { ingredients, insumos, venta, articulos, busy, error } = useInventory();
  const [modal, setModal] = useState('');
  const [saving, setSaving] = useState(false);
  const [productionError, setProductionError] = useState('');
  const [resultado, setResultado] = useState('');
  const [consumos, setConsumos] = useState([{ id: '', cantidad: '' }]);
  const referencia = useRef('');
  const output = articulos.find(item => item.clave === resultado);

  function abrirElaboracion() {
    referencia.current = crypto.randomUUID();
    setResultado('');
    setConsumos([{ id: '', cantidad: '' }]);
    setProductionError('');
    setModal('elaboracion');
  }

  function editarConsumo(index, update) {
    setConsumos(rows => rows.map((row, i) => i === index ? { ...row, ...update } : row));
  }

  async function elaborar(event) {
    event.preventDefault();
    if (saving) return;
    const cantidad = new FormData(event.currentTarget).get('cantidad');
    setSaving(true);
    setProductionError('');
    try {
      await api('elaboraciones', 'POST', {
        referencia: referencia.current,
        resultado: { ...output.destino, cantidad },
        insumos: consumos.map(row => ({ id_insumo: Number(row.id), cantidad: row.cantidad })),
      });
      onElaborado();
    } catch (err) {
      setProductionError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return <div className="proveedor-container rib-card admin-card">{confirmacion}
    <div className="proveedor-header catalog-header">
      <h2>Inventario de almacén</h2>
      {admin && <div className="catalog-actions">
        <button className="btn-agregar" onClick={() => setModal('insumo')}><Plus size={18} /> Nuevo insumo</button>
        <button className="btn-agregar" disabled={busy || !insumos.length} onClick={abrirElaboracion}><FlaskConical size={18} /> Registrar elaboración</button>
      </div>}
    </div>
    {error && modal !== 'insumo' && <p className="rib-error" role="alert">{error}</p>}
    {busy && <p role="status">Cargando existencias…</p>}
    <section>
      <h3>Insumos y preparaciones</h3>
      <Existencias items={insumos} vacio="Aún no hay insumos registrados." accion={admin ? item =>
        <button className="btn-accion btn-eliminar" aria-label={'Desactivar ' + item.nombre} disabled={ingredients.busy} onClick={async () => {
          if (await confirmar('¿Desactivar el insumo «' + item.nombre + '»?')) await ingredients.change('DELETE', item.id);
        }}><Trash2 size={16} /></button> : undefined} />
      {admin && <Inactivos titulo="Insumos inactivos" rows={ingredients.rows.filter(item => !item.activo)}
        columns={[['Insumo','nombre'], ['Unidad','unidad']]} identify={row => row.id} change={ingredients.change} busy={ingredients.busy} />}
    </section>
    <section>
      <h3>Productos de venta</h3>
      <Existencias items={venta} vacio="Aún no hay productos con existencias en el catálogo." />
      <div className="rib-actions"><Link to="/productos">Ir al catálogo de productos</Link></div>
    </section>
    {modal === 'insumo' && <Ventana>
      <div className="modal-content pedido-modal" aria-labelledby="insumo-titulo">
        <div className="modal-header"><h3 id="insumo-titulo">Nuevo insumo o preparación</h3><Cerrar /></div>
        <form className="categoria-form" onSubmit={async event => {
          event.preventDefault();
          const data = Object.fromEntries(new FormData(event.currentTarget));
          if (await ingredients.change('POST', null, data)) setModal('');
        }}>
          {ingredients.error && <p className="rib-error" role="alert">{ingredients.error}</p>}
          <label className="form-group">Nombre<input name="nombre" placeholder="Ej. Mango o concentrado de mango" maxLength={191} required /></label>
          <div className="pedido-campos">
            <label className="form-group">Unidad de inventario<input name="unidad" placeholder="Ej. kg, litro o pieza" maxLength={50} required /></label>
            <label className="form-group">Existencia inicial<input name="existencia" type="number" defaultValue="0" min="0" max="100000000" step="0.001" required /></label>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-cancelar" disabled={ingredients.busy} onClick={() => setModal('')}>Cancelar</button>
            <button className="btn-guardar" disabled={ingredients.busy}>Guardar insumo</button>
          </div>
        </form>
      </div>
    </Ventana>}
    {modal === 'elaboracion' && <Ventana>
      <div className="modal-content pedido-modal" aria-labelledby="elaboracion-titulo">
        <div className="modal-header"><h3 id="elaboracion-titulo">Registrar elaboración</h3><Cerrar /></div>
        <form className="categoria-form" onSubmit={elaborar}>
          {productionError && <p className="rib-error" role="alert">{productionError}</p>}
          <div className="pedido-campos">
            <label className="form-group">Artículo elaborado
              <select value={resultado} onChange={event => setResultado(event.target.value)} required>
                <option value="" disabled>Selecciona el resultado</option>
                {articulos.map(item => <option key={item.clave} value={item.clave}>{item.tipo} · {item.nombre}</option>)}
              </select>
            </label>
            <label className="form-group">Cantidad elaborada{output ? ' (' + output.unidad + ')' : ''}
              <input name="cantidad" type="number" min={output?.destino.id_producto ? '1' : '0.001'} max="100000000"
                step={output?.destino.id_producto ? '1' : '0.001'} required />
            </label>
          </div>
          <div className="pedido-partidas">
            <h4>Insumos utilizados</h4>
            {consumos.map((row, index) => {
              const item = insumos.find(input => String(input.id) === row.id);
              return <div className="pedido-campos" key={index}>
                <label className="form-group">Insumo
                  <select value={row.id} onChange={e => editarConsumo(index, { id: e.target.value, cantidad: '' })} required>
                    <option value="" disabled>Selecciona un insumo</option>
                    {insumos.filter(input => input.clave !== resultado).map(input =>
                      <option key={input.id} value={input.id}>{input.nombre} · {input.existencia} {input.unidad}</option>)}
                  </select>
                </label>
                <label className="form-group">Cantidad utilizada{item ? ' (' + item.unidad + ')' : ''}
                  <input type="number" min="0.001" max={item?.existencia ?? 100000000} step="0.001" required value={row.cantidad}
                    onChange={e => editarConsumo(index, { cantidad: e.target.value })} />
                </label>
                <button type="button" className="btn-accion btn-eliminar" aria-label={'Quitar insumo ' + (index + 1)} disabled={consumos.length === 1}
                  onClick={() => setConsumos(rows => rows.filter((_, i) => i !== index))}><Trash2 size={18} /></button>
              </div>;
            })}
            <button type="button" className="btn-agregar" disabled={consumos.length >= 100}
              onClick={() => setConsumos(rows => [...rows, { id: '', cantidad: '' }])}><Plus size={18} /> Agregar insumo</button>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-cancelar" disabled={saving} onClick={() => setModal('')}>Cancelar</button>
            <button className="btn-guardar" disabled={saving}>Guardar elaboración</button>
          </div>
        </form>
      </div>
    </Ventana>}
  </div>;
}

function Existencias({ items, vacio, accion }) {
  if (!items.length) return <p className="catalog-empty">{vacio}</p>;
  return <div className="tabla-container">
    <table className="tabla-proveedores">
      <thead><tr><th>Folio</th><th>Artículo</th><th>Unidad</th><th>Existencia</th><th>Estado</th>{accion && <th>Acción</th>}</tr></thead>
      <tbody>{items.map(item => <tr key={item.clave}><td><Folio id={item.id} /></td><td>{item.nombre}</td><td>{item.unidad}</td><td>{item.existencia ?? 0}</td><td><Estado valor={item.existencia <= 0 ? "Agotado" : item.existencia <= 5 ? "Stock bajo" : "Disponible"} /></td>{accion && <td>{accion(item)}</td>}</tr>)}</tbody>
    </table>
  </div>;
}
