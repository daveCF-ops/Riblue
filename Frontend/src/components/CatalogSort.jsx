import { ArrowDownUp, Check, ChevronDown } from 'lucide-react';

export default function CatalogSort({ catalog }) {
  function close(details) {
    details.open = false;
    details.querySelector('summary').focus();
  }

  function select(event, update, value) {
    update(value);
    close(event.currentTarget.closest('details'));
  }

  return <details className="catalog-sort"
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }}
    onKeyDown={event => {
      if (event.key === 'Escape' && event.currentTarget.open) {
        event.preventDefault();
        close(event.currentTarget);
      }
    }}>
    <summary><ArrowDownUp size={16} aria-hidden="true" /> Ordenar <ChevronDown size={14} aria-hidden="true" /></summary>
    <div className="catalog-sort-menu">
      {[{ key: '', label: 'Orden original' }, ...catalog.sortOptions].map(option => (
        <button type="button" key={option.key} aria-pressed={catalog.sortKey === option.key}
          onClick={event => select(event, catalog.setSortKey, option.key)}>
          {option.label}<Check size={15} aria-hidden="true" />
        </button>
      ))}
      <hr />
      {[['asc', 'Ascendente'], ['desc', 'Descendente']].map(([value, label]) => (
        <button type="button" key={value} aria-pressed={catalog.direction === value} disabled={!catalog.sortKey}
          onClick={event => select(event, catalog.setDirection, value)}>
          {label}<Check size={15} aria-hidden="true" />
        </button>
      ))}
    </div>
  </details>;
}
