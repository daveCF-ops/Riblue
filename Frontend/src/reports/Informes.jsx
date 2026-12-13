import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { prepararReporte, reportes } from './datos.js';
import useInventory from '../hooks/useInventory.js';

const Grafica = lazy(() => import('./Grafica.jsx'));
const modulos = ['ventas', 'pedidos', 'clientes', 'proveedores'];

export default function Informes() {
  const { articulos, products, busy: inventarioCargando, error: errorInventario } = useInventory();
  const [data, setData] = useState(null);
  const [tipo, setTipo] = useState('ventas');
  const [folio, setFolio] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [grafica, setGrafica] = useState('periodo');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let vigente = true;
    Promise.all(modulos.map(modulo => api(modulo))).then(listas => {
      if (vigente) setData(Object.fromEntries(modulos.map((modulo, i) => [modulo, listas[i]])));
    }).catch(err => { if (vigente) setError(err.message); });
    return () => { vigente = false; };
  }, []);

  function periodo(rows, key) {
    return rows.filter(row => {
      if (!row[key]) return !desde && !hasta;
      const date = new Date(row[key]);
      const day = new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,10);
      return (!desde || day >= desde) && (!hasta || day <= hasta);
    });
  }

  const filtradas = data && { ...data, productos: products.rows,
    ventas: periodo(data.ventas,'fecha'), pedidos: periodo(data.pedidos,'fechaEntrega') };
  const opciones = tipo === 'venta' ? filtradas?.ventas : tipo === 'pedido' ? filtradas?.pedidos : null;
  const detalle = opciones?.find(row => String(row.id_venta ?? row.id) === folio);

  async function exportar(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const rows = tipo === 'inventario' ? articulos :
        tipo === 'venta' ? detalle.items : tipo === 'pedido' ? detalle.productos : filtradas[tipo];
      const filtros = (desde || hasta) && ['ventas','venta','pedidos','pedido'].includes(tipo)
        ? 'Periodo ' + (desde || 'inicio') + ' a ' + (hasta || 'hoy') : '';
      const { descargarPDF } = await import('./pdf.js');
      await descargarPDF(prepararReporte(tipo, rows, detalle, filtros));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="proveedor-container">
    <div className="proveedor-header catalog-header"><h2>Informes</h2></div>
    {(error || errorInventario) && <p role="alert" className="rib-error">{error || errorInventario}</p>}
    <form className="categoria-form pedido-partidas" onSubmit={exportar}>
      <div className="pedido-campos">
        <label className="form-group">Informe
          <select aria-label="Informe" value={tipo} onChange={e => { setTipo(e.target.value); setFolio(''); }}>
            {Object.entries(reportes).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="form-group">Desde<input type="date" value={desde} max={hasta || undefined} onChange={e => setDesde(e.target.value)} /></label>
        <label className="form-group">Hasta<input type="date" value={hasta} min={desde || undefined} onChange={e => setHasta(e.target.value)} /></label>
        {opciones && <label className="form-group">Folio
          <select aria-label="Folio" value={detalle ? folio : ''} onChange={e => setFolio(e.target.value)} required>
            <option value="">Selecciona un folio</option>
            {opciones.map(row => <option key={row.id_venta ?? row.id} value={row.id_venta ?? row.id}>#{row.id_venta ?? row.id} {row.cliente_nombre ?? row.proveedor}</option>)}
          </select>
        </label>}
      </div>
      <button className="btn-guardar" disabled={busy || !data || inventarioCargando || Boolean(opciones && !detalle)}>Descargar PDF</button>
    </form>
    {filtradas && <section className="pedido-partidas">
      <label className="form-group">Gráfica
        <select aria-label="Gráfica" value={grafica} onChange={e => setGrafica(e.target.value)}>
          <option value="periodo">Ventas por mes</option><option value="productos">Productos más vendidos</option>
          <option value="categorias">Ventas por categoría</option><option value="pedidos">Pedidos por estado</option>
        </select>
      </label>
      <Suspense fallback={<p>Cargando gráfica…</p>}><Grafica datos={filtradas} tipo={grafica} /></Suspense>
    </section>}
  </div>;
}
