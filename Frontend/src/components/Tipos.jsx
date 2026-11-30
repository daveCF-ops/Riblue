import { useRecords } from '../api';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { Edit, Plus, Trash2 } from 'lucide-react';
import FormularioTipo from './Modals/FormularioTipo';
import './Tipos.css';

function Tipos() {
  const { rol } = useOutletContext();
  const admin = rol === "Administrador";
  const { rows: tipos, error, busy, change } = useRecords('tipos');
  const [params, setParams] = useSearchParams();
  const [mostrarModal, setMostrarModal] = useState(() => admin && params.has('nuevo'));
  const cerrarModal = () => { setMostrarModal(false); if (params.has('nuevo')) setParams({}, { replace: true }); };
  const [tipoEditando, setTipoEditando] = useState(null);

  const abrirModalCrear = () => { setTipoEditando(null); setMostrarModal(true); };
  const abrirModalEditar = (tipo) => { setTipoEditando(tipo); setMostrarModal(true); };

  const handleGuardar = async data => {
    if (await change(tipoEditando ? 'PUT' : 'POST', tipoEditando?.id, data)) cerrarModal();
  };
  const handleEliminar = async id => {
    if (window.confirm('¿Eliminar este registro?')) await change('DELETE', id);
  };

  return (
    <div className="tipo-container">
      {error && <p className="rib-error" role="alert">{error}</p>}
      {busy && <p role="status">Cargando…</p>}
      <div className="tipo-header">
        <h2>Gestión de Tipos</h2>
        {admin && <button className="btn-agregar" onClick={abrirModalCrear}>
          <Plus size={18} /> Nuevo Tipo
        </button>}
      </div>
      <div className="tabla-container">
        <table className="tabla-tipos">
          <thead>
            <tr><th>Nombre</th><th>Descripción</th><th>Acciones</th></tr>
          </thead>
          <tbody>
            {tipos.map((t) => (
              <tr key={t.id}>
                <td>{t.nombre}</td>
                <td>{t.descripcion}</td>
                <td className="acciones">
                  {admin && <button className="btn-accion btn-editar" onClick={() => abrirModalEditar(t)}><Edit size={16} /></button>}
                  {admin && <button className="btn-accion btn-eliminar" onClick={() => handleEliminar(t.id)}><Trash2 size={16} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <FormularioTipo error={error} busy={busy} mostrarModal={mostrarModal} onClose={cerrarModal} onSave={handleGuardar} tipoEditando={tipoEditando} />
    </div>
  );
}
export default Tipos;