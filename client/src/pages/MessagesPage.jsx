import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Send,
  Inbox,
  ExternalLink
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export default function MessagesPage() {
  const { refreshPendingClaims } = useAuth();
  const { showToast } = useToast();

  const [claims, setClaims] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [filterTab, setFilterTab] = useState('all');
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.claims.list();
      const list = data.claims || [];
      setClaims(list);
      setSelectedId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id || null;
      });
      await refreshPendingClaims();
    } catch (err) {
      showToast(err.message || 'Could not load messages.', 'error');
    } finally {
      setLoading(false);
    }
  }, [refreshPendingClaims, showToast]);

  useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  const filteredClaims = claims.filter((c) => {
    if (filterTab === 'incoming') return c.direction === 'incoming';
    if (filterTab === 'outgoing') return c.direction === 'outgoing';
    return true;
  });

  const activeClaim =
    filteredClaims.find((c) => c.id === selectedId) || filteredClaims[0] || null;

  const handleStatusChange = async (claimId, action) => {
    setBusy(true);
    try {
      if (action === 'approve') {
        await api.claims.approve(claimId);
        showToast('Request approved! You can now coordinate a safe handover.', 'success');
      } else {
        await api.claims.reject(claimId);
        showToast('Request declined.', 'info');
      }
      await loadClaims();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeClaim || !replyText.trim()) return;
    setBusy(true);
    try {
      const data = await api.claims.sendMessage(activeClaim.id, replyText.trim());
      setClaims((prev) =>
        prev.map((c) =>
          c.id === activeClaim.id
            ? { ...c, messages: [...c.messages, data.message] }
            : c
        )
      );
      setReplyText('');
    } catch (err) {
      showToast(err.message || 'Could not send message.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.85rem' }}>Messages &amp; Claim Requests</h1>
        <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>
          Review incoming verification claims, approve or decline requests, and coordinate safe public handovers.
        </p>
      </div>

      <div className="privacy-banner" style={{ marginBottom: 20 }}>
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          <strong>Privacy Guard Active:</strong> Phone numbers and email addresses are never exposed. Coordinate meetups at a public campus desk, library reception, or colony security gate.
        </span>
      </div>

      <div style={{ marginBottom: 16 }}>
        <div className="segmented-group" role="tablist">
          {[
            { id: 'all', label: `All (${claims.length})` },
            { id: 'incoming', label: `Incoming (${claims.filter((c) => c.direction === 'incoming').length})` },
            { id: 'outgoing', label: `Sent (${claims.filter((c) => c.direction === 'outgoing').length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`segmented-btn ${filterTab === tab.id ? 'active' : ''}`}
              onClick={() => setFilterTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">
          <p style={{ color: 'var(--text-muted)' }}>Loading conversations...</p>
        </div>
      ) : filteredClaims.length === 0 ? (
        <div className="card empty-state">
          <Inbox size={36} color="#94a3b8" />
          <h2 style={{ fontSize: '1.15rem' }}>No requests in this view</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            When someone claims an item you posted or you respond to a listing, the private thread appears here.
          </p>
          <Link to="/browse" className="btn btn-primary btn-sm">
            Browse Active Listings
          </Link>
        </div>
      ) : (
        <div className="claims-layout">
          {/* Left: Request List */}
          <div className="card" style={{ overflow: 'hidden' }}>
            {filteredClaims.map((claim) => (
              <div
                key={claim.id}
                role="button"
                tabIndex={0}
                className={`claim-list-item ${activeClaim?.id === claim.id ? 'active' : ''}`}
                onClick={() => setSelectedId(claim.id)}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedId(claim.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                    {claim.direction === 'incoming' ? 'Incoming' : 'Outgoing'}
                  </span>
                  <span
                    className={`badge ${
                      claim.status === 'approved'
                        ? 'badge-returned'
                        : claim.status === 'rejected'
                          ? 'badge-lost'
                          : 'badge-pending'
                    }`}
                  >
                    {claim.status}
                  </span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                  {claim.item ? claim.item.name : 'Listing removed'}
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  With {claim.counterpart.displayName} · {claim.counterpart.community}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Active Thread */}
          {activeClaim && (
            <div className="card" style={{ padding: 22 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="badge badge-neutral">
                      {activeClaim.claimType === 'this_is_mine' ? 'Claim: "This is Mine"' : 'Report: "I Found This"'}
                    </span>
                    <span
                      className={`badge ${
                        activeClaim.status === 'approved'
                          ? 'badge-returned'
                          : activeClaim.status === 'rejected'
                            ? 'badge-lost'
                            : 'badge-pending'
                      }`}
                    >
                      Status: {activeClaim.status.toUpperCase()}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.2rem' }}>
                    {activeClaim.item ? activeClaim.item.name : 'Item'}
                  </h2>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
                    Counterpart: <strong>{activeClaim.counterpart.displayName}</strong> ({activeClaim.counterpart.community})
                  </div>
                </div>

                {activeClaim.item && (
                  <Link to={`/items/${activeClaim.item.id}`} className="btn btn-secondary btn-sm">
                    View Listing <ExternalLink size={14} />
                  </Link>
                )}
              </div>

              {/* Poster Approval Controls */}
              {activeClaim.direction === 'incoming' && activeClaim.status === 'pending' && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'var(--warning-bg)',
                    border: '1px solid var(--warning-border)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginBottom: 16
                  }}
                >
                  <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--warning-text)' }}>
                    Verify the description below, then approve or decline this request:
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={busy}
                      onClick={() => handleStatusChange(activeClaim.id, 'approve')}
                    >
                      <CheckCircle2 size={15} /> Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={() => handleStatusChange(activeClaim.id, 'reject')}
                    >
                      <XCircle size={15} /> Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Messages Thread */}
              <div className="thread-messages">
                {activeClaim.messages.map((m) => (
                  <div key={m.id} className={`msg-bubble ${m.isSelf ? 'self' : 'other'}`}>
                    <div style={{ fontSize: '0.72rem', opacity: 0.8, marginBottom: 3, fontWeight: 600 }}>
                      {m.isSelf ? 'You' : m.senderName}
                    </div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              {/* Reply Box */}
              {activeClaim.status === 'rejected' ? (
                <p style={{ margin: '14px 0 0', fontSize: '0.86rem', color: 'var(--lost-text)', fontWeight: 500 }}>
                  This request was declined. Messaging is closed for this thread.
                </p>
              ) : (
                <form
                  onSubmit={handleSendMessage}
                  style={{ display: 'flex', gap: 10, marginTop: 14 }}
                >
                  <input
                    type="text"
                    className="input"
                    placeholder="Write a private message (e.g., meetup desk & time)..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={busy || !replyText.trim()}
                  >
                    <Send size={15} /> Send
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
