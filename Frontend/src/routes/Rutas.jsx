import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { api } from '../api/client.js';
import Login from '../pages/Login/Login.jsx';
import Menu from '../components/Menu.jsx';
import Clientes from '../pages/Clientes/Clientes.jsx';
import Productos from '../pages/Productos/Productos.jsx';
import Proveedores from '../pages/Proveedores/Proveedores.jsx';
import Almacen from '../pages/Almacen/Almacen.jsx';
import Seguridad from '../pages/Seguridad/Seguridad.jsx';
import Categorias from '../pages/Categorias/Categorias.jsx';
import Ventas from '../pages/Ventas/Ventas.jsx';
import Inicio from '../pages/Inicio/Inicio.jsx';
import Empleados from '../pages/Empleados/Empleados.jsx';
import '../styles/App.css';

const Informes = lazy(() => import('../reports/Informes.jsx'));

export default function Rutas() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('riblue-session-expired', expired);
    api('sesion').then(setUser).catch(expired);
    return () => window.removeEventListener('riblue-session-expired', expired);
  }, []);
  if (user === undefined) return <p role="status">Cargando Riblue…</p>;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={user && !window.location.hash.startsWith('#recuperar=')
          ? <Navigate to="/inicio" replace /> : <Login onLogin={setUser} />} />
        <Route element={user ? <Menu user={user} onLogout={() => setUser(null)} /> : <Navigate to="/" replace />}>
          <Route path="/menu" element={<Navigate to="/inicio" replace />} />
          <Route path="/inicio" element={<Inicio user={user} />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/proveedores" element={<Proveedores />} />
          <Route path="/almacen" element={<Almacen />} />
          <Route path="/seguridad" element={<Seguridad />} />
          <Route path="/informes" element={user?.rol === 'Administrador'
            ? <Suspense fallback={<p>Cargando informes…</p>}><Informes /></Suspense> : <Navigate to="/inicio" replace />} />
          <Route path="/categorias" element={<Categorias />} />
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/empleados" element={user?.rol === 'Administrador' ? <Empleados /> : <Navigate to="/inicio" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
