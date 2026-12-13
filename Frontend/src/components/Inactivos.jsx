import { Estado, Folio } from './Indicadores.jsx';
import { useId, useState } from 'react';
import RestoreButton from './RestoreButton.jsx';

const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' });

export default function Inactivos({ titulo, rows, columns, identify, change, busy, empleados = false, acciones }) {
  const id = useId();
  const [notice, setNotice] = useState('');
  if (!rows.length && !notice) return null;
  return <section className="catalog-archived" aria-labelledby={id}>
    <h3 id={id}>{titulo}</h3>
    {notice && <p className="catalog-notice" role="status">{notice}</p>}
    {rows.length > 0 && <div className="tabla-container rib-scroll">
      <table className="rib-table"><thead><tr>
        <th scope="col">Folio</th>{columns.map(([title]) => <th key={title} scope="col">{title}</th>)}
        <th scope="col">Fecha de baja</th><th scope="col">Estado</th><th scope="col">Acción</th>
      </tr></thead><tbody>
        {rows.map(row => <tr key={identify(row)}>
          <td><Folio id={identify(row)} /></td>{columns.map(([title, accessor]) => <td key={title}>{row[accessor] ?? '—'}</td>)}
          <td>{row.fecha_baja ? fecha.format(new Date(row.fecha_baja)) : 'Sin registro'}</td>
          <td><Estado valor="Inactivo" /></td>
          <td><div className="acciones"><RestoreButton disabled={busy} empleados={empleados} nombre={row.nombre ?? row.empresa} onClick={async () => {
            setNotice('');
            if (await change('PATCH', identify(row), { activo: true })) setNotice('Registro reactivado.');
          }} />{acciones?.(row)}</div></td>
        </tr>)}
      </tbody></table>
    </div>}
  </section>;
}
