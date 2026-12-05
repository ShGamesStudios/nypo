import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, MapPin, Calendar } from 'lucide-react';
import { formatShortDate } from './ItemCard';

export default function SmartMatchesPanel({ matches, itemType }) {
  if (!matches || matches.length === 0) return null;

  return (
    <section
      className="card"
      style={{
        marginTop: 28,
        padding: 22,
        borderColor: 'var(--match-border)',
        background: 'linear-gradient(180deg, #faf8ff 0%, #ffffff 100%)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: 'var(--match-bg)',
              color: 'var(--match-text)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Sparkles size={18} />
          </span>
          <div>
            <h2 style={{ fontSize: '1.15rem' }}>
              Possible {itemType === 'lost' ? 'Found' : 'Lost'} Matches ({matches.length})
            </h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Suggested automatically based on name, category, location, date, and keywords. Please verify before claiming.
            </p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
        {matches.map(({ item, score, confidence, reasons }) => (
          <div
            key={item.id}
            className="card"
            style={{
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 240, flex: 1 }}>
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)' }}
                />
              )}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`badge ${item.type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
                    {item.type === 'lost' ? 'Lost' : 'Found'}
                  </span>
                  <span className="badge badge-match">
                    {confidence} Match · {score}%
                  </span>
                  <strong style={{ fontSize: '0.98rem' }}>{item.name}</strong>
                </div>

                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={13} /> {item.location}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={13} /> {formatShortDate(item.eventDate)}
                  </span>
                </div>

                {reasons?.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {reasons.map((r) => (
                      <span key={r} className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>
                        {r}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Link to={`/items/${item.id}`} className="btn btn-primary btn-sm">
              Compare &amp; Verify
              <ArrowRight size={14} />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
