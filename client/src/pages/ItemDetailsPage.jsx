import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Tag,
  UserCheck,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  MessageSquare,
  Package,
  Sparkles,
  HandHeart
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { formatShortDate } from '../components/ItemCard';
import SmartMatchesPanel from '../components/SmartMatchesPanel';
import ClaimModal from '../components/ClaimModal';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, refreshPendingClaims } = useAuth();
  const { showToast } = useToast();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [existingClaim, setExistingClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadItem = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.items.get(id);
      setItem(data.item);
      setMatches(data.possibleMatches || []);
      setExistingClaim(data.userExistingClaim || null);
    } catch (err) {
      setError(err.message || 'Listing not found.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItem();
  }, [loadItem]);

  const handleMarkReturned = async () => {
    if (!window.confirm('Mark this item as returned? It will be moved out of active listings into Returned Items.')) {
      return;
    }
    setActionBusy(true);
    try {
      const data = await api.items.markReturned(item.id);
      setItem(data.item);
      setMatches([]);
      showToast('Item marked as returned! Statistics updated.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not update listing.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this listing permanently? This cannot be undone.')) {
      return;
    }
    setActionBusy(true);
    try {
      await api.items.remove(item.id);
      showToast('Listing deleted.', 'info');
      navigate('/my-listings');
    } catch (err) {
      showToast(err.message || 'Could not delete listing.', 'error');
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="card empty-state">
        <p style={{ color: 'var(--text-muted)' }}>Loading item details...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="card empty-state">
        <h2>Listing Unavailable</h2>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>{error}</p>
        <Link to="/browse" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to Browse
        </Link>
      </div>
    );
  }

  const isReturned = item.status === 'returned';
  const isFoundListing = item.type === 'found';

  return (
    <div>
      <div style={{ marginBottom: 18 }}>
        <Link to="/browse" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to Listings
        </Link>
      </div>

      <div className="details-grid">
        {/* Left: Photo */}
        <div className="details-media">
          {item.imageUrl ? (
            <img src={item.imageUrl} alt={item.name} />
          ) : (
            <div className="item-card-placeholder" style={{ minHeight: 320, width: '100%' }}>
              <Package size={48} color="#6366f1" />
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.category}</span>
              <span style={{ fontSize: '0.82rem' }}>No photograph provided</span>
            </div>
          )}
        </div>

        {/* Right: Metadata & Safe Actions */}
        <div className="card" style={{ padding: 26 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            <span className={`badge ${isFoundListing ? 'badge-found' : 'badge-lost'}`}>
              {isFoundListing ? 'Found Item' : 'Lost Item'}
            </span>
            {isReturned && (
              <span className="badge badge-returned">
                <CheckCircle2 size={13} /> Returned
              </span>
            )}
            {!isReturned && matches.length > 0 && (
              <span className="badge badge-match">
                <Sparkles size={13} /> {matches.length} Possible Match{matches.length > 1 ? 'es' : ''}
              </span>
            )}
          </div>

          <h1 style={{ fontSize: '1.75rem', marginBottom: 12 }}>{item.name}</h1>

          <p style={{ color: 'var(--text-secondary)', margin: '0 0 20px', fontSize: '0.98rem' }}>
            {item.description}
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr',
              gap: 10,
              padding: 16,
              background: 'var(--bg)',
              borderRadius: 12,
              border: '1px solid var(--border)',
              marginBottom: 20
            }}
          >
            <div className="item-meta-row" style={{ color: 'var(--text)' }}>
              <Tag size={16} color="#4F46E5" />
              <span><strong>Category:</strong> {item.category}</span>
            </div>
            <div className="item-meta-row" style={{ color: 'var(--text)' }}>
              <MapPin size={16} color="#4F46E5" />
              <span><strong>Location:</strong> {item.location}</span>
            </div>
            <div className="item-meta-row" style={{ color: 'var(--text)' }}>
              <Calendar size={16} color="#4F46E5" />
              <span>
                <strong>Date {isFoundListing ? 'Found' : 'Lost'}:</strong> {formatShortDate(item.eventDate)}
              </span>
            </div>
            <div className="item-meta-row" style={{ color: 'var(--text)' }}>
              <UserCheck size={16} color="#0D9488" />
              <span>
                <strong>Posted by:</strong> {item.ownerDisplayName} · {item.ownerCommunity}
              </span>
            </div>
          </div>

          <div className="privacy-banner" style={{ marginBottom: 20 }}>
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Privacy protected: phone numbers and email addresses are never shown publicly. Connect safely via verified in-app requests.
            </span>
          </div>

          {/* Actions based on ownership & status */}
          {isReturned ? (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 12,
                background: 'var(--returned-bg)',
                border: '1px solid var(--returned-border)',
                color: 'var(--returned-text)',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <CheckCircle2 size={18} />
              This item has been marked as successfully returned!
            </div>
          ) : item.isOwner ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-success"
                disabled={actionBusy}
                onClick={handleMarkReturned}
              >
                <CheckCircle2 size={17} />
                Mark as Returned
              </button>
              <Link to="/messages" className="btn btn-secondary">
                <MessageSquare size={16} />
                View Incoming Requests
              </Link>
              <button
                type="button"
                className="btn btn-danger"
                disabled={actionBusy}
                onClick={handleDelete}
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          ) : !user ? (
            <Link
              to={`/auth?redirect=${encodeURIComponent(`/items/${item.id}`)}`}
              className={`btn btn-lg ${isFoundListing ? 'btn-primary' : 'btn-teal'}`}
              style={{ width: '100%' }}
            >
              <HandHeart size={18} />
              {isFoundListing ? 'Sign In to Claim ("This is Mine")' : 'Sign In to Respond ("I Found This")'}
            </Link>
          ) : existingClaim ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'var(--primary-soft)',
                  color: 'var(--primary)',
                  fontSize: '0.88rem',
                  fontWeight: 600
                }}
              >
                Request Status: {existingClaim.status.toUpperCase()}
              </div>
              <Link to="/messages" className="btn btn-primary">
                <MessageSquare size={16} />
                Open Conversation in Messages
              </Link>
            </div>
          ) : (
            <button
              type="button"
              className={`btn btn-lg ${isFoundListing ? 'btn-primary' : 'btn-teal'}`}
              style={{ width: '100%' }}
              onClick={() => setShowClaimModal(true)}
            >
              <HandHeart size={18} />
              {isFoundListing ? 'This is Mine' : 'I Found This'}
            </button>
          )}
        </div>
      </div>

      {/* Smart Matching Panel */}
      {!isReturned && <SmartMatchesPanel matches={matches} itemType={item.type} />}

      {showClaimModal && (
        <ClaimModal
          item={item}
          onClose={() => setShowClaimModal(false)}
          onSubmitted={(claim) => {
            setExistingClaim(claim);
            setShowClaimModal(false);
            refreshPendingClaims();
          }}
        />
      )}
    </div>
  );
}
