import { Estado, Folio } from '../../components/Indicadores.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import CatalogFilters from '../../components/CatalogFilters.jsx';
import Inactivos from '../../components/Inactivos.jsx';
import RestoreButton from '../../components/RestoreButton.jsx';
import useCatalog from '../../hooks/useCatalog.js';
import useInventory from '../../hooks/useInventory.js';
import { useRecords } from '../../hooks/useRecords.js';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import FormularioProveedor from '../../formularios/FormularioProveedor.jsx';
import FormularioPedido from '../../formularios/FormularioPedido.jsx';
import FormularioRecepcion from '../../formularios/FormularioRecepcion.jsx';
import DetallePedido from '../../components/Modals/DetallePedido.jsx'; // Importa el modal de detalles
import './Proveedores.css';

function Proveedores() {
  const [confirmar, confirmacion] = useConfirmacion();
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: proveedores, error, busy, change } = useRecords('proveedores');

  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => admin && params.has('nuevo'));
  const cerrarModal = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); };
  const [proveedorEditando, setProveedorEditando] = useState(null);
  const [pedidoDetalle, setPedidoDetalle] = useState(null);

  const orders = useRecords('pedidos');
  const inventory = useInventory();
  const pedidos = orders.rows;
  const [pedidoFormulario, setPedidoFormulario] = useState(null);
  const [pedidoRecepcion, setPedidoRecepcion] = useState(null);

  const abrirModalCrear = () => { setProveedorEditando(null); setMostrarModal(true); };
  const abrirModalEditar = (prov) => { setProveedorEditando(prov); setMostrarModal(true); };

  const handleGuardar = async data => {
    if (await change(proveedorEditando ? 'PUT' : 'POST', proveedorEditando?.id, data)) cerrarModal();
  };
  const handleEliminar = async id => {
    if (await confirmar('¿Dar de baja este registro? Se conservará su historial.')) await change('DELETE', id);
  };

  const handleGuardarPedido = async data => {
    if (await orders.change(pedidoFormulario.id ? 'PUT' : 'POST', pedidoFormulario.id, data)) setPedidoFormulario(null);
  };

  const catalog = useCatalog(proveedores, p => [p.empresa, p.contacto, p.telefono, p.ciudad], [
    { key: 'company', label: 'Empresa', value: p => p.empresa },
    { key: 'contact', label: 'Contacto', value: p => p.contacto },
    { key: 'city', label: 'Ciudad', value: p => p.ciudad },
  ]);
  const [city, setCity] = useState('');
  const cities = [...new Set(proveedores.map(provider => provider.ciudad).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'es-MX'));
  const results = catalog.results.filter(provider => !city || provider.ciudad === city);

  return (
    <div className="proveedor-container rib-card admin-card">{confirmacion}
      {(error || inventory.error || (!pedidoFormulario && !pedidoRecepcion && orders.error)) &&
        <p className="rib-error" role="alert">{error || inventory.error || orders.error}</p>}
      {busy && <p role="status">Cargando…</p>}
      {/* ENCABEZADO CON DOS BOTONES */}
      <div className="proveedor-header catalog-header">
        <h2>Gestión de Proveedores</h2>
        <div className="catalog-actions">
          {admin && <button className="btn-agregar" onClick={abrirModalCrear} style={{ background: '#fff', color: '#2563eb', border: '1px solid #2563eb' }}>
            <Plus size={18} /> Nuevo Proveedor
          </button>}
          {admin && <button className="btn-agregar" disabled={busy || inventory.busy || orders.busy} onClick={() => setPedidoFormulario({})}>
            <Plus size={18} /> Registrar Pedido
          </button>}
        </div>
      </div>

      <div className="catalog-toolbar">

        <CatalogFilters catalog={catalog} placeholder="Buscar proveedores">
          <select aria-label="Ciudad" value={city} onChange={event => setCity(event.target.value)}>
            <option value="">Todas las ciudades</option>
            {cities.map(name => <option key={name}>{name}</option>)}
          </select>
        </CatalogFilters>
      </div>
      {!busy && results.length === 0 && <p className="catalog-empty" role="status">No se encontraron registros.</p>}
      {/* TABLA DE PROVEEDORES */}
      <div className="tabla-container">
        <table className="tabla-proveedores">
          <thead>
            <tr><th>Folio</th><th>Empresa</th><th>Contacto</th><th>Teléfono</th><th>Ciudad</th>{admin && <><th>Estado</th><th>Acciones</th></>}</tr>
          </thead>
          <tbody>
            {results.map((p) => (
              <tr key={p.id}><td><Folio id={p.id} /></td>
                <td>{p.empresa}</td>
                <td>{p.contacto}</td>
                <td>{p.telefono}</td>
                <td>{p.ciudad || '—'}</td>
                {admin && <><td><Estado valor={p.activo ? "Activo" : "Inactivo"} /></td><td className="acciones">
                  {admin && <button className="btn-accion btn-editar" onClick={() => abrirModalEditar(p)}><Edit size={16} /></button>}
                  {p.activo ? <button className="btn-accion btn-eliminar" title="Desactivar proveedor" onClick={() => handleEliminar(p.id)}><Trash2 size={16} /></button> : <RestoreButton disabled={busy} onClick={() => change("PATCH", p.id, { activo: true })} />}
                </td></>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {admin && <Inactivos titulo="Proveedores inactivos" rows={catalog.archivedResults.filter(row => !city || row.ciudad === city)} columns={[['Empresa','empresa'],['Contacto','contacto'],['Ciudad','ciudad']]}
      identify={row => row.id} change={change} busy={busy} />}

      {/* SECCIÓN DE PEDIDOS AGENDADOS */}
      <div style={{ marginTop: '40px' }}>
        <h3 style={{ color: '#1e293b', marginBottom: '16px' }}>Pedidos Agendados</h3>
        {pedidos.length === 0 ? (
          <p style={{ color: '#64748b' }}>No hay pedidos agendados.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '16px' }}>
            {pedidos.map(pedido => (
              <div key={pedido.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong style={{ color: '#1e293b' }}>Pedido <Folio id={pedido.id} /> · {pedido.proveedor}</strong>
                  <Estado valor={pedido.estado} />
                </div>

                <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '8px' }}>
                  <span>Llega: <strong>{new Date(pedido.fechaEntrega).toLocaleString("es-MX")}</strong></span>
                </div>

                <ul style={{ listStyle: 'none', padding: '0', margin: '0 0 8px 0', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                  {pedido.productos && pedido.productos.map(prod => (
                    <li key={prod.id} style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '4px' }}>
                      • {prod.nombre} <span>({prod.cantidad == null ? prod.unidad : prod.cantidad + ' ' + prod.unidad})</span>
                      {prod.cantidad_recibida != null && <span> · Recibido: {prod.cantidad_recibida} {prod.unidad} · Diferencia: {Number((prod.cantidad_recibida - prod.cantidad).toFixed(3))}</span>}
                    </li>
                  ))}
                </ul>

                <div style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '0.9rem', color: '#1e293b', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                  Total: ${pedido.costoTotal ? pedido.costoTotal.toFixed(2) : '0.00'}
                </div>

                {/* BOTÓN DE VER DETALLES */}
                <button
                  onClick={() => setPedidoDetalle(pedido)}
                  style={{ width: '100%', marginTop: '12px', padding: '8px', background: '#f1f5f9', color: '#1e293b', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: '500', fontSize: '0.85rem' }}
                >
                  Ver detalles
                </button>
                {admin && pedido.activo && pedido.estado === 'En tránsito' && <div className="rib-actions">
                  <button disabled={orders.busy || inventory.busy} onClick={() => setPedidoFormulario(pedido)}>Editar pedido</button>
                  <button disabled={orders.busy} onClick={() => setPedidoRecepcion(pedido)}>Recibir pedido</button>
                  <button disabled={orders.busy} onClick={async () => { if (await confirmar("¿Cancelar este pedido?")) await orders.change('PATCH', pedido.id, { estado: 'Cancelado' }); }}>Cancelar pedido</button>
                </div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DE PROVEEDOR */}
      {mostrarModal && <FormularioProveedor error={error} busy={busy}

        onClose={cerrarModal}
        onSave={handleGuardar}
        proveedorEditando={proveedorEditando}
      />}

      {/* MODAL DE PEDIDO */}
      {pedidoFormulario && <FormularioPedido key={pedidoFormulario.id ?? 'nuevo'} error={orders.error} busy={orders.busy}
        pedido={pedidoFormulario}
        onClose={() => setPedidoFormulario(null)}
        onSave={handleGuardarPedido}
        proveedores={proveedores.filter(p => p.activo)}
        articulos={inventory.articulos}
      />}
      {pedidoRecepcion && <FormularioRecepcion pedido={pedidoRecepcion} busy={orders.busy} error={orders.error}
        onClose={() => setPedidoRecepcion(null)}
        onCompletar={() => { setPedidoFormulario(pedidoRecepcion); setPedidoRecepcion(null); }}
        onSave={async partidas => {
          if (await orders.change('PATCH', pedidoRecepcion.id, { estado: 'Recibido', partidas })) setPedidoRecepcion(null);
        }} />}

      {/* MODAL DE DETALLES DEL PEDIDO */}
      <DetallePedido
        mostrarModal={!!pedidoDetalle}
        onClose={() => setPedidoDetalle(null)}
        pedido={pedidoDetalle}
      />
    </div>
  );
}
export default Proveedores;
