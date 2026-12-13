import { ChevronRight as RutaSeparador } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Package, Tags, Users, ShoppingCart, LogOut, LayoutGrid, Truck, Martini, PanelLeft, Contact, Warehouse, FileText } from 'lucide-react';
import { api } from '../api/client.js';

const pages = [
  ['inicio', 'Inicio', LayoutGrid],
  ['productos', 'Productos', Package],
  ['categorias', 'Categorías', Tags],
  ['ventas', 'Ventas', ShoppingCart],
  ['clientes', 'Clientes', Users],
  ['proveedores', 'Proveedores', Truck],
  ['almacen', 'Almacén', Warehouse],
];

export default function Menu({ user, onLogout }) {
  const [open, setOpen] = useState(() => !window.matchMedia('(max-width: 760px)').matches);
  const [error, setError] = useState('');
  const { pathname } = useLocation();
  const home = pathname === '/inicio';
  async function logout() {
    try { await api('salir', 'POST'); onLogout(); }
    catch (err) { setError(err.message); }
  }
  const link = ([path, title, Icon]) => <NavLink key={path} to={'/' + path} onClick={() => {
    if (window.matchMedia('(max-width: 760px)').matches) setOpen(false);
  }}><Icon size={19} />{title}</NavLink>;

  return <div className={'rib-shell' + (open ? ' rib-open' : '')}>
    {open && <aside className="rib-sidebar" id="rib-navigation">
      <div className="rib-brand"><span><Martini size={23} /></span><div><strong>RIBLUE</strong><small>Gestión de coctelería</small></div></div>
      <nav aria-label="Menú principal">
        <h2>Menú principal</h2>
        {pages.map(link)}
        {user.rol === 'Administrador' && <><h2>Administración</h2>{link(['empleados', 'Empleados', Contact])}{link(['informes', 'Informes', FileText])}</>}
      </nav>
      <footer>Sistema administrativo</footer>
    </aside>}
    <main className="rib-main">
      <header className="rib-header">
        <button className="rib-toggle" aria-label="Alternar menú" aria-expanded={open} aria-controls="rib-navigation" onClick={() => setOpen(!open)}><PanelLeft size={20} /></button>
        <div><h1>{home ? 'Panel principal' : pages.find(([key]) => pathname === '/' + key)?.[1] ||
          ({ '/seguridad': 'Seguridad', '/informes': 'Informes' }[pathname] ?? 'Empleados')}</h1>
          {home && <p>Resumen general del negocio</p>}</div>
        <Link className="rib-account" to="/seguridad" aria-label="Seguridad de mi cuenta"><span>{user.nombre[0].toUpperCase()}</span><b>{user.nombre}</b></Link>
        <button className="rib-logout" onClick={logout}><LogOut size={18} /> Cerrar sesión</button>
      </header>
      {error && <p className="rib-error" role="alert">{error}</p>}
      <div className="rib-content">{!home && <nav className="rib-breadcrumb" aria-label="Ruta de navegación">
        <Link to="/inicio">Inicio</Link><RutaSeparador size={15} aria-hidden="true" />
        {["/empleados", "/seguridad", "/informes"].includes(pathname) && <>
          <span>Administración</span><RutaSeparador size={15} aria-hidden="true" />
        </>}
        <span aria-current="page">{pages.find(([key]) => pathname === '/' + key)?.[1] ??
          ({ '/seguridad': 'Seguridad', '/informes': 'Informes', '/empleados': 'Empleados' }[pathname] ?? 'Administración')}</span>
      </nav>}<Outlet context={user} /></div>
    </main>
  </div>;
}
