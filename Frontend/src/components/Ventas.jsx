import AutorizarBaja from './Modals/AutorizarBaja';
import { useRecords } from '../api';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import React, { useState } from 'react'; // Importa React y useState para manejar estados.
import { Plus, Trash2 } from 'lucide-react'; // Importa los iconos de agregar y eliminar.
import FormularioVenta from './Modals/FormularioVenta'; // Importa el formulario para registrar ventas.
import './Ventas.css'; // Importa los estilos CSS.

function Ventas() {
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: ventas, error, busy, change } = useRecords('ventas');
  const { rows: clientes } = useRecords('clientes');
  const { rows: categorias } = useRecords('categorias');
  const { rows: tipos } = useRecords('tipos');
  const catalog = useRecords('productos');
  const productos = catalog.rows.map(p => ({
    ...p, id_producto: p.id, categoria_nombre: p.categoria, tipo: tipos.find(t => t.id === p.id_tipo)?.nombre,
  }));
  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => params.has('nuevo'));
  const cerrar = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); };
  const handleGuardarVenta = async data => {
    if (await change('POST', null, data)) cerrar();
  };
  const [approvalId, setApprovalId] = useState(null);
  const handleEliminarVenta = async id => {
    if (!admin) return setApprovalId(id);
    if (window.confirm('¿Eliminar esta venta? Si sigue activa, se devolverán las unidades al inventario.')) {
      await change('DELETE', id);
    }
  };

  return (
    <div className="venta-container"> {/* Contenedor principal de la sección de ventas. */}
      {approvalId !== null && <AutorizarBaja title="Eliminar venta" busy={busy} error={error}
        onClose={() => setApprovalId(null)} onApprove={async credentials => {
          if (await change('DELETE', approvalId, credentials)) setApprovalId(null);
        }} />}
      {error && <p className="rib-error" role="alert">{error}</p>}
      <div className="venta-header">
        <h2>Gestión de Ventas</h2>
        <button className="btn-agregar" onClick={() => setMostrarModal(true)}> {/* Abre el formulario para registrar una venta. */}
          <Plus size={18} /> Nueva Venta
        </button>
      </div>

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
            {ventas.map((venta) => ( // Recorre el historial para mostrar cada venta.
              <tr key={venta.id_venta}> {/* Crea una fila identificada por el ID de la venta. */}
                <td>#{venta.id_venta}</td> {/* Muestra el folio de la venta. */}
                <td>{new Date(venta.fecha).toLocaleString("es-MX")}</td> {/* Muestra la fecha de la venta. */}
                <td>{venta.cliente_nombre}</td> {/* Muestra el nombre del cliente. */}
                <td>
                  <span className={`badge-pago ${venta.metodo_pago.toLowerCase()}`}> {/* Aplica una clase CSS según el método de pago. */}
                    {venta.metodo_pago} {/* Muestra el método de pago utilizado. */}
                  </span>
                </td>
                <td><strong>${venta.total.toFixed(2)}</strong></td> {/* Muestra el total de la venta con dos decimales. */}
                <td>{venta.estado}</td>
                <td>
                  <div className="tabla-acciones">
                    {venta.estado === "Registrada" && <button disabled={busy} onClick={() => change("PATCH", venta.id_venta, { estado: "Entregada" })}>Entregar</button>} {/* Contenedor del botón de acciones. */}
                    <button
                      className="btn-accion btn-eliminar"
                      onClick={() => handleEliminarVenta(venta.id_venta)} // Elimina la venta seleccionada.
                      title="Eliminar venta" aria-label="Eliminar venta" disabled={busy}
                    >
                      <Trash2 size={16} /> {/* Muestra el icono de eliminar. */}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <FormularioVenta error={error} busy={busy}
        mostrarModal={mostrarModal} // Indica si el formulario está visible.
        onClose={cerrar} // Cierra el formulario.
        onSave={handleGuardarVenta} // Ejecuta la función para guardar la venta.
        clientes={clientes} // Envía la lista de clientes al formulario.
        categorias={categorias} // Envía la lista de categorías al formulario.
        productos={productos} // Envía la lista de productos al formulario.
      />
    </div>
  );
}

export default Ventas; // Exporta el componente para utilizarlo en otros archivos.
