import { useState } from 'react';

function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

const collator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

export default function useCatalog(records, searchValues, sortOptions) {
  const [query, setQuery] = useState('');
  const [inactive, setInactive] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [direction, setDirection] = useState('asc');
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const activeRecords = [];
  const inactiveRecords = [];
  for (const record of records) {
    const section = Number(record.activo) === 1 ? activeRecords : inactiveRecords;
    section.push(record);
  }
  const matches = record => {
    if (!terms.length) return true;
    const text = normalize(searchValues(record).join(' '));
    return terms.every(term => text.includes(term));
  };

  const sortOption = sortOptions?.find(option => option.key === sortKey);
  function visible(records) {
    const results = records.filter(matches);
    if (!sortOption) return results;
    return results.sort((a, b) => {
      const left = sortOption.value(a);
      const right = sortOption.value(b);
      if (left == null || left === '') return right == null || right === '' ? 0 : 1;
      if (right == null || right === '') return -1;
      const comparison = typeof left === 'number' && typeof right === 'number' ? left - right : collator.compare(left, right);
      return direction === 'asc' ? comparison : -comparison;
    });
  }

  return { query, setQuery, inactive, setInactive, results: visible(inactive ? inactiveRecords : activeRecords),
    archivedResults: visible(inactiveRecords), sortOptions, sortKey, setSortKey, direction, setDirection,
    activeCount: activeRecords.length, inactiveCount: inactiveRecords.length };
}
