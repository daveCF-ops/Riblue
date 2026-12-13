import Ventana, { Cerrar } from '../components/Ventana.jsx';
import { formatPhone } from '../utils/fields.js';

import { useState } from 'react';
import '../pages/Categorias/Categorias.css';

export default function FormularioProveedor({ error, busy, onClose, onSave, proveedorEditando }) {

  const [aviso, setAviso] = useState('');
  const [formData, setFormData] = useState(() => ({
    empresa: proveedorEditando?.empresa ?? '', contacto: proveedorEditando?.contacto ?? '',
    telefono: proveedorEditando?.telefono ?? '', email: proveedorEditando?.email ?? '', ciudad: proveedorEditando?.ciudad ?? '',
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    const normalized = name === 'telefono' ? formatPhone(value)
      : ['empresa', 'contacto', 'ciudad'].includes(name) ? value.toUpperCase() : value;
    setFormData(previous => ({ ...previous, [name]: normalized }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.empresa.trim()) return setAviso('El nombre de la empresa es obligatorio');
    setAviso('');
    onSave(formData);
  };

  return (

    <Ventana>
      <div className="modal-content">
        
        {/* Título dinámico según si se está editando o registrando un proveedor. */}
        <div className="modal-header">
          <h3 style={{ margin: 0 }}>{proveedorEditando ? 'Editar Proveedor' : 'Registrar Proveedor'}</h3>
          <Cerrar />
        </div>
        
        <form onSubmit={handleSubmit} className="categoria-form">
          {(aviso || error) && <p className="rib-error" role="alert">{aviso || error}</p>}
          {/* Datos principales del proveedor: empresa obligatoria y contacto. */}
          <div className="form-group">
            <label>Nombre de la empresa *</label>
            <input name="empresa" value={formData.empresa} onChange={handleChange} aria-required="true" placeholder="Ej. Distribuidora La Europea" />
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
    </Ventana>
  );
}
