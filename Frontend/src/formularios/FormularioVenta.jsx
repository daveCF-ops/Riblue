import { formatMoney } from '../utils/fields.js';
import { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';

function FormularioVenta({ error, busy, onClose, onSave, clientes = [], categorias = [], productos = [], tipos = [] }) {
  const [idCliente, setIdCliente] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo');

  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [productoId, setProductoId] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [precioUnitario, setPrecioUnitario] = useState('');

  const [itemsVenta, setItemsVenta] = useState([]);

  const [referencia] = useState(() => crypto.randomUUID());

  const productosFiltrados = productos.filter(p =>
    (!categoriaFiltro || String(p.id_categoria) === categoriaFiltro) && (!tipoFiltro || String(p.id_tipo) === tipoFiltro));

  const handleSeleccionarProducto = (id) => {
    setProductoId(id);
    const prod = productos.find((p) => String(p.id_producto) === String(id));
    if (prod) {
      setPrecioUnitario(prod.precio);
    } else {
      setPrecioUnitario('');
    }
  };

  const handleAgregarItem = () => {
    if (!productoId || cantidad <= 0 || precioUnitario === '') return;

    const prodInfo = productos.find((p) => String(p.id_producto) === String(productoId));

    const nuevoItem = {
      id_item: Date.now(),
      id_producto: prodInfo.id_producto,
      nombre: prodInfo.nombre,
      categoria: prodInfo.categoria_nombre || 'General',
      tipo: prodInfo.tipo || 'Bebida',
      cantidad: Number(cantidad),
      precio: Number(precioUnitario),
      subtotal: Number(cantidad) * Number(precioUnitario)
    };

    setItemsVenta([...itemsVenta, nuevoItem]);

    setProductoId('');
    setPrecioUnitario('');
    setCantidad(1);
  };

  const handleEliminarItem = (id_item) => {
    setItemsVenta(itemsVenta.filter((item) => item.id_item !== id_item));
  };

  const calcularTotal = () => itemsVenta.reduce((acc, item) => acc + item.subtotal, 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (itemsVenta.length === 0) return;

    const clienteObj = clientes.find((c) => String(c.id_cliente) === String(idCliente));

    onSave({
      referencia,
      id_cliente: idCliente,
      cliente_nombre: clienteObj ? clienteObj.nombre : 'Cliente General',
      metodo_pago: metodoPago,
      items: itemsVenta,
      total: calcularTotal(),
      fecha: new Date().toLocaleString('es-MX')
    });

  };

  return (
    <div className="modal-overlay"> {/* Fondo que cubre la página detrás del modal. */}
      <div className="modal-content modal-venta-content"> {/* Contenedor principal del formulario de venta. */}
        <div className="modal-header">
          <h3>Registrar Nueva Venta</h3>
          <button className="btn-cerrar" onClick={onClose}> {/* Botón para cerrar el formulario. */}
            <X size={20} /> {/* Muestra el icono de cerrar. */}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="venta-form">
          {error && <p className="rib-error" role="alert">{error}</p>} {/* Formulario que ejecuta handleSubmit al enviarse. */}
          {/* Cliente y Método de Pago homologados */}
          <div className="form-row"> {/* Organiza los campos en una misma fila. */}
            <div className="form-group">
              <label>Cliente *</label>
              <select value={idCliente} onChange={(e) => setIdCliente(e.target.value)}>
                <option value="">Sin cliente</option>
                {clientes.map((cli) => (
                  <option key={cli.id_cliente} value={cli.id_cliente}> {/* Crea una opción por cada cliente. */}
                    {[cli.nombre, cli.apellido].filter(Boolean).join(' ')}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Método de Pago *</label>
              <select value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}> {/* Permite seleccionar y guardar el método de pago. */}
                <option value="Efectivo">Efectivo</option>
                <option value="Tarjeta">Tarjeta</option>
                <option value="Transferencia">Transferencia</option>
              </select>
            </div>
          </div>

          <hr className="divider" /> {/* Línea divisoria entre las secciones. */}

          {/* Buscador de Productos reorganizado */}
          <div className="agregar-producto-box">
            <h4>Buscador de Productos</h4>
            <label className="form-group">Tipo de producto
              <select value={tipoFiltro} onChange={event => {
                setTipoFiltro(event.target.value);
                handleSeleccionarProducto('');
              }}>
                <option value="">Todos</option>
                {tipos.map(tipo =>
                  <option key={tipo.id} value={tipo.id}>{tipo.nombre}</option>)}
              </select>
            </label>
            
            <div className="form-row-items-v2"> {/* Contenedor de los selectores de categoría y producto. */}
              <select
                value={categoriaFiltro}
                onChange={(e) => {
                  setCategoriaFiltro(e.target.value);
                  setProductoId('');
                  setPrecioUnitario('');
                }}
              >
                <option value="">Todas las categorías</option>
                {categorias.map((cat) => (
                  <option key={cat.id_categoria} value={cat.id_categoria}> {/* Crea una opción por cada categoría. */}
                    {cat.nombre}
                  </option>
                ))}
              </select>

              <select
                value={productoId}
                onChange={(e) => handleSeleccionarProducto(e.target.value)}
              >
                <option value="">Seleccionar producto...</option>
                {productosFiltrados.map((prod) => (
                  <option key={prod.id_producto} value={prod.id_producto}> {/* Crea una opción por cada producto. */}
                    {prod.nombre} ({prod.tipo})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-row-items-v2" style={{ marginTop: '10px' }}> {/* Contenedor de los campos de cantidad y precio. */}
              <input
                type="number"
                min="1"
                placeholder="Cantidad"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />

              <input
                type="text"
                placeholder="Precio ($)"
                value={precioUnitario === "" ? "" : formatMoney(precioUnitario)}
                readOnly
              />
            </div>

            {/* Contenedor del botón verde centrado */}
            <div className="btn-agregar-wrapper">
              <button type="button" className="btn-agregar-item" onClick={handleAgregarItem}> {/* Ejecuta la función para agregar el producto. */}
                <Plus size={16} /> Agregar al ticket
              </button>
            </div>
          </div>

          {/* Tabla de Productos Agregados */}
          <div className="items-tabla-wrapper">
            <table className="tabla-items"> {/* Tabla donde se muestran los productos de la venta. */}
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Tipo</th>
                  <th>Cant.</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {itemsVenta.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="sin-items"> {/* Ocupa las seis columnas de la tabla. */}
                      No has añadido productos a esta venta.
                    </td>
                  </tr>
                ) : (
                  itemsVenta.map((item) => (
                    <tr key={item.id_item}> {/* Crea una fila identificada por el ID del producto en la venta. */}
                      <td>{item.nombre}</td> {/* Muestra el nombre del producto. */}
                      <td>{item.categoria}</td> {/* Muestra la categoría. */}
                      <td>{item.tipo}</td> {/* Muestra el tipo de producto. */}
                      <td>{item.cantidad}</td> {/* Muestra la cantidad. */}
                      <td>{formatMoney(item.subtotal)}</td> {/* Muestra el subtotal con dos decimales. */}
                      <td>
                        <button
                          type="button"
                          className="btn-accion btn-eliminar"
                          onClick={() => handleEliminarItem(item.id_item)}
                        >
                          <Trash2 size={14} /> {/* Muestra el icono de eliminar. */}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="venta-summary"> {/* Contenedor que muestra el total de la venta. */}
            <span className="total-label">Total a Pagar:</span>
            <span className="total-monto">{formatMoney(calcularTotal())}</span> {/* Muestra el total con dos decimales. */}
          </div>

          <div className="modal-footer"> {/* Contenedor de los botones finales. */}
            <button type="button" className="btn-cancelar" onClick={onClose}> {/* Cierra el formulario sin registrar la venta. */}
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-guardar"
              disabled={busy || itemsVenta.length === 0}
            >
              Registrar Venta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default FormularioVenta;
