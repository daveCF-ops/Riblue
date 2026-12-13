import Dialogo from '../../components/Dialogo.jsx';
import { Estado, Folio } from '../../components/Indicadores.jsx';
import useConfirmacion from '../../hooks/useConfirmacion.jsx';
import { useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { ArrowRightLeft, GripVertical, ChevronUp, ChevronDown, ListOrdered, Edit, Plus, Trash2 } from 'lucide-react';
import { useRecords } from '../../hooks/useRecords.js';
import { formatMoney } from '../../utils/fields.js';
import FormularioProducto from '../../formularios/FormularioProducto.jsx';
import FormularioTipo from '../../formularios/FormularioTipo.jsx';
import CatalogFilters from '../../components/CatalogFilters.jsx';
import Inactivos from '../../components/Inactivos.jsx';
import RestoreButton from '../../components/RestoreButton.jsx';
import useCatalog from '../../hooks/useCatalog.js';
import './Productos.css';

export default function Productos() {
  const [confirmar, confirmacion] = useConfirmacion();
  const { rol } = useOutletContext();
  const admin = rol === 'Administrador';
  const { rows: products, busy, error, change } = useRecords('productos');
  const { rows: categories, busy: categoriesBusy } = useRecords('categorias');
  const { rows: types, busy: typesBusy, error: typesError, change: changeType } = useRecords('tipos');
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(() => admin && params.has('nuevo'));
  const [editing, setEditing] = useState(null);
  const [orden, setOrden] = useState(null);
  const [reasignar, setReasignar] = useState(null);
  const [destino, setDestino] = useState('');
  const [typeOpen, setTypeOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [filter, setFilter] = useState('todos');
  const lowStock = params.get('stock') === 'bajo';
  const catalog = useCatalog(products, product => [product.id, product.nombre, product.categoria], [
    { key: 'name', label: 'Nombre', value: p => p.nombre },
    { key: 'category', label: 'Categoría', value: p => p.categoria },
    { key: 'price', label: 'Precio', value: p => p.precio },
    { key: 'stock', label: 'Existencias', value: p => p.stock },
  ]);
  const groups = types.filter(type => type.activo);
  const archived = admin ? types.filter(type => !type.activo) : [];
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

  function mover(origen, destino) {
    if (typesBusy || origen < 0 || origen === destino || destino < 0 || destino >= orden.length) return;
    const siguiente = [...orden];
    siguiente.splice(destino, 0, ...siguiente.splice(origen, 1));
    setOrden(siguiente);
  }

  function close() {
    setOpen(false);
    if (params.has('nuevo')) {
      const next = new URLSearchParams(params);
      next.delete('nuevo');
      setParams(next, { replace: true });
    }
  }

  function openType(type) {
    setEditingType(type);
    setTypeOpen(true);
  }

  async function deleteType(type, definitiva = false) {
    const accion = definitiva ? "Eliminar definitivamente" : "Desactivar";
    if (await confirmar(`¿${accion} el tipo «${type.nombre}»?`) && await changeType('DELETE', type.id, { definitiva })) {
      setFilter(current => current === String(type.id) ? 'todos' : current);
    }
  }

  return <div className="producto-container rib-card admin-card">{confirmacion}
    <div className="producto-header catalog-header">
      <h2>Catálogo de productos</h2>
      {admin && <div className="catalog-actions">
        <button className="btn-agregar" onClick={() => openType(null)}><Plus size={18} /> Nuevo tipo</button>
        <button className="rib-outline" disabled={groups.length < 2} onClick={() => setOrden(groups)}><ListOrdered size={18} /> Organizar tipos</button>
        <button className="btn-agregar" onClick={() => { setEditing(null); setOpen(true); }}><Plus size={18} /> Nuevo producto</button>
      </div>}
    </div>
    {error && <p className="rib-error" role="alert">{error}</p>}
    {!typeOpen && typesError && <p className="rib-error" role="alert">{typesError}</p>}
    <div className="catalog-toolbar">

      <CatalogFilters catalog={catalog} placeholder="Buscar productos">
        <select aria-label="Tipo de producto" value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="todos">Todos los tipos</option>
          {groups.map(type => <option key={type.id} value={type.id}>{type.nombre}</option>)}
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
      const label = type.nombre;
      return <section key={type.id}>
        <div className="producto-tipo-header">
          <h3>{label}</h3>
          {admin && <div className="acciones">
            <button className="btn-accion btn-editar" title="Editar tipo" aria-label={`Editar ${label}`}
              disabled={typesBusy} onClick={() => openType(type)}><Edit size={16} /></button>
            {!["fisico", "servicio", "kit"].includes(type.codigo) && <button className="btn-accion btn-eliminar" title="Dar de baja" aria-label={`Dar de baja ${label}`}
              disabled={typesBusy} onClick={() => deleteType(type)}><Trash2 size={16} /></button>}
          </div>}
        </div>
        {rows.length === 0 ? <p className="tipo-vacio">Sin productos para esta selección.</p> : <div className="tabla-container"><table className="tabla-productos">
          <colgroup>
            <col /><col className="producto-col-nombre" /><col /><col className="producto-col-precio" /><col className="producto-col-stock" />
            {admin && <><col className="producto-col-estado" /><col className="producto-col-acciones" /></>}
          </colgroup>
          <thead><tr><th>Folio</th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Existencias</th>
            {admin && <><th>Estado</th><th>Acciones</th></>}</tr></thead>
          <tbody>{rows.map(product => <tr key={product.id}>
            <td><Folio id={product.id} /></td><td>{product.nombre}</td><td>{product.categoria}</td><td>{formatMoney(product.precio)}</td>
            <td>{type.codigo === 'servicio' ? '—' : product.stock}</td>
            {admin && <><td><Estado valor={product.activo ? 'Activo' : 'Inactivo'} /></td><td><div className="acciones">
              <button className="btn-accion btn-editar" title="Editar" aria-label="Editar" onClick={() => { setEditing(product); setOpen(true); }}><Edit size={16} /></button>
              <button className="btn-accion btn-editar" title="Cambiar tipo" aria-label="Cambiar tipo" onClick={() => { setDestino(""); setReasignar(product); }}><ArrowRightLeft size={16} /></button>
              {product.activo
                ? <button className="btn-accion btn-eliminar" title="Desactivar" aria-label="Desactivar" disabled={busy} onClick={async () => {
                  if (await confirmar('¿Desactivar este registro?')) change('DELETE', product.id);
                }}><Trash2 size={16} /></button>
                : <RestoreButton disabled={busy} onClick={() => change('PATCH', product.id, { activo: true })} />}
            </div></td></>}
          </tr>)}</tbody>
        </table></div>}
      </section>;
    })}
    {open && <FormularioProducto error={error} busy={busy} onClose={close}
      onSave={async data => { if (await change(editing ? 'PUT' : 'POST', editing?.id, data)) close(); }}
      productoEditando={editing} categorias={categories} tipos={types} />}
    {admin && <Inactivos titulo="Productos inactivos" rows={catalog.archivedResults.filter(row => (filter === 'todos' || String(row.id_tipo) === filter) && (!lowStock || row.stock <= 5))} columns={[['Producto','nombre'],['Categoría','categoria'],['Existencias','stock']]}
      identify={row => row.id} change={change} busy={busy}
      acciones={product => <button className="btn-accion btn-editar" title="Cambiar tipo" aria-label="Cambiar tipo" onClick={() => { setDestino(""); setReasignar(product); }}><ArrowRightLeft size={16} /></button>} />}
    {admin && <Inactivos titulo="Tipos inactivos" rows={archived} columns={[['Tipo','nombre'],['Descripción','descripcion']]}
      identify={row => row.id} change={changeType} busy={typesBusy}
      acciones={type => !["fisico", "servicio", "kit"].includes(type.codigo) && <button className="btn-accion btn-eliminar" title="Eliminar definitivamente" aria-label={"Eliminar definitivamente " + type.nombre} disabled={typesBusy} onClick={() => deleteType(type, true)}><Trash2 size={16} /></button>} />}
    {orden && <Dialogo titulo="Organizar tipos" onClose={() => { if (!typesBusy) setOrden(null); }}>
      {typesError && <p className="rib-error" role="alert">{typesError}</p>}
      <ol className="rib-order-list">{orden.map((tipo, i) => <li key={tipo.id}
        onDragOver={event => event.preventDefault()} onDrop={event => {
          event.preventDefault();
          mover(orden.findIndex(item => String(item.id) === event.dataTransfer.getData('application/x-tipo')), i);
        }}>
        <span draggable={!typesBusy} onDragStart={event => event.dataTransfer.setData('application/x-tipo', String(tipo.id))}>
          <GripVertical size={18} />{i + 1}
        </span>
        <strong>{tipo.nombre}</strong>
        <button className="btn-accion" aria-label={'Subir ' + tipo.nombre} disabled={typesBusy || !i} onClick={() => mover(i, i - 1)}><ChevronUp size={18} /></button>
        <button className="btn-accion" aria-label={'Bajar ' + tipo.nombre} disabled={typesBusy || i === orden.length - 1} onClick={() => mover(i, i + 1)}><ChevronDown size={18} /></button>
      </li>)}</ol>
      <footer className="rib-dialog-actions"><button className="rib-outline" disabled={typesBusy} onClick={() => setOrden(null)}>Cancelar</button>
        <button className="rib-primary" disabled={typesBusy} onClick={async () => {
          if (await changeType('PATCH', null, { orden: orden.map(tipo => tipo.id) })) setOrden(null);
        }}>Guardar orden</button></footer>
    </Dialogo>}
    {reasignar && <Dialogo titulo="Cambiar tipo de producto" onClose={() => { if (!busy) setReasignar(null); }}>
      {error && <p className="rib-error" role="alert">{error}</p>}
      <label>{reasignar.nombre} <select value={destino} onChange={event => setDestino(event.target.value)}>
        <option value="">Selecciona el nuevo tipo</option>
        {groups.filter(tipo => tipo.id !== reasignar.id_tipo).map(tipo => <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
      </select></label>
      <footer className="rib-dialog-actions"><button className="rib-outline" disabled={busy} onClick={() => setReasignar(null)}>Cancelar</button>
        <button className="rib-primary" disabled={busy || !destino} onClick={async () => {
          if (await change('PUT', reasignar.id, { id_tipo: Number(destino) })) setReasignar(null);
        }}>Guardar</button></footer>
    </Dialogo>}
    <FormularioTipo error={typesError} busy={typesBusy} mostrarModal={typeOpen} onClose={() => setTypeOpen(false)}
      tipoEditando={editingType}
      onSave={async data => {
        if (await changeType(editingType ? 'PUT' : 'POST', editingType?.id, data)) setTypeOpen(false);
      }} />
  </div>;
}
