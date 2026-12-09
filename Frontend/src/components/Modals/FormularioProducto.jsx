
import React, { useState, useEffect } from 'react'; // Importa React y los hooks necesarios.
import '../Categorias.css'; // Reutiliza los estilos de Categorias.

export default function FormularioProducto({ error, busy, mostrarModal, onClose, onSave, productoEditando, categorias, tipos }) {
  // Estado único que agrupa todos los campos del formulario.
  const [formData, setFormData] = useState({
    nombre: '', id_categoria: '', precio: '', stock: ''
  });

  // Al abrir el modal, carga los datos del producto si se está editando; si no, limpia el formulario.
  useEffect(() => {
    if (productoEditando) {
      setFormData(productoEditando);
    } else {
      setFormData({ nombre: '', id_categoria: '', precio: '', stock: '' });
    }
  }, [productoEditando, mostrarModal]);

  // Si el modal no debe mostrarse, no renderiza nada.
  if (!mostrarModal) return null;

  // Actualiza dinámicamente el campo correspondiente usando el atributo `name` del input.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(previous => ({ ...previous, [name]: name === 'nombre' ? value.toUpperCase() : value }));
  };

  // Envía los datos del formulario al componente padre al hacer submit.
  const service = tipos.some(type => type.id === Number(formData.id_tipo) && type.codigo === 'servicio');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    // Overlay con scroll por si el contenido del formulario es alto.
    <div className="modal-overlay" style={{ alignItems: 'flex-start', overflowY: 'auto', padding: '20px' }}>
      <div className="modal-content" style={{ maxWidth: '550px', padding: '32px', margin: 'auto' }}>
        
        {/* Título dinámico según si se está editando o creando un producto. */}
        <div className="modal-header" style={{ marginBottom: '24px' }}>
          <h3 style={{ margin: 0 }}>{productoEditando ? 'Editar Producto' : 'Nuevo Producto'}</h3>
        </div>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && <p className="rib-error" role="alert">{error}</p>}
          {/* Campos de texto: nombre y categoría. */}
          <div className="form-group">
            <label>Nombre del Producto</label>
            <input name="nombre" value={formData.nombre} onChange={handleChange} required placeholder="Ej. Tequila Centenario" />
          </div>
          
          <div className="form-group">
            <label>Categoría</label>
            <select name="id_categoria" value={formData.id_categoria || ""} onChange={handleChange} required>
              <option value="">Seleccionar categoría</option>
              {categorias.filter(c => c.activo).map(c => <option key={c.id_categoria} value={c.id_categoria}>{c.nombre}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Tipo</label>
            <small>La categoría agrupa ofertas relacionadas. Solo los servicios quedan sin control de existencias.</small>
            <select name="id_tipo" value={formData.id_tipo || ''} onChange={handleChange} required>
              <option value="">Seleccionar tipo</option>
              {tipos.filter(t => t.activo).map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
          </div>
          
          {/* Campos numéricos: precio y stock, en una fila. */}
          <div style={{ display: 'flex', gap: '12px' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Precio de Venta ($)</label>
              <input name="precio" type="number" min="0" step="0.01" value={formData.precio} onChange={handleChange} required placeholder="0.00" />
            </div>

            {!service && <div className="form-group" style={{ flex: 1 }}>
              <label>Existencias</label>
              <input name="stock" type="number" min="0" step="1" value={formData.stock} onChange={handleChange} required placeholder="0" />
            </div>}
          </div>
          
          {/* Acciones del formulario: cancelar o guardar. */}
          <div className="modal-footer" style={{ marginTop: '16px' }}>
            <button type="button" className="btn-cancelar" onClick={onClose}>Cancelar</button>
            <button type="submit" disabled={busy} className="btn-guardar">Guardar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
