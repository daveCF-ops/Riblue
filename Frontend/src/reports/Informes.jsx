import { X } from 'lucide-react';
import { general, opcionesGeneral } from './general.js';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { FileDown } from 'lucide-react';
import { api } from '../api/client.js';
import { diaMexico, filtrar, indicadores, inventario, opcionesEstado, prepararReporte, reportes, series } from './datos.js';
import './Informes.css';
import { formatMoney } from '../utils/fields.js';

const Grafica = lazy(() => import('./Grafica.jsx'));
const tabs = [['ventas','Ventas'],['pedidos','Pedidos'],['inventario','Inventario'],['catalogos','Catálogos']];
const fuentes = {
  ventas: ['ventas'], pedidos: ['pedidos'], inventario: ['productos','insumos','tipos'],
  productos: ['productos'], clientes: ['clientes'], proveedores: ['proveedores'],
};
const sinFilas = [];
const inicial = { desde: '', hasta: '', estado: '', grupo: 'mes', articulo: '', categoria: '', unidad: '', clave: '' };

function useDatos(tipo) {
  const cache = useRef(new Map());
  const [resultado, setResultado] = useState(null);
  useEffect(() => {
    let vigente = true;
    const recursos = fuentes[tipo];
    const peticiones = recursos.map(async recurso => {
      if (!cache.current.has(recurso)) {
        cache.current.set(recurso, api(recurso).catch(error => {
          cache.current.delete(recurso);
          throw error;
        }));
      }
      return [recurso, await cache.current.get(recurso)];
    });
    Promise.all(peticiones).then(entries => {
      if (vigente) setResultado({ tipo, data: Object.fromEntries(entries) });
    }).catch(error => { if (vigente) setResultado({ tipo, error: error.message }); });
    return () => { vigente = false; };
  }, [tipo]);
  return resultado?.tipo === tipo ? resultado : null;
}

export default function Informes() {
  const [tab, setTab] = useState('ventas');
  const [catalogo, setCatalogo] = useState('productos');
  const [modo, setModo] = useState('periodo');
  const [filtros, setFiltros] = useState(inicial);
  const [modal, setModal] = useState(false);
  const [error, setError] = useState('');
  const zonaGraficas = useRef(null);
  const tipo = tab === 'catalogos' ? catalogo : tab;
  const cargado = useDatos(tipo);
  const origen = useMemo(() => tipo === 'inventario' && cargado?.data ? inventario(cargado.data) :
    cargado?.data?.[tipo] ?? sinFilas, [cargado,tipo]);
  const filtrados = useMemo(() => filtrar(tipo,origen,filtros), [tipo,origen,filtros]);
  const graficas = useMemo(() => series(tipo,filtrados,origen,filtros), [tipo,filtrados,origen,filtros]);
  const resumen = indicadores(tipo,filtrados);
  const tabla = prepararReporte(tipo,filtrados);
  const temporal = tab === 'ventas' || tab === 'pedidos';
  const rangoInvalido = filtros.desde && filtros.hasta && filtros.desde > filtros.hasta;

  function filtro(key, value) {
    setFiltros(actual => ({ ...actual, [key]: value }));
  }

  function cambiarTab(value) {
    setTab(value);
    setModo('periodo');
    setFiltros(inicial);
    setError('');
  }

  const filtroTexto = [
    temporal && 'Zona: Ciudad de México',
    filtros.desde && 'Desde ' + filtros.desde, filtros.hasta && 'Hasta ' + filtros.hasta,
    filtros.estado && 'Estado: ' + filtros.estado,
    filtros.articulo && 'Artículo: ' + filtros.articulo,
    filtros.clave && origen.find(row => row.clave === filtros.clave)?.nombre,
    filtros.categoria && 'Categoría: ' + filtros.categoria,
    filtros.unidad && 'Unidad: ' + filtros.unidad,
  ].filter(Boolean).join(' · ');

  async function exportar(opciones) {
    if (opciones.salida === 'general') {
      const { descargarPDF } = await import('./pdf.js');
      await descargarPDF(await general(opciones, filtros));
      setModal(false);
      return;
    }
    const detalle = opciones.folio && filtrados.find(row => String(row.id_venta ?? row.id) === opciones.folio);
    const rows = detalle ? detalle.items ?? detalle.productos : filtrados;
    const datos = prepararReporte(opciones.salida,rows,detalle,filtroTexto);
    datos.indicadores = opciones.indicadores ? resumen : [];
    datos.incluirTabla = opciones.tabla;
    datos.graficas = opciones.graficas ? Array.from(zonaGraficas.current.querySelectorAll('canvas[data-report-chart]'),
      canvas => {
        const titulo = canvas.dataset.reportChart;
        const serie = graficas.find(row => row.titulo === titulo);
        const numero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: serie.decimales ? 3 : 0 });
        return { titulo, imagen: canvas.toDataURL('image/png'), proporcion: canvas.width / canvas.height,
          valores: serie.datos.map(([nombre, valor]) => [nombre, serie.dinero ? formatMoney(valor) : numero.format(valor)]) };
      }) : [];
    const { descargarPDF } = await import('./pdf.js');
    await descargarPDF(datos);
    setModal(false);
  }

  return <section className="reportes">
    <header className="report-heading">
      <h2>Informes</h2>
      <button type="button" className="btn-guardar report-action" disabled={!cargado?.data || rangoInvalido}
        onClick={() => { setError(''); setModal(true); }}><FileDown size={17} /> Generar PDF</button>
    </header>
    <nav className="report-tabs" aria-label="Secciones de informes">
      {tabs.map(([key,label]) => <button key={key} type="button" aria-pressed={tab === key}
        onClick={() => cambiarTab(key)}>{label}</button>)}
    </nav>
    <div className="rib-card report-filters">
      {tab === 'catalogos' && <label className="form-group">Catálogo
        <select value={catalogo} onChange={event => { setCatalogo(event.target.value); setFiltros(inicial); }}>
          {['productos','clientes','proveedores'].map(key => <option key={key} value={key}>{reportes[key]}</option>)}
        </select>
      </label>}
      {temporal && <>
        <label className="form-group">Consulta
          <select value={modo} onChange={event => {
            const valor = event.target.value;
            const dia = valor === 'dia' ? filtros.desde || diaMexico(Date.now()) : '';
            setModo(valor); setFiltros(actual => ({ ...actual, desde: dia, hasta: dia }));
          }}><option value="periodo">Por periodo</option><option value="dia">Por día</option></select>
        </label>
        <label className="form-group">{modo === 'dia' ? 'Día' : 'Desde'}
          <input type="date" value={filtros.desde} max={modo === 'periodo' ? filtros.hasta || undefined : undefined}
            onChange={e => {
              const dia = e.target.value;
              setFiltros(actual => ({ ...actual, desde: dia, hasta: modo === 'dia' ? dia : actual.hasta }));
            }} />
        </label>
        {modo === 'periodo' && <label className="form-group">Hasta
          <input type="date" value={filtros.hasta} min={filtros.desde || undefined} onChange={e => filtro('hasta',e.target.value)} />
        </label>}
        {tipo === 'ventas' && <label className="form-group">Agrupar ingresos
          <select value={filtros.grupo} onChange={e => filtro('grupo',e.target.value)}>
            {['semana','mes','año'].map(key => <option key={key}>{key}</option>)}
          </select>
        </label>}
      </>}
      {tipo === 'inventario' && <>
        <label className="form-group">Tipo de artículo
          <select value={filtros.articulo} onChange={e => setFiltros(actual => ({
            ...actual, articulo: e.target.value, clave: '', categoria: '', unidad: '',
          }))}>
            <option value="">Todos</option><option>Producto</option><option>Insumo</option>
          </select>
        </label>
        {filtros.articulo && <label className="form-group">Artículo específico
          <select value={filtros.clave} onChange={e => filtro('clave',e.target.value)}>
            <option value="">Todos</option>
            {origen.filter(row => row.tipo === filtros.articulo).map(row => <option key={row.clave} value={row.clave}>{row.nombre}</option>)}
          </select>
        </label>}
        {filtros.articulo !== 'Insumo' && <label className="form-group">Categoría
          <select value={filtros.categoria} onChange={e => filtro('categoria',e.target.value)}>
            <option value="">Todas</option>
            {[...new Set(origen.map(row => row.categoria).filter(Boolean))].sort().map(x => <option key={x}>{x}</option>)}
          </select>
        </label>}
        <label className="form-group">Unidad
          <select value={filtros.unidad} onChange={e => filtro('unidad',e.target.value)}>
            <option value="">Todas</option>
            {[...new Set(origen.map(row => row.unidad).filter(Boolean))].sort().map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
      </>}
      <label className="form-group">Estado
        <select value={filtros.estado} onChange={e => filtro('estado',e.target.value)}>
          <option value="">Todos</option>{opcionesEstado(tipo).map(x => <option key={x}>{x}</option>)}
        </select>
      </label>
    </div>
    {(error || cargado?.error || rangoInvalido) && <p className="rib-error" role="alert">
      {error || cargado?.error || 'La fecha inicial debe ser anterior o igual a la final.'}
    </p>}
    {!cargado && <p role="status">Consultando informe…</p>}
    {cargado?.data && !rangoInvalido && <>
      {resumen.length > 0 && <div className="report-metrics">{resumen.map(([label,value]) =>
        <div className="rib-card" key={label}><span>{label}</span><b>{value}</b></div>)}</div>}
      <section className="rib-card">
        <header className="report-heading"><h3>Resultados</h3><span>{filtrados.length} registros</span></header>
        {tabla.registros.length ? <div className="rib-scroll report-results" tabIndex={0} aria-label="Resultados del informe">
          <table className="rib-table"><thead><tr>{tabla.campos.map((campo,i) =>
            <th key={campo} scope="col" className={tabla.alineados[i] ? 'report-number' : undefined}>{campo}</th>)}</tr></thead>
            <tbody>{tabla.registros.map((row,i) => <tr key={filtrados[i].clave ?? filtrados[i].id ?? filtrados[i].id_venta ?? filtrados[i].id_cliente}>
              {row.map((value,j) => <td key={j} className={tabla.alineados[j] ? 'report-number' : undefined}>{value}</td>)}
            </tr>)}</tbody>
          </table>
        </div> : <p className="report-empty">No hay registros para estos filtros.</p>}
        {tabla.total && <p className="report-total">{tabla.total}</p>}
      </section>
      <div ref={zonaGraficas} className="report-graphs">
        <Suspense fallback={<p>Cargando gráficas…</p>}>{graficas.map(serie => <Grafica key={serie.titulo} serie={serie} />)}</Suspense>
      </div>
    </>}
    {modal && <Configurar tipo={tipo} filas={filtrados} puedeGraficar={graficas.some(serie => serie.datos.some(([,value]) => value > 0))}
      puedeIndicadores={resumen.length > 0} filtros={filtroTexto} close={() => setModal(false)} onSave={exportar} />}
  </section>;
}

function Configurar({ tipo, filas, puedeGraficar, puedeIndicadores, filtros, close, onSave }) {
  const dialog = useRef(null);
  const [salida, setSalida] = useState(tipo);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { const element = dialog.current; element.showModal(); return () => element.close(); }, []);
  const tipoDetalle = { ventas: 'venta', pedidos: 'pedido' }[tipo];
  const detalle = salida === tipoDetalle;
  async function guardar(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const secciones = data.getAll('secciones');
    if (salida === 'general' && !secciones.length) {
      setError('Selecciona al menos una sección del informe.');
      return;
    }
    if (salida !== 'general' && !data.has('tabla') && !data.has('indicadores') && !data.has('graficas')) {
      setError('Selecciona al menos una sección del PDF.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await onSave({ salida, secciones, folio: data.get('folio'), tabla: data.has('tabla'),
        indicadores: data.has('indicadores'), graficas: data.has('graficas') });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="modal-content rib-native-dialog" aria-labelledby="config-reporte"
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <header className="modal-header"><h3 id="config-reporte">Configurar PDF</h3><button className="btn-cerrar" type="button" aria-label="Cerrar" disabled={busy} onClick={close}><X size={20} /></button></header>
    <form className="categoria-form" onSubmit={guardar}>
      {error && <p className="rib-error" role="alert">{error}</p>}
      <label className="form-group">Tipo de reporte
        <select aria-label="Tipo de reporte" value={salida} onChange={e => setSalida(e.target.value)}>
          <option value={tipo}>{reportes[tipo]}</option>
          <option value="general">Informe general completo</option>
          {tipoDetalle && <option value={tipoDetalle}>{reportes[tipoDetalle]}</option>}
        </select>
      </label>
      {filtros && <p className="report-filter-note">{filtros}</p>}
      {detalle && <label className="form-group">Folio
        <select aria-label="Folio" name="folio" required defaultValue="">
          <option value="">Selecciona un folio</option>
          {filas.map(row => <option key={row.id_venta ?? row.id} value={row.id_venta ?? row.id}>
            #{row.id_venta ?? row.id} {row.cliente_nombre ?? row.proveedor}
          </option>)}
        </select>
      </label>}
      {salida === 'general' ? <fieldset className="report-checks"><legend>Secciones</legend>
        <button type="button" className="rib-outline" onClick={event => {
          const checks = [...event.currentTarget.form.querySelectorAll('input[name=secciones]')];
          const marcar = checks.some(input => !input.checked);
          checks.forEach(input => { input.checked = marcar; });
        }}>Marcar o desmarcar todas</button>
        {opcionesGeneral.map(([id, label]) => <label key={id}><input type="checkbox" name="secciones" value={id} defaultChecked /> {label}</label>)}
      </fieldset> : <fieldset className="report-checks"><legend>Contenido</legend>
        <label><input type="checkbox" name="tabla" defaultChecked /> Tabla</label>
        {!detalle && puedeIndicadores && <label><input type="checkbox" name="indicadores" defaultChecked /> Indicadores</label>}
        {!detalle && puedeGraficar && <label><input type="checkbox" name="graficas" /> Gráficas</label>}
      </fieldset>}
      <div className="modal-footer"><button type="button" className="btn-cancelar" onClick={close} disabled={busy}>Cancelar</button>
        <button className="btn-guardar" disabled={busy}>{busy ? 'Generando…' : 'Generar PDF'}</button></div>
    </form>
  </dialog>;
}
