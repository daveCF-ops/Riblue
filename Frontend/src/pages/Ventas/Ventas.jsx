import DetalleVenta from '../../components/DetalleVenta.jsx';
import { Estado, Folio } from '../../components/Indicadores.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import CatalogFilters from '../../components/CatalogFilters.jsx';
import CatalogSections from '../../components/CatalogSections.jsx';
import useCatalog from '../../hooks/useCatalog.js';
import AutorizarBaja from '../../formularios/AutorizarBaja.jsx';
import { useRecords } from '../../hooks/useRecords.js';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { PackageCheck, Plus, CircleX } from 'lucide-react'; // Importa los iconos de agregar y eliminar.
import { formatMoney } from '../../utils/fields.js';
import FormularioVenta from '../../formularios/FormularioVenta.jsx'; // Importa el formulario para registrar ventas.
import './Ventas.css'; // Importa los estilos CSS.

function Ventas() {
  const [confirmar, confirmacion] = useConfirmacion();
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: ventas, error, busy, change } = useRecords('ventas');
  const { rows: clientes } = useRecords('clientes');
  const { rows: categorias } = useRecords('categorias');
  const { rows: tipos } = useRecords('tipos');
  const { rows: productRows } = useRecords('productos');
  const productos = productRows.filter(p => p.activo && categorias.some(c => c.activo && c.id_categoria === p.id_categoria)).map(p => ({
    ...p, id_producto: p.id, categoria_nombre: p.categoria, tipo: tipos.find(t => t.id === p.id_tipo)?.nombre,
  }));
  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => params.has('nuevo'));
  const cerrar = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); };
  const handleGuardarVenta = async data => {
    if (await change('POST', null, data)) cerrar();
  };
  const [detalle, setDetalle] = useState(null);
  const [approvalId, setApprovalId] = useState(null);
  const cancelarVenta = async id => {
    if (!admin) return setApprovalId(id);
    if (await confirmar('¿Cancelar esta venta y devolver las existencias correspondientes?')) {
      await change('PATCH', id, { estado: 'Cancelada' });
    }
  };

  const catalog = useCatalog(ventas, v => [`#${v.id_venta}`, v.cliente_nombre, v.metodo_pago, v.activo ? v.estado : 'Inactiva',
    new Date(v.fecha).toLocaleString("es-MX"), formatMoney(v.total)], [
    { key: 'id', label: 'Folio', value: v => v.id_venta },
    { key: 'date', label: 'Fecha de venta', value: v => v.fecha },
    { key: 'client', label: 'Cliente', value: v => v.cliente_nombre },
    { key: 'total', label: 'Total', value: v => v.total },
  ]);
  const [paymentFilter, setPaymentFilter] = useState('');
  const results = catalog.results.filter(venta =>
    !paymentFilter || venta.metodo_pago === paymentFilter);

  return (
    <div className="venta-container rib-card admin-card">{confirmacion} {/* Contenedor principal de la sección de ventas. */}
      {approvalId !== null && <AutorizarBaja title="Cancelar venta" busy={busy} error={error}
        onClose={() => setApprovalId(null)} onApprove={async credentials => {
          if (await change('PATCH', approvalId, { ...credentials, estado: 'Cancelada' })) setApprovalId(null);
        }} />}
      {error && <p className="rib-error" role="alert">{error}</p>}
      <div className="venta-header catalog-header">
        <h2>Gestión de Ventas</h2>
        <button className="btn-agregar" onClick={() => setMostrarModal(true)}> {/* Abre el formulario para registrar una venta. */}
          <Plus size={18} /> Nueva Venta
        </button>
      </div>

      <div className="catalog-toolbar">
        {admin && <CatalogSections catalog={catalog} />}
        <CatalogFilters catalog={catalog} placeholder="Buscar ventas">
          <select aria-label="Método de pago" value={paymentFilter} onChange={event => setPaymentFilter(event.target.value)}>
            <option value="">Todos los métodos</option>
            <option value="Efectivo">Efectivo</option>
            <option value="Tarjeta">Tarjeta</option>
            <option value="Transferencia">Transferencia</option>
          </select>
        </CatalogFilters>
      </div>
      {!busy && results.length === 0 && <p className="catalog-empty" role="status">No se encontraron registros.</p>}
      <div className="venta-tabla-wrapper"> {/* Contenedor de la tabla de ventas. */}
        <table className="tabla-ventas"> {/* Tabla donde se muestra el historial de ventas. */}
          <thead> {/* Encabezado de la tabla. */}
            <tr>
              <th>Folio</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Método de Pago</th>
              <th>Total</th>
              <th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody> {/* Contenido de la tabla. */}
            {results.map((venta) => ( // Recorre el historial para mostrar cada venta.
              <tr key={venta.id_venta} className="rib-clickable" onClick={event => {
                if (!event.target.closest('button, a, input')) setDetalle(venta);
              }}> {/* Crea una fila identificada por el ID de la venta. */}
                <td><button className="rib-text-button" onClick={() => setDetalle(venta)} aria-label={"Ver detalle de venta " + venta.id_venta}><Folio id={venta.id_venta} /></button></td> {/* Muestra el folio de la venta. */}
                <td>{new Date(venta.fecha).toLocaleString("es-MX")}</td> {/* Muestra la fecha de la venta. */}
                <td>{venta.cliente_nombre}</td> {/* Muestra el nombre del cliente. */}
                <td>
                  <span className={`badge-pago ${venta.metodo_pago.toLowerCase()}`}> {/* Aplica una clase CSS según el método de pago. */}
                    {venta.metodo_pago} {/* Muestra el método de pago utilizado. */}
                  </span>
                </td>
                <td><strong>{formatMoney(venta.total)}</strong></td> {/* Muestra el total de la venta con dos decimales. */}
                <td><Estado valor={venta.estado === 'Cancelada' ? venta.estado : venta.activo ? venta.estado : 'Inactiva'} /></td>
                <td>
                  <div className="tabla-acciones">
                    {venta.activo === 1 && venta.estado === "Registrada" && <button className="btn-accion catalog-positive-action" title="Entregar" aria-label="Entregar"
                      disabled={busy} onClick={() => change("PATCH", venta.id_venta, { estado: "Entregada" })}>
                      <PackageCheck size={16} />
                    </button>} {/* Contenedor del botón de acciones. */}
                    <button
                      className="btn-accion btn-eliminar"
                      onClick={() => cancelarVenta(venta.id_venta)} // Elimina la venta seleccionada.
                      title="Cancelar venta" aria-label="Cancelar venta" disabled={busy || !venta.activo || venta.estado === 'Cancelada'}
                    >
                      <CircleX size={16} /> {/* Muestra el icono de eliminar. */}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detalle && <DetalleVenta venta={detalle} onClose={() => setDetalle(null)} />}
      {mostrarModal && <FormularioVenta error={error} busy={busy}
        // Indica si el formulario está visible.
        onClose={cerrar} // Cierra el formulario.
        onSave={handleGuardarVenta} // Ejecuta la función para guardar la venta.
        clientes={clientes.filter(c => c.activo)} // Envía la lista de clientes al formulario.
        categorias={categorias.filter(c => c.activo)} // Envía la lista de categorías al formulario.
        productos={productos} // Envía la lista de productos al formulario.
        tipos={tipos.filter(t => t.activo)}
      />}
    </div>
  );
}

export default Ventas; // Exporta el componente para utilizarlo en otros archivos.
