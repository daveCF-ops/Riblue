import { formatPhone } from '../../fields';

import React, { useState, useEffect } from 'react'; // Importa React y los hooks necesarios.
import '../Categorias.css'; // Reutiliza los estilos de Categorias.

export default function FormularioProveedor({ error, busy, mostrarModal, onClose, onSave, proveedorEditando }) {
  // Estado único que agrupa todos los campos del proveedor.
  const [formData, setFormData] = useState({
    empresa: '', contacto: '', telefono: '', email: '', ciudad: ''
  });

  // Al abrir el modal, carga los datos del proveedor si se está editando; si no, limpia el formulario.
  useEffect(() => {
    if (proveedorEditando) {
      setFormData(proveedorEditando);
    } else {
      setFormData({ empresa: '', contacto: '', telefono: '', email: '', ciudad: '' });
    }
  }, [proveedorEditando, mostrarModal]);

  // ⚠️ Salida temprana clave: si el modal no debe mostrarse, no renderiza nada.
  if (!mostrarModal) return null;

  // Actualiza dinámicamente el campo correspondiente usando el atributo `name` del input.
  const handleChange = (e) => {
    const { name, value } = e.target;
    const normalized = name === 'telefono' ? formatPhone(value)
      : ['empresa', 'contacto', 'ciudad'].includes(name) ? value.toUpperCase() : value;
    setFormData(previous => ({ ...previous, [name]: normalized }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Valida que el nombre de la empresa esté presente antes de guardar.
    if (!formData.empresa) return alert('El nombre de la empresa es obligatorio');
    onSave(formData);
  };

  return (
    // Overlay con scroll por si el formulario es alto.
    <div className="modal-overlay" style={{ alignItems: 'flex-start', overflowY: 'auto', padding: '20px' }}>
      <div className="modal-content" style={{ maxWidth: '550px', padding: '32px', margin: 'auto' }}>
        
        {/* Título dinámico según si se está editando o registrando un proveedor. */}
        <div className="modal-header" style={{ marginBottom: '24px' }}>
          <h3 style={{ margin: 0 }}>{proveedorEditando ? 'Editar Proveedor' : 'Registrar Proveedor'}</h3>
        </div>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && <p className="rib-error" role="alert">{error}</p>}
          {/* Datos principales del proveedor: empresa obligatoria y contacto. */}
          <div className="form-group">
            <label>Nombre de la empresa *</label>
            <input name="empresa" value={formData.empresa} onChange={handleChange} required placeholder="Ej. Distribuidora La Europea" />
          </div>
          
          <div className="form-group">
            <label>Nombre del contacto</label>
            <input name="contacto" value={formData.contacto} onChange={handleChange} placeholder="Ej. Carlos Ruiz" />
          </div>
          
          {/* Datos de contacto: teléfono, correo y ciudad. */}
          <div className="form-group">
            <label>Teléfono</label>
            <input name="telefono" type="tel" inputMode="numeric" required pattern="[0-9]{3}-[0-9]{3}-[0-9]{4}" value={formatPhone(formData.telefono)} onChange={handleChange} placeholder="Ej. 555-555-5555" />
          </div>

          <div className="form-group">
            <label>Correo electrónico</label>
            <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="Ej. ventas@laeuropea.com" />
          </div>

          <div className="form-group">
            <label>Ciudad</label>
            <input name="ciudad" value={formData.ciudad} onChange={handleChange} placeholder="Ej. CDMX" />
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
