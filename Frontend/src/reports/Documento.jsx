import { Document, Page, Text, View, Image, StyleSheet } from '@react-pdf/renderer';
import logo from '../assets/logo/logo.jpeg';

const styles = StyleSheet.create({
  page: { padding: 36, paddingTop: 106, paddingBottom: 46, color: '#1e293b', fontSize: 9 },
  header: { position: 'absolute', top: 32, left: 36, right: 36, borderBottom: '1 solid #e2e8f0', paddingBottom: 9 },
  logo: { position: 'absolute', top: 0, left: 0, width: 44, height: 44, objectFit: 'contain' },
  title: { marginLeft: 54, fontSize: 17, fontFamily: 'Helvetica-Bold' },
  metadata: { marginLeft: 54, marginTop: 4 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  columns: { backgroundColor: '#f5f7fa', fontFamily: 'Helvetica-Bold', borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  cell: { flexBasis: 0, flexGrow: 1, padding: 7 },
  intro: { marginBottom: 10, color: '#475569' },
  total: { marginTop: 14, textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  footer: { position: 'absolute', left: 36, right: 36, bottom: 26, textAlign: 'right', color: '#475569' },
});

export default function Informe({ datos }) {
  return <Document title={'Riblue · ' + datos.titulo} author="Riblue">
    <Page size="A4" style={styles.page}>
      <View style={styles.header} fixed>
        <Image src={logo} style={styles.logo} />
        <Text style={styles.title}>{datos.titulo}</Text>
        <Text style={styles.metadata}>Riblue · {new Date().toLocaleString('es-MX')}</Text>
      </View>
      {datos.filtros && <Text style={styles.intro}>{datos.filtros}</Text>}
      {datos.contexto && <Text style={styles.intro}>{datos.contexto}</Text>}
      <View style={[styles.row, styles.columns]} wrap={false}>{datos.campos.map(campo => <Text key={campo} style={styles.cell}>{campo}</Text>)}</View>
      {datos.registros.map((row, i) => <View key={i} style={styles.row} wrap={false}>
        {row.map((valor, j) => <Text key={j} style={styles.cell}>{valor}</Text>)}
      </View>)}
      {!datos.registros.length && <Text style={styles.intro}>Sin registros en el periodo.</Text>}
      <Text style={styles.total}>{datos.registros.length} registros{datos.total != null ? ' · Total ' + datos.total : ''}</Text>
      <Text fixed style={styles.footer} render={({ pageNumber, totalPages }) => 'Página ' + pageNumber + ' de ' + totalPages} />
    </Page>
  </Document>;
}
