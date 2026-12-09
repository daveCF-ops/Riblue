import { Archive, List } from 'lucide-react';
import './CatalogFilters.css';

export default function CatalogSections({ catalog }) {
  return <div className="catalog-sections" role="group" aria-label="Apartados del catálogo">
    <button type="button" aria-pressed={!catalog.inactive} onClick={() => catalog.setInactive(false)}>
      <List size={16} aria-hidden="true" /> Activos <span>{catalog.activeCount}</span>
    </button>
    <button type="button" aria-pressed={catalog.inactive} onClick={() => catalog.setInactive(true)}>
      <Archive size={16} aria-hidden="true" /> Dados de baja <span>{catalog.inactiveCount}</span>
    </button>
  </div>;
}
