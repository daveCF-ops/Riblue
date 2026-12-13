import { Tags } from 'lucide-react';
import { Estado, Folio } from '../../components/Indicadores.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import CatalogFilters from '../../components/CatalogFilters.jsx';
import Inactivos from '../../components/Inactivos.jsx';
import RestoreButton from '../../components/RestoreButton.jsx';
import useCatalog from '../../hooks/useCatalog.js';
import { useRecords } from '../../hooks/useRecords.js';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react'; // Importa los iconos de editar, agregar y eliminar.
import FormularioCategoria from '../../formularios/FormularioCategoria.jsx'; // Importa el formulario de categorías.
import './Categorias.css'; // Importa los estilos CSS.

function Categorias() {
  const [confirmar, confirmacion] = useConfirmacion();
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: productos } = useRecords('productos');
  const [selected, setSelected] = useState(null);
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
    if (await confirmar('¿Dar de baja este registro? Se conservará su historial.')) await change('DELETE', id);
  };

  const productsByCategory = new Map();
  for (const product of productos) {
    const categoryProducts = productsByCategory.get(product.id_categoria) || [];
    categoryProducts.push(product);
    productsByCategory.set(product.id_categoria, categoryProducts);
  }
  const catalog = useCatalog(categorias, c => [`#${c.id_categoria}`, c.nombre, c.descripcion], [
    { key: 'name', label: 'Nombre', value: c => c.nombre },
    { key: 'count', label: 'Cantidad de productos', value: c => productsByCategory.get(c.id_categoria)?.length ?? 0 },
  ]);
  const results = catalog.results;

  return (
    <div className="categoria-container rib-card admin-card">{confirmacion}
      {error && <p className="rib-error" role="alert">{error}</p>}
      {busy && <p role="status">Cargando…</p>}
      <div className="categoria-header catalog-header">
        <h2>Gestión de Categorías</h2>
        {admin && <button className="btn-agregar" onClick={abrirModalCrear}> {/* Botón para agregar una categoría. */}
          <Plus size={18} /> Nueva Categoría
        </button>}
      </div>

      <div className="catalog-toolbar">

        <CatalogFilters catalog={catalog} placeholder="Buscar categorías" />
      </div>
      {!busy && results.length === 0 && <p className="catalog-empty" role="status">No se encontraron registros.</p>}
      <div className="categoria-grid">
        {results.map((categoria) => ( // Recorre las categorías para mostrar sus tarjetas.
          <div key={categoria.id_categoria} className="categoria-card">
            <div className="categoria-card-content">
              <span className="categoria-id"><Folio id={categoria.id_categoria} /></span>
              <h3><Tags size={18} aria-hidden="true" /> <button className="categoria-titulo" type="button" aria-expanded={selected === categoria.id_categoria}
                onClick={() => setSelected(selected === categoria.id_categoria ? null : categoria.id_categoria)}>
                {categoria.nombre}
              </button></h3>
              {admin && <Estado valor={categoria.activo ? 'Activo' : 'Inactivo'} />}
              <p>{categoria.productos_asociados ?? 0} productos asociados</p>
              {selected === categoria.id_categoria && <ul>{(productsByCategory.get(selected) || []).map(p =>
                <li key={p.id}>{p.nombre}{admin && !p.activo ? ' (Inactivo)' : ''}</li>)}</ul>}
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
              {admin && (categoria.activo ? <button
                className="btn-accion btn-eliminar"
                onClick={() => handleEliminar(categoria.id_categoria)} // Elimina la categoría seleccionada.
                title="Dar de baja"
              >
                <Trash2 size={16} />
              </button> : <RestoreButton disabled={busy} onClick={() => change("PATCH", categoria.id_categoria, { activo: true })} />)}
            </div>
          </div>
        ))}
      </div>

      {mostrarModal && <FormularioCategoria error={error} busy={busy}
        // Indica si el modal está visible.
        onClose={cerrarModal} // Cierra el formulario.
        onSave={handleGuardar} // Ejecuta la función para guardar.
        categoriaEditando={categoriaEditando} // Envía la categoría que se está editando.
      />}
      {admin && <Inactivos titulo="Categorías inactivas" rows={catalog.archivedResults} columns={[['Nombre','nombre'],['Descripción','descripcion']]}
      identify={row => row.id_categoria} change={change} busy={busy} />}
    </div>
  );
}

export default Categorias; // Exporta el componente para utilizarlo en otros archivos.
