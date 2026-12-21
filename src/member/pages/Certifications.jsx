import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, LoaderCircle, Plus } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useMember } from '../MemberContext';
import StatsRow from '../StatsRow';
import CertificateGrid from '../CertificateGrid';
import CertificateFormModal from '../CertificateFormModal';
import CertificateViewer from '../CertificateViewer';
import ConfirmDialog from '../ConfirmDialog';
import { removeCertificateImages } from '../lib/certificates';
import '../certificates.css';
import '../profile.css';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'verified', label: 'Verified' },
  { key: 'pending', label: 'Pending' },
  { key: 'rejected', label: 'Not verified' },
];

// TechWiz-issued certificate rows -> same shape as member certificates
function toOfficial(row) {
  return {
    id: `official-${row.id}`,
    official: true,
    title: row.title,
    issuer: 'TechWiz',
    platform: row.certificate_type ? `${row.certificate_type[0].toUpperCase()}${row.certificate_type.slice(1)}` : null,
    issue_date: row.issued_at,
    credential_id: row.certificate_code,
    status: 'issued',
  };
}

export default function Certifications() {
  const { user } = useMember();
  const [certs, setCerts] = useState(null);
  const [official, setOfficial] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = add, object = edit
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const [mine, issued, statsRes] = await Promise.all([
      supabase
        .from('member_certifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('certificates')
        .select('id, title, certificate_type, certificate_code, issued_at, status')
        .eq('user_id', user.id)
        .eq('status', 'issued')
        .order('issued_at', { ascending: false }),
      supabase.rpc('get_member_stats', { p_user: user.id }),
    ]);

    if (mine.error) {
      console.error('Certificates load failed:', mine.error.message);
      setLoadError('Could not load your certificates. Please refresh the page.');
      setCerts([]);
    } else {
      setLoadError('');
      setCerts(mine.data ?? []);
    }
    setOfficial((issued.data ?? []).map(toOfficial));
    if (!statsRes.error) setStats(statsRes.data);
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const list = certs ?? [];
    return {
      all: list.length,
      verified: list.filter((c) => c.status === 'verified').length,
      pending: list.filter((c) => c.status === 'pending').length,
      rejected: list.filter((c) => c.status === 'rejected').length,
    };
  }, [certs]);

  const visible = useMemo(() => {
    const list = certs ?? [];
    return filter === 'all' ? list : list.filter((c) => c.status === filter);
  }, [certs, filter]);

  const showNotice = (text) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleSaved = (row) => {
    const wasEdit = Boolean(editing);
    setEditing(undefined);
    setCerts((prev) => {
      const list = prev ?? [];
      return wasEdit ? list.map((c) => (c.id === row.id ? row : c)) : [row, ...list];
    });
    showNotice(wasEdit ? 'Certificate updated and sent for review.' : 'Certificate added. An admin will verify it soon.');
    load();
  };

  const handleDelete = async () => {
    const cert = deleting;
    const { error } = await supabase.from('member_certifications').delete().eq('id', cert.id);
    if (error) throw error;
    await removeCertificateImages([cert.file_path, cert.thumb_path]);
    setCerts((prev) => prev.filter((c) => c.id !== cert.id));
    showNotice('Certificate deleted.');
    load();
  };

  return (
    <div className="tw-page">
      <div className="tw-cert-header">
        <div className="tw-cert-header-title">
          <div className="tw-cert-header-icon">
            <Award size={26} />
          </div>
          <div>
            <h1 className="tw-title tw-title-md">Certifications & Achievements</h1>
            <p className="tw-muted">A showcase of my learning and accomplishments.</p>
          </div>
        </div>
        <button type="button" className="tw-btn tw-btn-primary" onClick={() => setEditing(null)}>
          <Plus size={18} /> Add Certification
        </button>
      </div>

      <StatsRow stats={stats} />

      {notice && (
        <div className="tw-alert tw-alert-success tw-section-gap">
          <CheckCircle2 size={18} /> {notice}
        </div>
      )}
      {loadError && <div className="tw-alert tw-alert-error tw-section-gap">{loadError}</div>}

      <section className="tw-section-gap">
        <div className="tw-section-head">
          <h2>My Certifications</h2>
          <div className="tw-filter-tabs" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filter === f.key}
                className={`tw-filter-tab ${filter === f.key ? 'is-active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
                <span>{counts[f.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {certs === null ? (
          <div className="tw-loading-block">
            <LoaderCircle size={28} className="tw-spin" />
          </div>
        ) : visible.length === 0 ? (
          <div className="tw-card tw-empty-card">
            <Award size={34} className="tw-empty-icon" />
            <h3>{filter === 'all' ? 'No certificates yet' : 'Nothing here'}</h3>
            <p className="tw-muted">
              {filter === 'all'
                ? 'Add your first certificate — Coursera, NPTEL, AWS, hackathons, anything you have earned.'
                : 'No certificates with this status.'}
            </p>
            {filter === 'all' && (
              <button type="button" className="tw-btn tw-btn-primary" onClick={() => setEditing(null)}>
                <Plus size={18} /> Add your first certificate
              </button>
            )}
          </div>
        ) : (
          <CertificateGrid
            certificates={visible}
            onOpen={setViewing}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
        )}
      </section>

      {official.length > 0 && (
        <section className="tw-section-gap">
          <div className="tw-section-head">
            <h2>Issued by TechWiz</h2>
          </div>
          <CertificateGrid certificates={official} onOpen={setViewing} />
        </section>
      )}

      {editing !== undefined && (
        <CertificateFormModal cert={editing} onClose={() => setEditing(undefined)} onSaved={handleSaved} />
      )}
      {viewing && <CertificateViewer cert={viewing} onClose={() => setViewing(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete certificate?"
          message={`"${deleting.title}" and its image will be permanently removed.`}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
