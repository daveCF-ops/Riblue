import { Search } from 'lucide-react';
import CatalogSort from './CatalogSort.jsx';
import './CatalogFilters.css';

export default function CatalogFilters({ catalog, placeholder, children }) {
  return <div className="catalog-filters" role="search" aria-label={placeholder}>
    <label className="catalog-search">
      <Search size={17} aria-hidden="true" />
      <input type="search" aria-label={placeholder} placeholder={placeholder}
        value={catalog.query} onChange={event => catalog.setQuery(event.target.value)} />
    </label>
    {children}
    {catalog.sortOptions?.length > 0 && <CatalogSort catalog={catalog} />}
  </div>;
}
