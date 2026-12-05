import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import ItemCard from '../components/ItemCard';

export default function ReturnedItemsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await api.items.list({ status: 'returned', sort: 'newest' });
        if (active) setItems(data.items || []);
      } catch (err) {
        if (active) setError(err.message || 'Could not load returned items.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <div
        className="card"
        style={{
          padding: '24px 26px',
          marginBottom: 24,
          background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 100%)',
          borderColor: 'var(--returned-border)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16
        }}
      >
        <div>
          <span className="badge badge-returned" style={{ marginBottom: 8 }}>
            <CheckCircle2 size={13} /> Community Success Stories
          </span>
          <h1 style={{ fontSize: '1.8rem' }}>Successfully Returned Items</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>
            {items.length} item{items.length === 1 ? '' : 's'} verified and safely reunited with their owners.
          </p>
        </div>
        <Link to="/browse" className="btn btn-secondary">
          <Sparkles size={16} /> Browse Active Items
        </Link>
      </div>

      {loading ? (
        <div className="skeleton-grid">
          <div className="skeleton-card" />
          <div className="skeleton-card" />
        </div>
      ) : error ? (
        <div className="card empty-state">
          <p style={{ color: 'var(--lost-text)' }}>{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <p style={{ color: 'var(--text-muted)' }}>No returned items recorded yet.</p>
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
