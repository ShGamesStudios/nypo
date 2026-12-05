import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { CATEGORIES, api } from '../api/client';
import ItemCard from '../components/ItemCard';

export default function BrowsePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await api.items.list({
          status: 'active',
          type: typeFilter,
          category: categoryFilter,
          q: debouncedSearch,
          sort: sortBy
        });
        if (active) setItems(data.items || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load listings.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [typeFilter, categoryFilter, debouncedSearch, sortBy]);

  const resetFilters = () => {
    setTypeFilter('all');
    setCategoryFilter('all');
    setSortBy('newest');
    setSearchInput('');
    setDebouncedSearch('');
  };

  const hasActiveFilters =
    typeFilter !== 'all' || categoryFilter !== 'all' || debouncedSearch !== '' || sortBy !== 'newest';

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: '1.85rem' }}>Browse Active Listings</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>
            Search across lost &amp; found items. Listings with a <strong>Possible Match</strong> badge have likely counterparts.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/report-lost" className="btn btn-primary btn-sm">Report Lost</Link>
          <Link to="/report-found" className="btn btn-teal btn-sm">Report Found</Link>
        </div>
      </div>

      <div className="card filters-bar">
        <div className="filters-row">
          <div className="search-input-wrap">
            <Search size={17} className="search-input-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="Search by item name, category, location, or description..."
              aria-label="Search listings"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="segmented-group" role="group" aria-label="Filter by status">
            {[
              { value: 'all', label: 'All' },
              { value: 'lost', label: 'Lost' },
              { value: 'found', label: 'Found' }
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`segmented-btn ${typeFilter === opt.value ? 'active' : ''}`}
                onClick={() => setTypeFilter(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filters-row" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              <SlidersHorizontal size={15} /> Category:
            </span>
            <select
              className="select"
              style={{ width: 'auto', minWidth: 190, padding: '7px 12px', fontSize: '0.86rem' }}
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto', minWidth: 160, padding: '7px 12px', fontSize: '0.86rem' }}
              aria-label="Sort listings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Sort: Newest First</option>
              <option value="eventDate">Sort: Event Date</option>
              <option value="oldest">Sort: Oldest First</option>
            </select>

            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                <RotateCcw size={14} /> Reset
              </button>
            )}
          </div>

          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            {loading ? 'Searching...' : `${items.length} active item${items.length === 1 ? '' : 's'}`}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="skeleton-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : error ? (
        <div className="card empty-state">
          <p style={{ color: 'var(--lost-text)', fontWeight: 600 }}>{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <h2 style={{ fontSize: '1.15rem' }}>No matching active items found</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Try adjusting your search keywords, category, or Lost/Found filter.
          </p>
          {hasActiveFilters && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="items-grid">
          {items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
