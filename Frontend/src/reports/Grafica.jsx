import { useEffect, useRef } from 'react';
import { Chart, ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, LinearScale, LineController, LineElement, PointElement, Tooltip } from 'chart.js';
import { formatMoney } from '../utils/fields.js';

Chart.register(ArcElement, BarController, BarElement, CategoryScale, DoughnutController, Filler, LinearScale, LineController, LineElement, PointElement, Tooltip);
const paleta = ['#343452','#b19b78','#647c69','#956c68','#777b91','#c4b29a'];

const entero = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 }).format;
const decimal = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 }).format;

export default function Grafica({ serie }) {
  const canvas = useRef(null);
  const { datos, clase, titulo, dinero, decimales } = serie;
  const doughnut = clase === 'doughnut';
  const horizontal = clase === 'horizontal';
  const formato = dinero ? formatMoney : decimales ? decimal : entero;
  const tieneDatos = datos.length > 0 && (!doughnut || datos.some(([,valor]) => valor > 0));
  useEffect(() => {
    if (!canvas.current || !tieneDatos) return;
    const valueAxis = horizontal ? 'x' : 'y';
    const chart = new Chart(canvas.current, {
      type: horizontal ? 'bar' : clase,
      data: { labels: datos.map(([label]) => label), datasets: [{
        data: datos.map(([,value]) => value), borderColor: paleta[0],
        backgroundColor: doughnut ? paleta : clase === 'line' ? '#34345220' : paleta[0],
        fill: clase === 'line', tension: 0.25, borderRadius: clase === 'bar' || horizontal ? 5 : 0,
        borderWidth: doughnut ? 0 : 2, maxBarThickness: 30, barPercentage: 0.68, categoryPercentage: 0.72,
      }] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: false, indexAxis: horizontal ? 'y' : 'x',
        ...(doughnut ? { cutout: '72%' } : {
          scales: {
            [valueAxis]: { beginAtZero: true, ticks: { precision: dinero || decimales ? undefined : 0, callback: n => formato(Number(n)) } },
            [horizontal ? 'y' : 'x']: { grid: { display: false }, ticks: { autoSkip: !horizontal, maxRotation: 0,
              callback(value) {
                const label = this.getLabelForValue(value);
                return horizontal && label.length > 23 ? label.slice(0,22) + '…' : label;
              },
            } },
          },
        }),
        plugins: { legend: { display: false }, tooltip: { callbacks: {
          label: info => formato(doughnut ? info.parsed : info.parsed[valueAxis]),
        } } },
      },
    });
    return () => chart.destroy();
  }, [datos, clase, dinero, decimales, doughnut, horizontal, tieneDatos, formato]);

  return <article className="rib-card report-chart">
    <h3>{titulo}</h3>
    {tieneDatos ? <>
      <div className="report-canvas">
        <canvas ref={canvas} role="img" aria-label={titulo} data-report-chart={titulo} />
        {doughnut && <b className="report-center">{formato(datos.reduce((n,[,valor]) => n + valor,0))}</b>}
      </div>
      {doughnut && <div className="report-legend">{datos.map(([label,valor],i) => <div key={label}>
        <span><i style={{ background: paleta[i % paleta.length] }} />{label}</span><b>{formato(valor)}</b>
      </div>)}</div>}
      {horizontal && <div className="report-legend">{datos.map(([label,valor]) => <div key={label}><span>{label}</span><b>{formato(valor)}</b></div>)}</div>}
      {serie.nota && <p>{serie.nota}</p>}
    </> : <p className="report-empty">No hay datos para estos filtros.</p>}
  </article>;
}
