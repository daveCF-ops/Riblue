import Ventana from '../../components/Ventana.jsx';
import { Estado, Folio } from '../../components/Indicadores.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit, Plus, UserX, X } from 'lucide-react';
import { useRecords } from '../../hooks/useRecords.js';
import CatalogFilters from '../../components/CatalogFilters.jsx';
import Inactivos from '../../components/Inactivos.jsx';
import RestoreButton from '../../components/RestoreButton.jsx';
import useCatalog from '../../hooks/useCatalog.js';

export default function Empleados() {
  const [confirmar, confirmacion] = useConfirmacion();
  const user = useOutletContext();
  const { rows, busy, error, change } = useRecords('empleados');
  const [editing, setEditing] = useState(null);
  const [role, setRole] = useState('');
  const catalog = useCatalog(rows, row => [row.nombre, row.email, row.rol], [
    { key: 'name', label: 'Nombre', value: row => row.nombre },
    { key: 'email', label: 'Correo', value: row => row.email },
    { key: 'role', label: 'Rol', value: row => row.rol },
  ]);
  const results = catalog.results.filter(row => !role || row.rol === role);
  async function save(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.activo = data.activo === 'on';
    if (await change(editing.id ? 'PUT' : 'POST', editing.id, data)) setEditing(null);
  }
  return <section className="rib-card admin-card">{confirmacion}
    <div className="rib-card-heading catalog-header">
      <h2>Gestión de empleados</h2>
      <button className="btn-agregar" onClick={() => setEditing({ activo: 1 })}><Plus size={18} /> Nuevo empleado</button>
    </div>
    {!editing && error && <p className="rib-error" role="alert">{error}</p>}
    {editing && <Ventana>
      <div className="modal-content employee-modal" aria-labelledby="employee-form-title">
        <div className="modal-header">
          <h3 id="employee-form-title">{editing.id ? 'Editar empleado' : 'Nuevo empleado'}</h3>
          <button type="button" className="btn-cerrar" aria-label="Cerrar" onClick={() => setEditing(null)}><X size={20} /></button>
        </div>
        <form className="cliente-form" key={editing.id || 'nuevo'} onSubmit={save}>
          {error && <p className="rib-error" role="alert">{error}</p>}
          <div className="form-group">
            <label htmlFor="employee-name">Nombre *</label>
            <input id="employee-name" required name="nombre" maxLength={500} defaultValue={editing.nombre}
              onChange={event => { event.currentTarget.value = event.currentTarget.value.toUpperCase(); }} />
          </div>
          <div className="form-group">
            <label htmlFor="employee-email">Correo *</label>
            <input id="employee-email" required type="email" name="email" defaultValue={editing.email} />
          </div>
          <div className="form-group">
            <label htmlFor="employee-password">Contraseña{!editing.id && ' *'}</label>
            <input id="employee-password" name="password" type="password" autoComplete="new-password" minLength={12}
              required={!editing.id} placeholder={editing.id ? 'Dejar en blanco para conservarla' : 'Mínimo 12 caracteres'} />
          </div>
          <div className="form-group">
            <label htmlFor="employee-role">Rol</label>
            <select id="employee-role" name="rol" defaultValue={editing.rol || 'Empleado'}><option>Empleado</option><option>Administrador</option></select>
          </div>
          <label className="employee-checkbox"><input type="checkbox" name="activo" defaultChecked={Boolean(editing.activo)} />Cuenta activa</label>
          <div className="modal-footer">
            <button type="button" className="btn-cancelar" onClick={() => setEditing(null)}>Cancelar</button>
            <button type="submit" className="btn-guardar" disabled={busy}>{editing.id ? 'Guardar cambios' : 'Crear empleado'}</button>
          </div>
        </form>
      </div>
    </Ventana>}
    <div className="catalog-toolbar">

      <CatalogFilters catalog={catalog} placeholder="Buscar empleados">
        <select aria-label="Rol" value={role} onChange={event => setRole(event.target.value)}>
          <option value="">Todos los roles</option>
          <option>Empleado</option>
          <option>Administrador</option>
        </select>
      </CatalogFilters>
    </div>
    {!busy && results.length === 0 && <p className="catalog-empty" role="status">No se encontraron registros.</p>}
    <div className="rib-scroll">
      <table className="rib-table"><thead><tr><th>Folio</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{results.map(row => <tr key={row.id}><td><Folio id={row.id} /></td>
          <td>{row.nombre}</td><td>{row.email}</td><td>{row.rol}</td>
          <td><Estado valor={row.activo ? 'Activo' : 'Inactivo'} /></td>
          <td><div className="tabla-acciones">
            <button type="button" className="btn-accion btn-editar" title="Editar" aria-label="Editar" onClick={() => setEditing(row)}><Edit size={16} /></button>
            {row.id !== user.id && (row.activo
              ? <button type="button" className="btn-accion btn-eliminar" title="Desactivar" aria-label="Desactivar" disabled={busy} onClick={async () => {
              if (await confirmar('¿Desactivar esta cuenta?')) change('DELETE', row.id);
              }}><UserX size={16} /></button>
              : <RestoreButton disabled={busy} onClick={() => change('PATCH', row.id, { activo: true })} />
            )}
          </div></td>
        </tr>)}</tbody>
      </table>
    </div>
      <Inactivos titulo="Empleados inactivos" rows={catalog.archivedResults.filter(row => !role || row.rol === role)} columns={[['Nombre','nombre'],['Correo','email'],['Rol','rol']]}
      identify={row => row.id} change={change} busy={busy} empleados />
  </section>;
}
