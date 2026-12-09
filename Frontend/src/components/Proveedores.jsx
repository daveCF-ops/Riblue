import CatalogFilters from './CatalogFilters';
import CatalogSections from './CatalogSections';
import RestoreButton from './RestoreButton';
import useCatalog from './useCatalog';
import { useRecords } from '../api';
import { useOutletContext, useSearchParams } from 'react-router-dom';
/* eslint-disable */
import React, { useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import FormularioProveedor from './Modals/FormularioProveedor';
import FormularioPedido from './Modals/FormularioPedido';
import DetallePedido from './Modals/DetallePedido'; // Importa el modal de detalles
import './Proveedores.css';

function Proveedores() {
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: proveedores, error, busy, change } = useRecords('proveedores');
  
  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => admin && params.has('nuevo'));
  const cerrarModal = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); };
  const [proveedorEditando, setProveedorEditando] = useState(null);
  const [pedidoDetalle, setPedidoDetalle] = useState(null);

  const orders = useRecords('pedidos');
  const pedidos = orders.rows;
  const [mostrarModalPedido, setMostrarModalPedido] = useState(false);

  const abrirModalCrear = () => { setProveedorEditando(null); setMostrarModal(true); };
  const abrirModalEditar = (prov) => { setProveedorEditando(prov); setMostrarModal(true); };

  const handleGuardar = async data => {
    if (await change(proveedorEditando ? 'PUT' : 'POST', proveedorEditando?.id, data)) cerrarModal();
  };
  const handleEliminar = async id => {
    if (window.confirm('¿Eliminar este registro?')) await change('DELETE', id);
  };

  const handleGuardarPedido = async data => {
    if (await orders.change('POST', null, data)) setMostrarModalPedido(false);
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
    <div className="proveedor-container">
      {(error || orders.error) && <p className="rib-error" role="alert">{error || orders.error}</p>}
      {busy && <p role="status">Cargando…</p>}
      {/* ENCABEZADO CON DOS BOTONES */}
      <div className="proveedor-header catalog-header">
        <h2>Gestión de Proveedores</h2>
        <div className="catalog-actions">
          {admin && <button className="btn-agregar" onClick={abrirModalCrear} style={{ background: '#fff', color: '#2563eb', border: '1px solid #2563eb' }}>
            <Plus size={18} /> Nuevo Proveedor
          </button>}
          {admin && <button className="btn-agregar" onClick={() => setMostrarModalPedido(true)}>
            <Plus size={18} /> Registrar Pedido
          </button>}
        </div>
      </div>

      <div className="catalog-toolbar">
        {admin && <CatalogSections catalog={catalog} />}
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
            <tr><th>Empresa</th><th>Contacto</th><th>Teléfono</th><th>Ciudad</th>{admin && <><th>Estado</th><th>Acciones</th></>}</tr>
          </thead>
          <tbody>
            {results.map((p) => (
              <tr key={p.id}>
                <td>{p.empresa}</td>
                <td>{p.contacto}</td>
                <td>{p.telefono}</td>
                <td>{p.ciudad || '—'}</td>
                {admin && <><td>{p.activo ? "Activo" : "Inactivo"}</td><td className="acciones">
                  {admin && <button className="btn-accion btn-editar" onClick={() => abrirModalEditar(p)}><Edit size={16} /></button>}
                  {p.activo ? <button className="btn-accion btn-eliminar" title="Desactivar proveedor" onClick={() => handleEliminar(p.id)}><Trash2 size={16} /></button> : <RestoreButton disabled={busy} onClick={() => change("PATCH", p.id, { activo: true })} />}
                </td></>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* SECCIÓN DE PEDIDOS AGENDADOS */}
      <div style={{ marginTop: '40px' }}>
        <h3 style={{ color: '#1e293b', marginBottom: '16px' }}>Pedidos Agendados</h3>
        {pedidos.length === 0 ? (
          <p style={{ color: '#64748b' }}>No hay pedidos agendados.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
            {pedidos.map(pedido => (
              <div key={pedido.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong style={{ color: '#1e293b' }}>Pedido a {pedido.proveedor}</strong>
                  <span style={{ fontSize: '0.75rem', background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '12px', fontWeight: '600' }}>
                    {pedido.estado}
                  </span>
                </div>

                <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '8px' }}>
                  <span>Llega: <strong>{new Date(pedido.fechaEntrega).toLocaleString("es-MX")}</strong></span>
                </div>

                <ul style={{ listStyle: 'none', padding: '0', margin: '0 0 8px 0', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                  {pedido.productos && pedido.productos.map(prod => (
                    <li key={prod.id} style={{ fontSize: '0.8rem', color: '#475569', marginBottom: '4px' }}>
                      • {prod.nombre} <span style={{ color: '#94a3b8' }}>({prod.unidad})</span>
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
                {admin && pedido.estado === 'En tránsito' && <div className="rib-actions">
                  <button disabled={orders.busy} onClick={() => orders.change('PATCH', pedido.id, { estado: 'Recibido' })}>Marcar recibido</button>
                  <button disabled={orders.busy} onClick={() => orders.change('PATCH', pedido.id, { estado: 'Cancelado' })}>Cancelar pedido</button>
                </div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL DE PROVEEDOR */}
      <FormularioProveedor error={error} busy={busy} 
        mostrarModal={mostrarModal} 
        onClose={cerrarModal} 
        onSave={handleGuardar} 
        proveedorEditando={proveedorEditando} 
      />

      {/* MODAL DE PEDIDO */}
      <FormularioPedido error={orders.error} busy={orders.busy} 
        mostrarModal={mostrarModalPedido}
        onClose={() => setMostrarModalPedido(false)}
        onSave={handleGuardarPedido}
        proveedores={proveedores.filter(p => p.activo)}
      />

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
