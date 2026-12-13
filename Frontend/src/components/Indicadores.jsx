export function Folio({ id }) {
  return <>#{String(id).padStart(3, '0')}</>;
}

export function Estado({ valor }) {
  const color = ['Activo', 'Entregada', 'Entregado', 'Recibido', 'Disponible'].includes(valor) ? 'green'
    : ['Cancelada', 'Cancelado', 'Sin stock', 'Agotado', 'Inactivo'].includes(valor) ? 'red'
    : ['Pendiente', 'Agendado', 'En tránsito'].includes(valor) ? 'amber' : valor === 'Registrada' ? 'blue' : valor === 'Stock bajo' ? 'orange' : 'neutral';
  return <span className={'rib-state ' + color}>{valor}</span>;
}
