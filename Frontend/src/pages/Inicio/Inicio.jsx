import { imagenProducto } from '../../assets/productos/imagen.js';
import DetalleVenta from '../../components/DetalleVenta.jsx';
import { Estado, Folio } from '../../components/Indicadores.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Martini, Package, Users, ShoppingCart, CircleDollarSign, TriangleAlert, CirclePlus, ChevronRight, Sparkles } from 'lucide-react';
import { api } from '../../api/client.js';

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const date = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' });
const shortcuts = [
  ['/ventas?nuevo', 'Nueva venta', CirclePlus],
  ['/productos?nuevo', 'Nuevo producto', Package],
  ['/clientes?nuevo', 'Nuevo cliente', Users],
];

export default function Inicio({ user }) {
  const [detalle, setDetalle] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api('dashboard').then(result => { if (active) setData(result); })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [attempt]);
  return <div className="rib-dashboard">
    {detalle && <DetalleVenta venta={detalle} onClose={() => setDetalle(null)} />}
    <section className="rib-hero">
      <div>
        <p className="rib-date">{date.format(new Date())}</p>
        <h2>Hola, {user.nombre}</h2>
        <p>Esto es lo que está pasando en Riblue.</p>
        <div className="rib-hero-actions">
          <Link className="rib-primary" to="/ventas?nuevo">Nueva venta</Link>
          <Link className="rib-outline" to="/productos">Ver catálogo</Link>
        </div>
      </div>
      <div className="rib-illustration" aria-hidden="true"><Martini size={142} strokeWidth={1.15} /><Sparkles size={44} /></div>
    </section>
    {error && <p role="alert" className="rib-error">{error} <button onClick={() => { setError(''); setAttempt(attempt + 1); }}>Reintentar</button></p>}
    {!data && !error && <p role="status">Cargando resumen…</p>}
    {data && <>
      <section className="rib-metrics" aria-label="Indicadores">
        <div className="rib-card rib-highlight"><span className="rib-icon"><CircleDollarSign size={20} /></span>
          <span>Ventas totales</span><strong>{currency.format(data.totalVentas)}</strong><small>Sin contar ventas canceladas</small>
        </div>
        {[
          [ShoppingCart, data.cantidadVentas, 'Ventas', 'Registradas', 'lavender', '/ventas'],
          [Package, data.cantidadProductos, 'Productos', 'En el catálogo', 'sand', '/productos'],
          [Users, data.cantidadClientes, 'Clientes', 'Registrados', 'green', '/clientes'],
          [TriangleAlert, data.cantidadStockBajo, 'Stock bajo', '5 unidades o menos', 'amber', '/productos?stock=bajo'],
        ].map(([Icon, value, label, hint, tone, to]) => <Link className="rib-card rib-metric rib-metric-link" to={to} key={label}>
          <span className={'rib-icon ' + tone}><Icon size={20} aria-hidden="true" /></span>
          <ChevronRight className="rib-metric-arrow" size={18} aria-hidden="true" />
          <strong>{value}</strong><span>{label}</span><small>{hint}</small>
        </Link>)}
      </section>
      <section className="rib-card">
        <div className="rib-card-heading"><h3>Tu catálogo</h3><Link to="/productos">Ver todos <ChevronRight size={16} /></Link></div>
        {data.catalogo.length ? <div className="rib-catalog">{data.catalogo.map(p => <Link to="/productos" key={p.id}>
          <div className="rib-product-art"><img src={imagenProducto(p)} alt="" loading="lazy" /></div>
          <strong>{p.nombre}</strong><small>{currency.format(p.precio)}</small>
        </Link>)}</div> : <p className="rib-empty">Aún no hay productos en el catálogo.</p>}
      </section>
      <div className="rib-bottom">
        <section className="rib-card">
          <div className="rib-card-heading"><h3>Ventas recientes</h3><Link to="/ventas">Ver todas <ChevronRight size={16} /></Link></div>
          {data.ventasRecientes.length ? <ul className="rib-sales">{data.ventasRecientes.map(sale => <li key={sale.id_venta}>
            <div><button className="rib-text-button" onClick={() => setDetalle(sale)}>Venta <Folio id={sale.id_venta} /></button><small>{sale.cliente_nombre}</small></div>
            <Estado valor={sale.estado} /><strong>{currency.format(sale.total)}</strong>
          </li>)}</ul> : <p className="rib-empty">Aún no se han registrado ventas.</p>}
        </section>
        <div className="rib-side-cards">
          <section className="rib-card rib-shortcuts"><h3>Accesos rápidos</h3>
            {shortcuts.filter(([to]) => user.rol === 'Administrador' || to !== '/productos?nuevo').map(([to, label, Icon]) => <Link to={to} key={to}><Icon size={19} /> {label}</Link>)}
          </section>
          <section className="rib-card"><h3>Por agotarse</h3>
            {data.stockBajo.length ? <ul className="rib-stock">{data.stockBajo.map(p => <li key={p.id}>
              <span className="rib-icon sand"><Package size={18} /></span><strong>{p.nombre}</strong><span>{p.stock} en stock <Estado valor={p.stock ? "Stock bajo" : "Agotado"} /></span>
            </li>)}</ul> : <p className="rib-empty">No hay productos con stock bajo.</p>}
          </section>
        </div>
      </div>
    </>}
  </div>;
}
