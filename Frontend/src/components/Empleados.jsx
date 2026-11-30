import { useState } from 'react';
import { useRecords } from '../api';

export default function Empleados() {
  const { rows, busy, error, change } = useRecords('empleados');
  const [editing, setEditing] = useState(null);
  async function save(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    data.activo = data.activo === 'on';
    if (await change(editing.id ? 'PUT' : 'POST', editing.id, data)) setEditing(null);
  }
  return <section className="rib-card">
    <div className="rib-card-heading"><h2>Gestión de empleados</h2><button className="rib-primary" onClick={() => setEditing({ activo: 1 })}>Nuevo empleado</button></div>
    {error && <p className="rib-error" role="alert">{error}</p>}
    {editing && <form className="rib-employee-form" key={editing.id || 'nuevo'} onSubmit={save}>
      <label>Nombre<input required name="nombre" maxLength={500} defaultValue={editing.nombre}
        onChange={event => { event.currentTarget.value = event.currentTarget.value.toUpperCase(); }} /></label>
      <label>Correo<input required type="email" name="email" defaultValue={editing.email} /></label>
      <label>Contraseña<input name="password" type="password" autoComplete="new-password" minLength={12} required={!editing.id} placeholder={editing.id ? 'Dejar en blanco para conservarla' : 'Mínimo 12 caracteres'} /></label>
      <label>Rol<select name="rol" defaultValue={editing.rol || 'Empleado'}><option>Empleado</option><option>Administrador</option></select></label>
      <label className="rib-checkbox"><input type="checkbox" name="activo" defaultChecked={Boolean(editing.activo)} />Cuenta activa</label>
      <div className="rib-actions"><button type="button" onClick={() => setEditing(null)}>Cancelar</button><button disabled={busy}>Guardar</button></div>
    </form>}
    <div className="rib-scroll">
      <table className="rib-table"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <td>{row.nombre}</td><td>{row.email}</td><td>{row.rol}</td><td>{row.activo ? 'Activo' : 'Inactivo'}</td>
          <td><button onClick={() => setEditing(row)}>Editar</button></td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}
