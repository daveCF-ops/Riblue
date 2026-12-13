import { Estado, Folio } from '../../components/Indicadores.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import CatalogFilters from '../../components/CatalogFilters.jsx';
import Inactivos from '../../components/Inactivos.jsx';
import RestoreButton from '../../components/RestoreButton.jsx';
import useCatalog from '../../hooks/useCatalog.js';
import AutorizarBaja from '../../formularios/AutorizarBaja.jsx';
import { useRecords } from '../../hooks/useRecords.js';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react'; // Importa los iconos de editar, agregar y eliminar.
import FormularioCliente from '../../formularios/FormularioCliente.jsx'; // Importa el formulario de clientes.
import './Clientes.css'; // Importa los estilos CSS.

function Clientes() {
  const [confirmar, confirmacion] = useConfirmacion();
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  // Estado inicial con UN SOLO cliente por defecto
  const { rows: clientes, error, busy, change } = useRecords('clientes');

  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => params.has('nuevo'));
  const cerrarModal = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); }; // Controla si se muestra el formulario.
  const [clienteEditando, setClienteEditando] = useState(null); // Guarda el cliente que se está editando.

  const abrirModalCrear = () => { // Abre el formulario para crear un cliente.
    setClienteEditando(null); // Limpia el cliente seleccionado.
    setMostrarModal(true); // Muestra el formulario.
  };

  const abrirModalEditar = (cliente) => { // Abre el formulario para editar un cliente.
    setClienteEditando(cliente); // Guarda el cliente seleccionado.
    setMostrarModal(true); // Muestra el formulario.
  };

  const handleGuardar = async data => {
    if (await change(clienteEditando ? 'PUT' : 'POST', clienteEditando?.id_cliente, data)) cerrarModal();
  };
  const [approvalId, setApprovalId] = useState(null);
  const handleEliminar = async id => {
    if (!admin) return setApprovalId(id);
    if (await confirmar('¿Dar de baja este registro? Se conservará su historial.')) await change('DELETE', id);
  };

  const catalog = useCatalog(clientes, c => [`#${c.id_cliente}`, c.nombre, c.apellido, c.email, c.telefono, c.empresa], [
    { key: 'name', label: 'Nombre', value: c => [c.nombre, c.apellido].filter(Boolean).join(' ') },
    { key: 'company', label: 'Empresa', value: c => c.empresa },
    { key: 'date', label: 'Fecha de registro', value: c => c.fecha_registro },
  ]);
  const results = catalog.results;

  return (
    <div className="cliente-container rib-card admin-card">{confirmacion} {/* Contenedor principal de la sección. */}
      {approvalId !== null && <AutorizarBaja title="Dar de baja cliente" busy={busy} error={error}
        onClose={() => setApprovalId(null)} onApprove={async credentials => {
          if (await change('DELETE', approvalId, credentials)) setApprovalId(null);
        }} />}
      {error && <p className="rib-error" role="alert">{error}</p>}
      {busy && <p role="status">Cargando…</p>}
      <div className="cliente-header catalog-header">
        <h2>Gestión de Clientes</h2>
        <button className="btn-agregar" onClick={abrirModalCrear}> {/* Botón para agregar un cliente. */}
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <div className="catalog-toolbar">

        <CatalogFilters catalog={catalog} placeholder="Buscar clientes" />
      </div>
      {!busy && results.length === 0 && <p className="catalog-empty" role="status">No se encontraron registros.</p>}
      <div className="cliente-tabla-wrapper"> {/* Contenedor de la tabla de clientes. */}
        <table className="tabla-clientes"> {/* Tabla donde se muestran los clientes. */}
          <thead> {/* Encabezado de la tabla. */}
            <tr>
              <th>Folio</th>
              <th>Nombre</th>{admin && <th>Estado</th>}
              <th>Email</th>
              <th>Teléfono</th>
              <th>Empresa</th>
              <th>Fecha de registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody> {/* Contenido de la tabla. */}
            {results.map((cliente) => ( // Recorre la lista para mostrar cada cliente.
              <tr key={cliente.id_cliente}><td><Folio id={cliente.id_cliente} /></td> {/* Crea una fila identificada por el ID del cliente. */}
                <td>{[cliente.nombre, cliente.apellido].filter(Boolean).join(' ')}</td>{admin && <td><Estado valor={cliente.activo ? 'Activo' : 'Inactivo'} /></td>} {/* Muestra el nombre. */}
                <td>{cliente.email}</td> {/* Muestra el correo electrónico. */}
                <td>{cliente.telefono || '-'}</td> {/* Muestra el teléfono o un guion si está vacío. */}
                <td>{cliente.empresa || '-'}</td> {/* Muestra la empresa o un guion si está vacía. */}
                <td>{cliente.fecha_registro ? new Date(cliente.fecha_registro).toLocaleDateString('es-MX') : '—'}</td>
                <td>
                  <div className="tabla-acciones"> {/* Contenedor de los botones de acciones. */}
                    {admin && <button
                      className="btn-accion btn-editar"
                      onClick={() => abrirModalEditar(cliente)} // Abre el formulario con los datos del cliente.
                      title="Editar"
                    >
                      <Edit size={16} /> {/* Muestra el icono de editar. */}
                    </button>}
                    {cliente.activo ? <button
                      className="btn-accion btn-eliminar"
                      onClick={() => handleEliminar(cliente.id_cliente)} // Elimina el cliente seleccionado.
                      title="Dar de baja"
                    >
                      <Trash2 size={16} />
                    </button> : admin && <RestoreButton disabled={busy} onClick={() => change("PATCH", cliente.id_cliente, { activo: true })} />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mostrarModal && <FormularioCliente error={error} busy={busy}
        // Indica si el formulario está visible.
        onClose={cerrarModal} // Cierra el formulario.
        onSave={handleGuardar} // Ejecuta la función para guardar los datos.
        clienteEditando={clienteEditando} // Envía el cliente seleccionado o null si es nuevo.
      />}
      {admin && <Inactivos titulo="Clientes inactivos" rows={catalog.archivedResults} columns={[['Nombre','nombre'],['Apellido','apellido'],['Empresa','empresa']]}
      identify={row => row.id_cliente} change={change} busy={busy} />}
    </div>
  );
}

export default Clientes; // Exporta el componente para utilizarlo en otros archivos.
