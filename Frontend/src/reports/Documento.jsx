import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer';
import logo from '../assets/logo/logo.jpeg';
import { fechaMexico } from './datos.js';

const styles = StyleSheet.create({
  page: { paddingHorizontal: 36, paddingTop: 112, paddingBottom: 46, color: '#171733', fontSize: 9 },
  header: { position: 'absolute', top: 28, left: 36, right: 36, borderBottom: '1 solid #ddd5c8', paddingBottom: 9 },
  logo: { position: 'absolute', left: 0, width: 44, height: 44, objectFit: 'contain' },
  title: { marginLeft: 54, fontSize: 17, fontFamily: 'Helvetica-Bold' },
  metadata: { marginLeft: 54, marginTop: 4 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#ddd5c8' },
  columns: { position: 'absolute', top: 85, left: 36, right: 36, backgroundColor: '#eee8dd', fontFamily: 'Helvetica-Bold' },
  cell: { flexBasis: 0, flexGrow: 1, padding: 6 },
  numero: { textAlign: 'right' },
  intro: { marginBottom: 10, color: '#555976', lineHeight: 1.4 },
  metrics: { marginBottom: 10, padding: 8, backgroundColor: '#f4efe7' },
  metric: { marginBottom: 3 },
  total: { marginTop: 12, textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  figure: { marginTop: 14, alignItems: 'center' },
  figureTitle: { fontFamily: 'Helvetica-Bold', marginBottom: 5 },
  footer: { position: 'absolute', left: 36, right: 36, bottom: 26, textAlign: 'right', color: '#555976' },
});

export default function Informe({ datos }) {
  const fecha = fechaMexico(Date.now());
  return <Document title={'Riblue · ' + datos.titulo} author="Riblue">
    <Page size="A4" style={styles.page}>
      <View style={styles.header} fixed>
        <Image src={logo} style={styles.logo} />
        <Text style={styles.title}>{datos.titulo}</Text>
        <Text style={styles.metadata}>Riblue · {fecha}</Text>
      </View>
      {datos.incluirTabla !== false && <View style={[styles.row,styles.columns]} fixed>
        {datos.campos.map((campo,i) => <Text key={campo} style={datos.alineados[i] ? [styles.cell,styles.numero] : styles.cell}>{campo}</Text>)}
      </View>}
      {datos.filtros && <Text style={styles.intro}>{datos.filtros}</Text>}
      {datos.contexto && <Text style={styles.intro}>{datos.contexto}</Text>}
      {datos.indicadores?.length > 0 && <View style={styles.metrics} wrap={false}>
        {datos.indicadores.map(([titulo,valor]) => <Text key={titulo} style={styles.metric}>{titulo} · {valor}</Text>)}
      </View>}
      {datos.incluirTabla !== false && datos.registros.map((row,i) => <View key={i} style={styles.row} wrap={false}>
        {row.map((valor,j) => <Text key={j} style={datos.alineados[j] ? [styles.cell,styles.numero] : styles.cell}>{valor}</Text>)}
      </View>)}
      {!datos.registros.length && <Text style={styles.intro}>Sin registros para estos filtros.</Text>}
      <Text style={styles.total}>{datos.registros.length} registros{datos.total ? ' · ' + datos.total : ''}</Text>
      {datos.graficas?.map(({ titulo,imagen,proporcion }) => {
        const ancho = Math.min(470,198 * proporcion);
        return <View key={titulo} style={styles.figure} wrap={false}>
          <Text style={styles.figureTitle}>{titulo}</Text>
          <Image src={imagen} style={{ width: ancho, height: ancho / proporcion, objectFit: 'contain' }} />
        </View>;
      })}
      <Text fixed style={styles.footer} render={({ pageNumber, totalPages }) => 'Página ' + pageNumber + ' de ' + totalPages} />
    </Page>
  </Document>;
}
