import React from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Tag,
  Sparkles,
  ArrowRight,
  Package,
  CheckCircle2
} from 'lucide-react';

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function ItemCard({ item }) {
  const isReturned = item.status === 'returned';

  return (
    <article className="card card-hover item-card">
      <div className="item-card-media">
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} loading="lazy" />
        ) : (
          <div className="item-card-placeholder">
            <Package size={30} color="#6366f1" />
            <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{item.category}</span>
          </div>
        )}

        <div className="item-card-badges">
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <span className={`badge ${item.type === 'lost' ? 'badge-lost' : 'badge-found'}`}>
              {item.type === 'lost' ? 'Lost' : 'Found'}
            </span>
            {isReturned && (
              <span className="badge badge-returned">
                <CheckCircle2 size={12} /> Returned
              </span>
            )}
          </div>

          {!isReturned && item.possibleMatchCount > 0 && (
            <span
              className="badge badge-match"
              title={`${item.possibleMatchCount} possible match(es) detected`}
            >
              <Sparkles size={12} /> Possible Match
            </span>
          )}
        </div>
      </div>

      <div className="item-card-body">
        <h3 className="item-card-title">{item.name}</h3>
        <p className="item-card-desc">{item.description}</p>

        <div className="item-meta-list">
          <div className="item-meta-row">
            <Tag size={14} />
            <span>{item.category}</span>
          </div>
          <div className="item-meta-row">
            <MapPin size={14} />
            <span>{item.location}</span>
          </div>
          <div className="item-meta-row">
            <Calendar size={14} />
            <span>{formatShortDate(item.eventDate)}</span>
          </div>
        </div>

        <Link to={`/items/${item.id}`} className="btn btn-secondary btn-sm" style={{ width: '100%' }}>
          View Details
          <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
}
