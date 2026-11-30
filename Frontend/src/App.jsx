import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { api } from './api';
import Login from './components/Login';
import Menu from './components/Menu';
import Clientes from './components/Clientes';
import Productos from './components/Productos';
import Proveedores from './components/Proveedores';
import Categorias from './components/Categorias';
import Tipos from './components/Tipos';
import Ventas from './components/Ventas';
import Inicio from './components/Inicio';
import Empleados from './components/Empleados';
import './App.css';

export default function App() {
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
        <Route path="/" element={user ? <Navigate to="/inicio" replace /> : <Login onLogin={setUser} />} />
        <Route element={user ? <Menu user={user} onLogout={() => setUser(null)} /> : <Navigate to="/" replace />}>
          <Route path="/menu" element={<Navigate to="/inicio" replace />} />
          <Route path="/inicio" element={<Inicio user={user} />} />
          <Route path="/clientes" element={<Clientes />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/proveedores" element={<Proveedores />} />
          <Route path="/categorias" element={<Categorias />} />
          <Route path="/tipos" element={<Tipos />} />
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/empleados" element={user?.rol === 'Administrador' ? <Empleados /> : <Navigate to="/inicio" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
