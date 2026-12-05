import React, { useState } from 'react';
import { ShieldCheck, X, Send } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from './Toast';

export default function ClaimModal({ item, onClose, onSubmitted }) {
  const { showToast } = useToast();
  const isFoundListing = item.type === 'found';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (message.trim().length < 8) {
      setError('Please write at least 8 characters describing how you can verify this item.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const data = await api.claims.create({
        itemId: item.id,
        message: message.trim()
      });
      showToast('Private verification request sent!', 'success');
      onSubmitted(data.claim);
    } catch (err) {
      setError(err.message || 'Could not send request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="claim-modal-title">
      <div className="modal-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 id="claim-modal-title" style={{ fontSize: '1.25rem' }}>
            {isFoundListing ? 'Claim This Found Item' : 'Report That You Found This'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: 4
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div className="privacy-banner" style={{ marginBottom: 16 }}>
          <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Your email and phone number stay completely private. Only your name, community, and this verification message are shared with the poster.
          </span>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="field-label" htmlFor="claim-message">
              {isFoundListing
                ? 'Describe a unique detail to prove ownership'
                : 'Share where it can be collected or an identifying detail'}
            </label>
            <textarea
              id="claim-message"
              rows={4}
              className={`textarea ${error ? 'input-error' : ''}`}
              placeholder={
                isFoundListing
                  ? 'e.g., It has a small scratch on the cap and a mountain sticker near the bottom...'
                  : 'e.g., I found this near the library front desk and left it with campus security...'
              }
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (error) setError('');
              }}
            />
            {error && <span className="error-text">{error}</span>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={15} />
              {submitting ? 'Sending...' : 'Send Private Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
