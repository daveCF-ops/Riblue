import { useRecords } from '../api';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import FormularioProducto from './Modals/FormularioProducto';
import './Productos.css';

function Productos() {
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  // Estado que almacena la lista de productos (inicia con uno de ejemplo)
  const { rows: productos, error, busy, change } = useRecords('productos');
  const { rows: categorias } = useRecords('categorias');
  const { rows: tipos } = useRecords('tipos');
  
  // Estados para controlar el modal
  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => admin && params.has('nuevo'));
  const cerrarModal = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); };
  const [productoEditando, setProductoEditando] = useState(null);

  // Abre el modal para crear un producto nuevo
  const abrirModalCrear = () => { 
    setProductoEditando(null); 
    setMostrarModal(true); 
  };

  // Abre el modal para editar un producto existente
  const abrirModalEditar = (prod) => { 
    setProductoEditando(prod); 
    setMostrarModal(true); 
  };

  // Guarda los datos (crea o actualiza)
  const handleGuardar = async data => {
    if (await change(productoEditando ? 'PUT' : 'POST', productoEditando?.id, data)) cerrarModal();
  };
  const handleEliminar = async id => {
    if (window.confirm('¿Eliminar este registro?')) await change('DELETE', id);
  };

  return (
    <div className="producto-container">
      {error && <p className="rib-error" role="alert">{error}</p>}
      {busy && <p role="status">Cargando…</p>}
      
      {/* Encabezado de la pantalla */}
      <div className="producto-header">
        <h2>Gestión de Productos</h2>
        {admin && <button className="btn-agregar" onClick={abrirModalCrear}>
          <Plus size={18} /> Nuevo Producto
        </button>}
      </div>

      {/* Tabla de productos */}
      <div className="tabla-container">
        <table className="tabla-productos">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.length > 0 ? (
              productos.map((p) => (
                <tr key={p.id}>
                  <td>{p.nombre}</td>
                  <td>{p.categoria}</td>
                  <td>${p.precio}</td>
                  <td>{p.stock}</td>
                  <td className="acciones">
                    {admin && <button className="btn-accion btn-editar" onClick={() => abrirModalEditar(p)}><Edit size={16} /></button>}
                    {admin && <button className="btn-accion btn-eliminar" onClick={() => handleEliminar(p.id)}><Trash2 size={16} /></button>}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                  No hay productos registrados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de Producto */}
      <FormularioProducto error={error} busy={busy} 
        mostrarModal={mostrarModal}
        onClose={cerrarModal}
        onSave={handleGuardar}
        productoEditando={productoEditando} categorias={categorias} tipos={tipos}
      />

    </div>
  );
}

export default Productos;
