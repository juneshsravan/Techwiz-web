import { useEffect, useState } from 'react';
import { ExternalLink, LoaderCircle } from 'lucide-react';
import Modal from './Modal';
import { StatusPill } from './CertificateCard';
import { formatMonthYear, getSignedUrls } from './lib/certificates';
import './certificates.css';

// Full-size certificate view
export default function CertificateViewer({ cert, onClose }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!cert.file_path) return undefined;
    let active = true;
    getSignedUrls([cert.file_path]).then((result) => {
      if (!active) return;
      if (result[cert.file_path]) setUrl(result[cert.file_path]);
      else setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [cert.file_path]);

  const details = [
    ['Issuer', cert.issuer],
    ['Platform', cert.official ? null : cert.platform],
    ['Type', cert.official ? cert.platform : null],
    ['Issued', formatMonthYear(cert.issue_date)],
    ['Expires', formatMonthYear(cert.expiry_date)],
    ['Credential ID', cert.credential_id],
  ].filter(([, value]) => value);

  return (
    <Modal title={cert.title} onClose={onClose} size="lg">
      <div className="tw-viewer">
        <div className="tw-viewer-image">
          {cert.official ? (
            <div className="tw-cert-official-art is-large">
              <span>
                TECH<span>WIZ</span>.
              </span>
              <small>{cert.title}</small>
            </div>
          ) : url ? (
            <img src={url} alt={cert.title} />
          ) : failed || !cert.file_path ? (
            <p className="tw-muted">The certificate image could not be loaded.</p>
          ) : (
            <LoaderCircle size={30} className="tw-spin" />
          )}
        </div>

        <aside className="tw-viewer-info">
          <StatusPill status={cert.status} />
          <dl>
            {details.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {cert.status === 'rejected' && cert.review_note && (
            <p className="tw-cert-note">Admin note: {cert.review_note}</p>
          )}
          {cert.credential_url && (
            <a
              href={cert.credential_url}
              target="_blank"
              rel="noopener noreferrer"
              className="tw-btn tw-btn-primary tw-btn-sm"
            >
              <ExternalLink size={16} /> Verify credential
            </a>
          )}
        </aside>
      </div>
    </Modal>
  );
}
