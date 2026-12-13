import Ventana from '../components/Ventana.jsx';

import { useState } from 'react';
import { X } from 'lucide-react';

function FormularioCategoria({ error, busy, onClose, onSave, categoriaEditando }) {
  const [formData, setFormData] = useState(() => ({ nombre: categoriaEditando?.nombre ?? '', descripcion: categoriaEditando?.descripcion ?? '' }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: (['nombre', 'apellido', 'empresa', 'contacto', 'ciudad'].includes(name) ? value.toUpperCase() : value)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.nombre.trim()) return;

    onSave(formData);
  };

  return (
    <Ventana> {/* Fondo que cubre la página detrás del modal. */}
      <div className="modal-content"> {/* Contenedor principal del formulario. */}
        <div className="modal-header">
          <h3>{categoriaEditando ? 'Editar Categoría' : 'Nueva Categoría'}</h3> {/* Cambia el título según la acción. */}
          <button className="btn-cerrar" aria-label="Cerrar" onClick={onClose}> {/* Botón para cerrar el modal. */}
            <X size={20} /> {/* Muestra el icono de cerrar. */}
          </button>
        </div>
        <form onSubmit={handleSubmit} className="categoria-form">
          {error && <p className="rib-error" role="alert">{error}</p>} {/* Formulario que ejecuta handleSubmit al enviarse. */}
          <div className="form-group">
            <label htmlFor="nombre">Nombre de Categoría *</label> {/* Etiqueta del campo nombre. */}
            <input
              type="text"
              id="nombre"
              name="nombre"
              maxLength={50}
              value={formData.nombre}
              onChange={handleChange}
              required
              placeholder="Ej. Helados La Cascarie"
            />
          </div>

          <div className="form-group">
            <label htmlFor="descripcion">Descripción</label> {/* Etiqueta del campo descripción. */}
            <textarea
              id="descripcion"
              name="descripcion"
              maxLength={200}
              rows="3"
              value={formData.descripcion}
              onChange={handleChange}
              placeholder="Descripción breve de la categoría"
            ></textarea>
          </div>

          <div className="modal-footer"> {/* Contenedor de los botones del formulario. */}
            <button
              type="button"
              className="btn-cancelar"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button type="submit" disabled={busy} className="btn-guardar"> {/* Envía el formulario para guardar. */}
              {categoriaEditando ? 'Guardar Cambios' : 'Crear Categoría'} {/* Cambia el texto según la acción. */}
            </button>
          </div>
        </form>
      </div>
    </Ventana>
  );
}

export default FormularioCategoria;
