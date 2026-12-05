import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Trash2,
  ArrowRight,
  MessageSquare,
  PlusCircle,
  MapPin,
  Calendar
} from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../components/Toast';
import { formatShortDate } from '../components/ItemCard';

export default function MyListingsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadMine = async () => {
    setLoading(true);
    try {
      const data = await api.items.mine();
      setItems(data.items || []);
    } catch (err) {
      showToast(err.message || 'Could not load your listings.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMine();
  }, []);

  const handleMarkReturned = async (id) => {
    if (!window.confirm('Mark this item as returned? It will move to the Returned Items gallery.')) {
      return;
    }
    setBusyId(id);
    try {
      await api.items.markReturned(id);
      showToast('Marked as returned!', 'success');
      await loadMine();
    } catch (err) {
      showToast(err.message || 'Could not update item.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this listing permanently?')) return;
    setBusyId(id);
    try {
      await api.items.remove(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      showToast('Listing removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete item.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: '1.85rem' }}>My Listings</h1>
          <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>
            Manage your reported lost &amp; found items and mark them returned once reunited.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/report-lost" className="btn btn-primary btn-sm">
            <PlusCircle size={15} /> Report Lost
          </Link>
          <Link to="/report-found" className="btn btn-teal btn-sm">
            <PlusCircle size={15} /> Report Found
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">
          <p style={{ color: 'var(--text-muted)' }}>Loading your listings...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <h2 style={{ fontSize: '1.15rem' }}>You haven&apos;t posted any items yet</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Report a lost or found item to track matches and incoming claim requests here.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
            <Link to="/report-lost" className="btn btn-primary btn-sm">Report Lost Item</Link>
            <Link to="/report-found" className="btn btn-teal btn-sm">Report Found Item</Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {items.map((item) => {
            const isReturned = item.status === 'returned';
            return (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flex: 1, minWidth: 250 }}>
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover', border: '1px solid var(--border)' }}
                    />
                  )}
                  <div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 6 }}>
                      <span className={`badge ${item.type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
                        {item.type === 'lost' ? 'Lost' : 'Found'}
                      </span>
                      {isReturned && (
                        <span className="badge badge-returned">
                          <CheckCircle2 size={12} /> Returned
                        </span>
                      )}
                      {item.pendingClaimsCount > 0 && (
                        <span className="badge badge-pending">
                          <MessageSquare size={12} /> {item.pendingClaimsCount} Pending Request{item.pendingClaimsCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <h2 style={{ fontSize: '1.1rem', marginBottom: 4 }}>{item.name}</h2>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      <span>{item.category}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={13} /> {item.location}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Calendar size={13} /> {formatShortDate(item.eventDate)}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {!isReturned && (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={busyId === item.id}
                      onClick={() => handleMarkReturned(item.id)}
                    >
                      <CheckCircle2 size={15} />
                      Mark as Returned
                    </button>
                  )}
                  <Link to={`/items/${item.id}`} className="btn btn-secondary btn-sm">
                    View Details
                    <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
