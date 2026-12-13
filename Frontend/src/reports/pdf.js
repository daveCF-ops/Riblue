import { createElement } from 'react';
import { pdf } from '@react-pdf/renderer';
import Informe from './Documento.jsx';
import { fechaMexico } from './datos.js';

export async function descargarPDF(datos) {
  const blob = await pdf(createElement(Informe, { datos: { ...datos, generado: fechaMexico(Date.now()) } })).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Riblue-' + datos.titulo.toLowerCase().replaceAll(' ', '-') + '.pdf';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
