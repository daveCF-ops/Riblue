import { useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useRecords } from '../api';
import { formatMoney } from '../fields';
import { productTypeLabel } from '../productTypes';
import FormularioProducto from './Modals/FormularioProducto';
import FormularioTipo from './Modals/FormularioTipo';
import CatalogFilters from './CatalogFilters';
import CatalogSections from './CatalogSections';
import RestoreButton from './RestoreButton';
import useCatalog from './useCatalog';
import './Productos.css';

export default function Productos() {
  const { rol } = useOutletContext();
  const admin = rol === 'Administrador';
  const { rows: products, busy, error, change } = useRecords('productos');
  const { rows: categories, busy: categoriesBusy } = useRecords('categorias');
  const { rows: types, busy: typesBusy, error: typesError, change: changeType } = useRecords('tipos');
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(() => admin && params.has('nuevo'));
  const [editing, setEditing] = useState(null);
  const [typeOpen, setTypeOpen] = useState(false);
  const [filter, setFilter] = useState('todos');
  const lowStock = params.get('stock') === 'bajo';
  const catalog = useCatalog(products, product => [product.id, product.nombre, product.categoria], [
    { key: 'name', label: 'Nombre', value: p => p.nombre },
    { key: 'category', label: 'Categoría', value: p => p.categoria },
    { key: 'price', label: 'Precio', value: p => p.precio },
    { key: 'stock', label: 'Existencias', value: p => p.stock },
  ]);
  const groups = [...types].sort((a, b) => a.id - b.id);
  const activeCategories = new Set(categories.filter(category => category.activo).map(category => category.id_categoria));
  const visibleGroups = groups.filter(type => filter === 'todos' || filter === String(type.id)).map(type => ({
    type,
    rows: catalog.results.filter(product => product.id_tipo === type.id &&
      (!lowStock || (type.codigo !== 'servicio' && activeCategories.has(product.id_categoria) && product.stock <= 5))),
  })).filter(group => !lowStock || group.rows.length > 0);

  function updateStockFilter(event) {
    const next = new URLSearchParams(params);
    if (event.target.value === 'bajo') next.set('stock', 'bajo');
    else next.delete('stock');
    setParams(next);
  }

  function close() {
    setOpen(false);
    if (params.has('nuevo')) {
      const next = new URLSearchParams(params);
      next.delete('nuevo');
      setParams(next, { replace: true });
    }
  }

  return <div className="producto-container">
    <div className="producto-header catalog-header">
      <h2>Catálogo de productos</h2>
      {admin && <div className="catalog-actions">
        <button className="btn-agregar" onClick={() => setTypeOpen(true)}><Plus size={18} /> Nuevo tipo</button>
        <button className="btn-agregar" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={18} /> Nuevo producto</button>
      </div>}
    </div>
    {error && <p className="rib-error" role="alert">{error}</p>}
    {!typeOpen && typesError && <p className="rib-error" role="alert">{typesError}</p>}
    <div className="catalog-toolbar">
      {admin && <CatalogSections catalog={catalog} />}
      <CatalogFilters catalog={catalog} placeholder="Buscar productos">
        <select aria-label="Tipo de producto" value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="todos">Todos los tipos</option>
          {groups.map(type => <option key={type.id} value={type.id}>{productTypeLabel(type)}</option>)}
        </select>
        <select aria-label="Existencias" value={lowStock ? 'bajo' : ''} onChange={updateStockFilter}>
          <option value="">Todas las existencias</option>
          <option value="bajo">Stock bajo (≤ 5)</option>
        </select>
      </CatalogFilters>
    </div>
    {lowStock && !busy && !typesBusy && !categoriesBusy && visibleGroups.length === 0 &&
      <p className="catalog-empty" role="status">No se encontraron productos con stock bajo.</p>}
    {visibleGroups.map(({ type, rows }) => {
      return <section key={type.id}>
        <h3>{productTypeLabel(type)}</h3>
        {rows.length === 0 ? <p>Sin registros.</p> : <div className="tabla-container"><table className="tabla-productos">
          <colgroup>
            <col className="producto-col-nombre" /><col /><col className="producto-col-precio" /><col className="producto-col-stock" />
            {admin && <><col className="producto-col-estado" /><col className="producto-col-acciones" /></>}
          </colgroup>
          <thead><tr><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Existencias</th>
            {admin && <><th>Estado</th><th>Acciones</th></>}</tr></thead>
          <tbody>{rows.map(product => <tr key={product.id}>
            <td>{product.nombre}</td><td>{product.categoria}</td><td>{formatMoney(product.precio)}</td>
            <td>{type.codigo === 'servicio' ? '—' : product.stock}</td>
            {admin && <><td>{product.activo ? 'Activo' : 'Inactivo'}</td><td><div className="acciones">
              <button className="btn-accion btn-editar" title="Editar" aria-label="Editar" onClick={() => { setEditing(product); setOpen(true); }}><Edit size={16} /></button>
              {product.activo
                ? <button className="btn-accion btn-eliminar" title="Desactivar" aria-label="Desactivar" disabled={busy} onClick={() => {
                  if (window.confirm('¿Desactivar este registro?')) change('DELETE', product.id);
                }}><Trash2 size={16} /></button>
                : <RestoreButton disabled={busy} onClick={() => change('PATCH', product.id, { activo: true })} />}
            </div></td></>}
          </tr>)}</tbody>
        </table></div>}
      </section>;
    })}
    <FormularioProducto error={error} busy={busy} mostrarModal={open} onClose={close}
      onSave={async data => { if (await change(editing ? 'PUT' : 'POST', editing?.id, data)) close(); }}
      productoEditando={editing} categorias={categories} tipos={types} />
    <FormularioTipo error={typesError} busy={typesBusy} mostrarModal={typeOpen} onClose={() => setTypeOpen(false)}
      onSave={async data => { if (await changeType('POST', null, data)) setTypeOpen(false); }} />
  </div>;
}
