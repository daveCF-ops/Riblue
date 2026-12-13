import Ventana from '../components/Ventana.jsx';
import { formatPhone } from '../utils/fields.js';

import { useState } from 'react';
import { X } from 'lucide-react';

function FormularioCliente({ error, busy, onClose, onSave, clienteEditando }) {
  const [formData, setFormData] = useState(() => ({
    nombre: clienteEditando?.nombre ?? '', apellido: clienteEditando?.apellido ?? '',
    email: clienteEditando?.email ?? '', telefono: clienteEditando?.telefono ?? '', empresa: clienteEditando?.empresa ?? '',
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'telefono' ? formatPhone(value) : (['nombre', 'apellido', 'empresa', 'contacto', 'ciudad'].includes(name) ? value.toUpperCase() : value)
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
          <h3>{clienteEditando ? 'Editar Cliente' : 'Nuevo Cliente'}</h3> {/* Cambia el título según la acción. */}
          <button className="btn-cerrar" aria-label="Cerrar" onClick={onClose}> {/* Botón para cerrar el modal. */}
            <X size={20} /> {/* Muestra el icono de cerrar. */}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="cliente-form">
          {error && <p className="rib-error" role="alert">{error}</p>} {/* Formulario que ejecuta handleSubmit al enviarse. */}
          <div className="form-group">
            <label htmlFor="nombre">Nombre *</label> {/* Etiqueta del campo nombre. */}
            <input
              type="text"
              id="nombre"
              name="nombre"
              value={formData.nombre}
              onChange={handleChange}
              required
              placeholder="Ej. Carlos"
            />
          </div>

          <div className="form-group">
            <label htmlFor="apellido">Apellido *</label>
            <input id="apellido" name="apellido" value={formData.apellido} onChange={handleChange} required maxLength={500} />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email *</label> {/* Etiqueta del campo correo electrónico. */}
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="cliente@ejemplo.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="telefono">Teléfono</label> {/* Etiqueta del campo teléfono. */}
            <input
              id="telefono"
              name="telefono" type="tel" inputMode="numeric" required pattern="[0-9]{3}-[0-9]{3}-[0-9]{4}"
              value={formatPhone(formData.telefono)}
              onChange={handleChange}
              placeholder="555-555-5555"
            />
          </div>

          <div className="form-group">
            <label htmlFor="empresa">Empresa</label> {/* Etiqueta del campo empresa. */}
            <input
              type="text"
              id="empresa"
              name="empresa"
              value={formData.empresa}
              onChange={handleChange}
              placeholder="Ej. Distribuidora del Norte"
            />
          </div>

          <div className="modal-footer"> {/* Contenedor de los botones del formulario. */}
            <button type="button" className="btn-cancelar" onClick={onClose}> {/* Cierra el formulario sin guardar. */}
              Cancelar
            </button>
            <button type="submit" disabled={busy} className="btn-guardar"> {/* Envía el formulario para guardar. */}
              {clienteEditando ? 'Guardar Cambios' : 'Crear Cliente'} {/* Cambia el texto según la acción. */}
            </button>
          </div>
        </form>
      </div>
    </Ventana>
  );
}

export default FormularioCliente;
