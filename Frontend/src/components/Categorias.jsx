import { useRecords } from '../api';
import { useOutletContext, useSearchParams } from 'react-router-dom';
/* eslint-disable */
import React, { useState } from 'react'; // Importa React y useState para manejar estados.
import { Edit, Plus, Trash2 } from 'lucide-react'; // Importa los iconos de editar, agregar y eliminar.
import FormularioCategoria from './Modals/FormularioCategoria'; // Importa el formulario de categorías.
import './Categorias.css'; // Importa los estilos CSS.

function Categorias() {
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: categorias, error, busy, change } = useRecords('categorias');

  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => admin && params.has('nuevo'));
  const cerrarModal = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); }; // Controla si se muestra el formulario.
  const [categoriaEditando, setCategoriaEditando] = useState(null); // Guarda la categoría que se está editando.

  const abrirModalCrear = () => { // Abre el formulario para crear una categoría.
    setCategoriaEditando(null); // Limpia la categoría seleccionada.
    setMostrarModal(true); // Muestra el formulario.
  };

  const abrirModalEditar = (categoria) => { // Abre el formulario para editar una categoría.
    setCategoriaEditando(categoria); // Guarda la categoría seleccionada.
    setMostrarModal(true); // Muestra el formulario.
  };

  const handleGuardar = async data => {
    if (await change(categoriaEditando ? 'PUT' : 'POST', categoriaEditando?.id_categoria, data)) cerrarModal();
  };
  const handleEliminar = async id => {
    if (window.confirm('¿Eliminar este registro?')) await change('DELETE', id);
  };

  return (
    <div className="categoria-container">
      {error && <p className="rib-error" role="alert">{error}</p>}
      {busy && <p role="status">Cargando…</p>}
      <div className="categoria-header">
        <h2>Gestión de Categorías</h2>
        {admin && <button className="btn-agregar" onClick={abrirModalCrear}> {/* Botón para agregar una categoría. */}
          <Plus size={18} /> Nueva Categoría
        </button>}
      </div>

      <div className="categoria-grid">
        {categorias.map((categoria) => ( // Recorre las categorías para mostrar sus tarjetas.
          <div key={categoria.id_categoria} className="categoria-card">
            <div className="categoria-card-content">
              <span className="categoria-id">ID: #{categoria.id_categoria}</span>
              <h3>{categoria.nombre}</h3>
              <p>{categoria.descripcion || 'Sin descripción'}</p> {/* Muestra la descripción o un texto alternativo. */}
            </div>
            <div className="categoria-card-actions">
              {admin && <button
                className="btn-accion btn-editar"
                onClick={() => abrirModalEditar(categoria)} // Abre el formulario para editar.
                title="Editar"
              >
                <Edit size={16} />
              </button>}
              {admin && <button
                className="btn-accion btn-eliminar"
                onClick={() => handleEliminar(categoria.id_categoria)} // Elimina la categoría seleccionada.
                title="Eliminar"
              >
                <Trash2 size={16} />
              </button>}
            </div>
          </div>
        ))}
      </div>

      <FormularioCategoria error={error} busy={busy}
        mostrarModal={mostrarModal} // Indica si el modal está visible.
        onClose={cerrarModal} // Cierra el formulario.
        onSave={handleGuardar} // Ejecuta la función para guardar.
        categoriaEditando={categoriaEditando} // Envía la categoría que se está editando.
      />
    </div>
  );
}

export default Categorias; // Exporta el componente para utilizarlo en otros archivos.
