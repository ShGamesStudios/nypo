import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  PackageSearch,
  HandHeart
} from 'lucide-react';
import { api } from '../api/client';
import ItemCard from '../components/ItemCard';

export default function HomePage() {
  const [stats, setStats] = useState({
    totalLost: 0,
    totalFound: 0,
    totalReturned: 0
  });
  const [recentItems, setRecentItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [statsData, itemsData] = await Promise.all([
          api.items.stats(),
          api.items.list({ status: 'active', sort: 'newest', limit: 6 })
        ]);
        if (!active) return;
        setStats(statsData);
        setRecentItems(itemsData.items || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load recent items.');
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
      {/* Hero Section */}
      <section className="hero-box">
        <div className="hero-grid">
          <div>
            <div className="hero-kicker">
              <Sparkles size={14} />
              FINDIT · Smart Campus &amp; Colony Lost &amp; Found
            </div>
            <h1 className="hero-title">Lost Something? Let&apos;s Find It.</h1>
            <p className="hero-desc">
              A trusted Lost &amp; Found hub for schools, colleges, and residential colonies. Report misplaced belongings, log found items, get smart match suggestions, and reconnect safely without sharing personal phone numbers or emails.
            </p>
            <div className="hero-ctas">
              <Link to="/report-lost" className="btn btn-primary btn-lg">
                <AlertCircle size={19} />
                Report Lost Item
              </Link>
              <Link to="/report-found" className="btn btn-teal btn-lg">
                <HandHeart size={19} />
                Report Found Item
              </Link>
              <Link to="/browse" className="btn btn-secondary btn-lg">
                <Search size={18} />
                Browse Listings
              </Link>
            </div>
          </div>

          <div
            className="card"
            style={{
              padding: 22,
              background: 'linear-gradient(155deg, #eef2ff 0%, #f0fdfa 100%)',
              borderColor: 'var(--border)'
            }}
          >
            <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 14, color: 'var(--text)' }}>
              How FINDIT Reconnects Belongings Safely
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="stat-icon" style={{ width: 36, height: 36, background: '#fff', color: 'var(--primary)', borderRadius: 10 }}>
                  <Sparkles size={18} />
                </span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Smart Automatic Matching</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Matches &ldquo;Blue Water Bottle&rdquo; with &ldquo;Blue Bottle&rdquo; by name, category, location, and date.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="stat-icon" style={{ width: 36, height: 36, background: '#fff', color: 'var(--teal)', borderRadius: 10 }}>
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Zero Public Contact Info</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Private claim verification &amp; in-app messaging keep your email and phone hidden.
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <span className="stat-icon" style={{ width: 36, height: 36, background: '#fff', color: '#047857', borderRadius: 10 }}>
                  <CheckCircle2 size={18} />
                </span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Verified Return Tracking</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Owners mark items returned with one click, updating community stats instantly.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Statistics */}
      <section className="stats-grid" aria-label="Platform statistics">
        <div className="card stat-card">
          <div>
            <div className="stat-value">{stats.totalLost}</div>
            <div className="stat-label">Total Lost Items Reported</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--lost-bg)', color: 'var(--lost-text)' }}>
            <PackageSearch size={22} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-value">{stats.totalFound}</div>
            <div className="stat-label">Total Found Items Logged</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--found-bg)', color: 'var(--found-text)' }}>
            <HandHeart size={22} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-value">{stats.totalReturned}</div>
            <div className="stat-label">Successfully Returned Items</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--returned-bg)', color: 'var(--returned-text)' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <div className="section-header">
        <div>
          <h2 className="section-title">Recently Reported Items</h2>
          <p className="section-subtitle">
            Active lost &amp; found posts from across your school, college, or colony.
          </p>
        </div>
        <Link to="/browse" className="btn btn-secondary btn-sm">
          View All Listings
          <ArrowRight size={15} />
        </Link>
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
      ) : recentItems.length === 0 ? (
        <div className="card empty-state">
          <p style={{ color: 'var(--text-secondary)' }}>No active listings yet. Be the first to post!</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/report-lost" className="btn btn-primary btn-sm">Report Lost Item</Link>
            <Link to="/report-found" className="btn btn-teal btn-sm">Report Found Item</Link>
          </div>
        </div>
      ) : (
        <div className="items-grid">
          {recentItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
