import { useEffect, useRef } from 'react';
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

function sumar(lista, key, value) {
  const grupos = new Map();
  for (const row of lista) {
    const nombre = key(row) || 'Sin categoría';
    grupos.set(nombre, (grupos.get(nombre) ?? 0) + Number(value(row)));
  }
  return [...grupos];
}

export default function Grafica({ datos, tipo }) {
  const canvas = useRef(null);
  const ventas = datos.ventas?.filter(row => row.activo && row.estado !== 'Cancelada') ?? [];
  const partidas = ventas.flatMap(row => row.items);
  const titulo = {
    periodo: 'Ventas por mes', productos: 'Productos más vendidos (unidades)',
    categorias: 'Ventas por categoría (MXN)', pedidos: 'Pedidos por estado',
  }[tipo];
  const moneda = value => Math.round(value * 100);
  const grupos = {
    periodo: () => sumar(ventas, row => row.fecha?.slice(0, 7), row => moneda(row.total))
      .sort(([a],[b]) => a.localeCompare(b)).map(([key,value]) => [key,value/100]),
    productos: () => sumar(partidas, row => row.nombre, row => row.cantidad).sort((a,b) => b[1]-a[1]).slice(0,10),
    categorias: () => sumar(partidas, row => row.categoria, row => moneda(row.subtotal)).map(([key,value]) => [key,value/100]),
    pedidos: () => sumar(datos.pedidos?.filter(row => row.activo) ?? [], row => row.estado, () => 1),
  }[tipo]();
  useEffect(() => {
    if (!canvas.current || !grupos.length) return;
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: { labels: grupos.map(([label]) => label), datasets: [{ label: titulo, data: grupos.map(([, value]) => value), backgroundColor: '#2563eb' }] },
      options: { animation: false, scales: { y: { beginAtZero: true } } },
    });
    return () => chart.destroy();
  }, [grupos, titulo]);
  return grupos.length ? <canvas ref={canvas} role="img" aria-label={titulo} /> : <p>No hay datos para la gráfica.</p>;
}
