import AutorizarBaja from './Modals/AutorizarBaja';
import { useRecords } from '../api';
import { useOutletContext, useSearchParams } from 'react-router-dom';
/* eslint-disable */
import React, { useState } from 'react'; // Importa React y useState para manejar estados.
import { Edit, Plus, Trash2 } from 'lucide-react'; // Importa los iconos de editar, agregar y eliminar.
import FormularioCliente from './Modals/FormularioCliente'; // Importa el formulario de clientes.
import './Clientes.css'; // Importa los estilos CSS.

function Clientes() {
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
    if (window.confirm('¿Eliminar este registro?')) await change('DELETE', id);
  };

  return (
    <div className="cliente-container"> {/* Contenedor principal de la sección. */}
      {approvalId !== null && <AutorizarBaja title="Eliminar cliente" busy={busy} error={error}
        onClose={() => setApprovalId(null)} onApprove={async credentials => {
          if (await change('DELETE', approvalId, credentials)) setApprovalId(null);
        }} />}
      {error && <p className="rib-error" role="alert">{error}</p>}
      {busy && <p role="status">Cargando…</p>}
      <div className="cliente-header">
        <h2>Gestión de Clientes</h2>
        <button className="btn-agregar" onClick={abrirModalCrear}> {/* Botón para agregar un cliente. */}
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <div className="cliente-tabla-wrapper"> {/* Contenedor de la tabla de clientes. */}
        <table className="tabla-clientes"> {/* Tabla donde se muestran los clientes. */}
          <thead> {/* Encabezado de la tabla. */}
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Email</th>
              <th>Teléfono</th>
              <th>Empresa</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody> {/* Contenido de la tabla. */}
            {clientes.map((cliente) => ( // Recorre la lista para mostrar cada cliente.
              <tr key={cliente.id_cliente}> {/* Crea una fila identificada por el ID del cliente. */}
                <td>#{cliente.id_cliente}</td> {/* Muestra el identificador. */}
                <td>{[cliente.nombre, cliente.apellido].filter(Boolean).join(' ')}</td> {/* Muestra el nombre. */}
                <td>{cliente.email}</td> {/* Muestra el correo electrónico. */}
                <td>{cliente.telefono || '-'}</td> {/* Muestra el teléfono o un guion si está vacío. */}
                <td>{cliente.empresa || '-'}</td> {/* Muestra la empresa o un guion si está vacía. */}
                <td>
                  <div className="tabla-acciones"> {/* Contenedor de los botones de acciones. */}
                    {admin && <button
                      className="btn-accion btn-editar"
                      onClick={() => abrirModalEditar(cliente)} // Abre el formulario con los datos del cliente.
                      title="Editar"
                    >
                      <Edit size={16} /> {/* Muestra el icono de editar. */}
                    </button>}
                    <button
                      className="btn-accion btn-eliminar"
                      onClick={() => handleEliminar(cliente.id_cliente)} // Elimina el cliente seleccionado.
                      title="Eliminar"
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

      <FormularioCliente error={error} busy={busy}
        mostrarModal={mostrarModal} // Indica si el formulario está visible.
        onClose={cerrarModal} // Cierra el formulario.
        onSave={handleGuardar} // Ejecuta la función para guardar los datos.
        clienteEditando={clienteEditando} // Envía el cliente seleccionado o null si es nuevo.
      />
    </div>
  );
}

export default Clientes; // Exporta el componente para utilizarlo en otros archivos.
