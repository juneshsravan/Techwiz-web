import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, ClipboardCheck, ExternalLink, LoaderCircle, Lock, XCircle } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useMember } from '../MemberContext';
import Avatar from '../Avatar';
import { StatusPill } from '../CertificateCard';
import { formatMonthYear, getSignedUrls } from '../lib/certificates';
import '../certificates.css';
import '../profile.css';

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected' },
];

function ReviewItem({ cert, imageUrl, onDecide }) {
  const [note, setNote] = useState(cert.review_note ?? '');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const owner = cert.owner ?? {};

  const decide = async (status) => {
    if (status === 'rejected' && !note.trim()) {
      setError('Add a short note so the member knows what to fix.');
      return;
    }
    setBusy(status);
    setError('');
    const ok = await onDecide(cert, status, note.trim());
    if (!ok) {
      setError('Could not update. Please try again.');
      setBusy('');
    }
  };

  return (
    <article className="tw-card tw-review-item">
      <a
        className="tw-review-image"
        href={imageUrl || undefined}
        target="_blank"
        rel="noopener noreferrer"
        title="Open full size"
      >
        {imageUrl ? <img src={imageUrl} alt={cert.title} /> : <LoaderCircle size={24} className="tw-spin" />}
      </a>

      <div className="tw-review-info">
        <div className="tw-review-owner">
          <Avatar src={owner.avatar_url} name={owner.full_name || owner.username} size={34} />
          <div>
            <strong>{owner.full_name || owner.username || 'Member'}</strong>
            {owner.username && (
              <Link to={`/u/${owner.username}`} className="tw-muted">
                @{owner.username}
              </Link>
            )}
          </div>
          <StatusPill status={cert.status} />
        </div>

        <h3 className="tw-cert-title">{cert.title}</h3>
        <dl className="tw-review-details">
          <div>
            <dt>Issuer</dt>
            <dd>
              {cert.issuer}
              {cert.platform ? ` · ${cert.platform}` : ''}
            </dd>
          </div>
          <div>
            <dt>Issued</dt>
            <dd>{formatMonthYear(cert.issue_date) ?? '—'}</dd>
          </div>
          {cert.credential_id && (
            <div>
              <dt>Credential ID</dt>
              <dd>{cert.credential_id}</dd>
            </div>
          )}
        </dl>

        {cert.credential_url ? (
          <a href={cert.credential_url} target="_blank" rel="noopener noreferrer" className="tw-text-btn">
            <ExternalLink size={15} /> Check credential link
          </a>
        ) : (
          <span className="tw-field-hint">No credential link — check the image carefully.</span>
        )}

        <textarea
          className="tw-input tw-textarea"
          rows={2}
          maxLength={300}
          placeholder="Note for the member (required when rejecting)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {error && <span className="tw-field-error">{error}</span>}

        <div className="tw-review-actions">
          {cert.status !== 'rejected' && (
            <button
              type="button"
              className="tw-btn tw-btn-ghost tw-btn-sm tw-btn-reject"
              onClick={() => decide('rejected')}
              disabled={busy !== ''}
            >
              {busy === 'rejected' ? <LoaderCircle size={15} className="tw-spin-dark" /> : <XCircle size={15} />}
              Reject
            </button>
          )}
          {cert.status !== 'verified' && (
            <button
              type="button"
              className="tw-btn tw-btn-primary tw-btn-sm"
              onClick={() => decide('verified')}
              disabled={busy !== ''}
            >
              {busy === 'verified' ? <LoaderCircle size={15} className="tw-spin-dark" /> : <BadgeCheck size={15} />}
              Verify
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

// Admin-only: verify or reject member certificates
export default function ReviewCertificates() {
  const { isAdmin } = useMember();
  const [tab, setTab] = useState('pending');
  const [items, setItems] = useState(null);
  const [urls, setUrls] = useState({});
  const [error, setError] = useState('');

  const load = useCallback(async (status) => {
    setItems(null);
    const { data, error: loadError } = await supabase
      .from('member_certifications')
      .select('*, owner:profiles!member_certifications_user_id_fkey(username, full_name, avatar_url)')
      .eq('status', status)
      .order('created_at', { ascending: status === 'pending' })
      .limit(50);

    if (loadError) {
      console.error('Review load failed:', loadError.message);
      setError('Could not load certificates.');
      setItems([]);
      return;
    }
    setError('');
    setItems(data ?? []);
    setUrls(await getSignedUrls((data ?? []).map((c) => c.file_path)));
  }, []);

  useEffect(() => {
    if (isAdmin) load(tab);
  }, [isAdmin, tab, load]);

  const decide = async (cert, status, note) => {
    const { error: updateError } = await supabase
      .from('member_certifications')
      .update({ status, review_note: note || null })
      .eq('id', cert.id);
    if (updateError) {
      console.error('Review failed:', updateError.message);
      return false;
    }
    setItems((prev) => prev.filter((c) => c.id !== cert.id));
    return true;
  };

  if (!isAdmin) {
    return (
      <div className="tw-page">
        <div className="tw-card tw-locked">
          <div className="tw-locked-icon">
            <Lock size={28} />
          </div>
          <h2>Admins only</h2>
          <p>Only club admins can review certificates.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tw-page">
      <div className="tw-cert-header">
        <div className="tw-cert-header-title">
          <div className="tw-cert-header-icon">
            <ClipboardCheck size={26} />
          </div>
          <div>
            <h1 className="tw-title tw-title-md">Review Certificates</h1>
            <p className="tw-muted">Verify what members upload. Verified certificates appear on public profiles.</p>
          </div>
        </div>
      </div>

      <div className="tw-filter-tabs tw-section-gap" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`tw-filter-tab ${tab === t.key ? 'is-active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="tw-alert tw-alert-error tw-section-gap">{error}</div>}

      <div className="tw-review-list tw-section-gap">
        {items === null ? (
          <div className="tw-loading-block">
            <LoaderCircle size={28} className="tw-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="tw-card tw-empty-card">
            <p className="tw-muted">
              {tab === 'pending' ? 'All caught up — no certificates waiting for review.' : 'Nothing here yet.'}
            </p>
          </div>
        ) : (
          items.map((cert) => (
            <ReviewItem key={cert.id} cert={cert} imageUrl={urls[cert.file_path]} onDecide={decide} />
          ))
        )}
      </div>
    </div>
  );
}
