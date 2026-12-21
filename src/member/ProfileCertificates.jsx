import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ShieldCheck } from 'lucide-react';
import { supabase } from './supabaseClient';
import CertificateGrid from './CertificateGrid';
import CertificateViewer from './CertificateViewer';
import './certificates.css';

/**
 * Certificates section on profile pages.
 * onlyVerified: public profiles show verified certificates only.
 */
export default function ProfileCertificates({ userId, title, onlyVerified = false, limit, manage = false }) {
  const [certs, setCerts] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => {
    let active = true;
    let query = supabase
      .from('member_certifications')
      .select('*')
      .eq('user_id', userId)
      .order('issue_date', { ascending: false, nullsFirst: false });
    if (onlyVerified) query = query.eq('status', 'verified');
    if (limit) query = query.limit(limit);

    query.then(({ data, error }) => {
      if (!active) return;
      if (error) console.warn('Certificates unavailable:', error.message);
      setCerts(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [userId, onlyVerified, limit]);

  return (
    <section className="tw-section-gap">
      <div className="tw-section-head">
        <h2>{title}</h2>
        {manage && (
          <Link to="/dashboard/certifications" className="tw-btn tw-btn-ghost tw-btn-sm">
            <ShieldCheck size={16} /> Manage
          </Link>
        )}
      </div>

      {certs !== null && certs.length === 0 ? (
        <div className="tw-card tw-empty-card">
          <Award size={30} className="tw-empty-icon" />
          <p className="tw-muted">
            {manage ? 'You have not added any certificates yet.' : 'No verified certificates yet.'}
          </p>
          {manage && (
            <Link to="/dashboard/certifications" className="tw-btn tw-btn-primary tw-btn-sm">
              Add a certificate
            </Link>
          )}
        </div>
      ) : (
        certs && <CertificateGrid certificates={certs} onOpen={setViewing} />
      )}

      {viewing && <CertificateViewer cert={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}
