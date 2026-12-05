import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Lock
} from 'lucide-react';
import { CATEGORIES, api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

export default function ItemForm({ type }) {
  const isLost = type === 'lost';
  const { user } = useAuth();
  const { showToast } = useToast();
  const today = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    name: '',
    category: '',
    location: '',
    eventDate: today,
    description: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Please enter the item name (at least 2 characters).';
    }
    if (!form.category) {
      next.category = 'Please choose a category.';
    }
    if (!form.location.trim() || form.location.trim().length < 2) {
      next.location = `Please enter where the item was ${isLost ? 'lost' : 'found'}.`;
    }
    if (!form.eventDate) {
      next.eventDate = 'Please select the date.';
    } else if (form.eventDate > today) {
      next.eventDate = 'Date cannot be in the future.';
    }
    if (!form.description.trim() || form.description.trim().length < 10) {
      next.description = 'Please enter a short description (at least 10 characters) to help verify ownership.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        image: 'Only JPG, PNG, WebP, or GIF images are allowed.'
      }));
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: 'Image size must be 5 MB or less.'
      }));
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, image: undefined }));
  };

  const removeImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('type', type);
      fd.append('name', form.name.trim());
      fd.append('category', form.category);
      fd.append('location', form.location.trim());
      fd.append('eventDate', form.eventDate);
      fd.append('description', form.description.trim());
      if (imageFile) {
        fd.append('image', imageFile);
      }

      const data = await api.items.create(fd);
      setSubmittedResult(data);
      showToast(
        `${isLost ? 'Lost' : 'Found'} item reported successfully!`,
        'success'
      );
    } catch (err) {
      setServerError(err.message || 'Could not submit item.');
      if (err.errors && Object.keys(err.errors).length) {
        setErrors(err.errors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    removeImage();
    setForm({
      name: '',
      category: '',
      location: '',
      eventDate: today,
      description: ''
    });
    setErrors({});
    setServerError('');
    setSubmittedResult(null);
  };

  if (!user) {
    return (
      <div className="form-page-wrap">
        <div className="card form-card" style={{ textAlign: 'center', padding: '44px 28px' }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14
            }}
          >
            <Lock size={24} />
          </div>
          <h2 style={{ fontSize: '1.35rem', marginBottom: 8 }}>
            Sign in to {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: 460, margin: '0 auto 22px' }}>
            We require an account so only you can manage your listing, mark it returned, and review private claim requests without exposing your email or phone number.
          </p>
          <Link
            to={`/auth?redirect=${encodeURIComponent(isLost ? '/report-lost' : '/report-found')}`}
            className="btn btn-primary btn-lg"
          >
            Sign In or Use Quick Demo Account
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    const { item, possibleMatches = [] } = submittedResult;
    return (
      <div className="form-page-wrap">
        <div className="card form-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'var(--returned-bg)',
                color: 'var(--returned-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <CheckCircle2 size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.35rem' }}>
                {isLost ? 'Lost Item Posted!' : 'Found Item Posted!'}
              </h2>
              <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Your listing <strong>{item.name}</strong> is now live for your community.
              </p>
            </div>
          </div>

          {possibleMatches.length > 0 && (
            <div
              style={{
                marginTop: 20,
                padding: 18,
                borderRadius: 14,
                background: 'var(--match-bg)',
                border: '1px solid var(--match-border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--match-text)', fontWeight: 700, marginBottom: 8 }}>
                <Sparkles size={18} />
                Smart Match Alert: {possibleMatches.length} Possible Match{possibleMatches.length > 1 ? 'es' : ''} Found!
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                We compared your report against existing active listings. Review and verify if any belong together:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {possibleMatches.map((m) => (
                  <div
                    key={m.item.id}
                    className="card"
                    style={{
                      padding: '12px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{m.item.name}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {m.item.location} · {m.reasons.join(' · ')}
                      </div>
                    </div>
                    <Link to={`/items/${m.item.id}`} className="btn btn-primary btn-sm">
                      Inspect Match ({m.score}%)
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 24 }}>
            <Link to={`/items/${item.id}`} className="btn btn-primary">
              View Your Listing
              <ArrowRight size={16} />
            </Link>
            <Link to="/browse" className="btn btn-secondary">
              Browse All Items
            </Link>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Report Another Item
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="form-page-wrap">
      <div style={{ marginBottom: 20 }}>
        <span className={`badge ${isLost ? 'badge-lost' : 'badge-found'}`} style={{ marginBottom: 10 }}>
          {isLost ? 'Lost Item Report' : 'Found Item Report'}
        </span>
        <h1 style={{ fontSize: '1.8rem' }}>
          {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', margin: '6px 0 0' }}>
          {isLost
            ? 'Share accurate details so finders and our smart matching engine can help reconnect your item.'
            : 'Thank you for helping your community! Add details so the rightful owner can verify and claim it safely.'}
        </p>
      </div>

      <form className="card form-card" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--lost-bg)',
              color: 'var(--lost-text)',
              border: '1px solid var(--lost-border)',
              marginBottom: 18,
              fontSize: '0.88rem',
              fontWeight: 500
            }}
          >
            <AlertCircle size={17} />
            {serverError}
          </div>
        )}

        <div className="form-grid">
          <div className="field">
            <label className="field-label" htmlFor="item-name">
              Item Name <span className="field-req">*</span>
            </label>
            <input
              id="item-name"
              type="text"
              className={`input ${errors.name ? 'input-error' : ''}`}
              placeholder={isLost ? 'e.g., Blue Water Bottle, Student ID Card' : 'e.g., Blue Bottle, Silver House Keys'}
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
            />
            {errors.name && <span className="error-text">{errors.name}</span>}
          </div>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="item-category">
                Category <span className="field-req">*</span>
              </label>
              <select
                id="item-category"
                className={`select ${errors.category ? 'input-error' : ''}`}
                value={form.category}
                onChange={(e) => {
                  setForm({ ...form, category: e.target.value });
                  if (errors.category) setErrors({ ...errors, category: undefined });
                }}
              >
                <option value="">Select a category...</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <span className="error-text">{errors.category}</span>}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="item-date">
                Date {isLost ? 'Lost' : 'Found'} <span className="field-req">*</span>
              </label>
              <input
                id="item-date"
                type="date"
                max={today}
                className={`input ${errors.eventDate ? 'input-error' : ''}`}
                value={form.eventDate}
                onChange={(e) => {
                  setForm({ ...form, eventDate: e.target.value });
                  if (errors.eventDate) setErrors({ ...errors, eventDate: undefined });
                }}
              />
              {errors.eventDate && <span className="error-text">{errors.eventDate}</span>}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="item-location">
              Location where it was {isLost ? 'lost' : 'found'} <span className="field-req">*</span>
            </label>
            <input
              id="item-location"
              type="text"
              className={`input ${errors.location ? 'input-error' : ''}`}
              placeholder="e.g., Main Library 2nd Floor, Block B Parking, Cafeteria Bench"
              value={form.location}
              onChange={(e) => {
                setForm({ ...form, location: e.target.value });
                if (errors.location) setErrors({ ...errors, location: undefined });
              }}
            />
            {errors.location && <span className="error-text">{errors.location}</span>}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="item-desc">
              Short Description <span className="field-req">*</span>
            </label>
            <textarea
              id="item-desc"
              rows={4}
              className={`textarea ${errors.description ? 'input-error' : ''}`}
              placeholder={
                isLost
                  ? 'Describe color, brand, stickers, or any unique marks that help identify it.'
                  : 'Describe general appearance without giving away every secret detail so the real owner can verify.'
              }
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value });
                if (errors.description) setErrors({ ...errors, description: undefined });
              }}
            />
            {errors.description && <span className="error-text">{errors.description}</span>}
          </div>

          <div className="field">
            <label className="field-label">Item Photograph (Optional)</label>
            {!previewUrl ? (
              <label className="upload-dropzone" htmlFor="item-image-input">
                <Upload size={22} color="#4F46E5" style={{ margin: '0 auto 8px' }} />
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  Click to upload a photo
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  JPG, PNG, WebP, or GIF · Max 5 MB
                </div>
                <input
                  id="item-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </label>
            ) : (
              <div className="image-preview-box">
                <img src={previewUrl} alt="Item upload preview" />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={removeImage}
                  style={{ position: 'absolute', top: 10, right: 10 }}
                >
                  <X size={14} /> Remove Photo
                </button>
              </div>
            )}
            {errors.image && <span className="error-text">{errors.image}</span>}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 26 }}>
          <Link to="/browse" className="btn btn-secondary">
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className={`btn btn-lg ${isLost ? 'btn-primary' : 'btn-teal'}`}
          >
            {submitting
              ? 'Submitting...'
              : isLost
                ? 'Submit Lost Item'
                : 'Submit Found Item'}
          </button>
        </div>
      </form>
    </div>
  );
}
