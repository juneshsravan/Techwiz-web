import { BadgeCheck, Clock, ExternalLink, FileImage, Pencil, Sparkles, Trash2, XCircle } from 'lucide-react';
import { formatMonthYear, isExpired, issuerColor } from './lib/certificates';

const STATUS = {
  verified: { label: 'Verified', icon: BadgeCheck, className: 'is-verified' },
  pending: { label: 'Pending review', icon: Clock, className: 'is-pending' },
  rejected: { label: 'Not verified', icon: XCircle, className: 'is-rejected' },
  issued: { label: 'TechWiz Official', icon: Sparkles, className: 'is-official' },
};

export function StatusPill({ status }) {
  const s = STATUS[status] ?? STATUS.pending;
  const Icon = s.icon;
  return (
    <span className={`tw-status-pill ${s.className}`}>
      <Icon size={13} /> {s.label}
    </span>
  );
}

function monogram(issuer = '') {
  const words = issuer.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * One certificate tile.
 * `cert.official` = issued by TechWiz (public.certificates) — no image, no edit.
 */
export default function CertificateCard({ cert, thumbUrl, onOpen, onEdit, onDelete }) {
  const expired = isExpired(cert.expiry_date);
  const issued = formatMonthYear(cert.issue_date);

  return (
    <article className={`tw-cert-card ${cert.official ? 'is-official' : ''}`}>
      <button type="button" className="tw-cert-thumb" onClick={() => onOpen?.(cert)}>
        {cert.official ? (
          <div className="tw-cert-official-art">
            <span>
              TECH<span>WIZ</span>.
            </span>
            <small>{cert.platform || 'Certificate'}</small>
          </div>
        ) : thumbUrl ? (
          <img src={thumbUrl} alt={cert.title} loading="lazy" />
        ) : (
          <div className="tw-cert-thumb-empty">
            <FileImage size={28} />
          </div>
        )}
        {cert.file_type === 'pdf' && <span className="tw-cert-pdf">PDF</span>}
      </button>

      <div className="tw-cert-body">
        <div className="tw-cert-top">
          <span className="tw-issuer-mono" style={{ '--c': issuerColor(cert.issuer) }}>
            {monogram(cert.issuer)}
          </span>
          <StatusPill status={cert.status} />
        </div>

        <h4 className="tw-cert-title">{cert.title}</h4>
        <p className="tw-cert-issuer">
          {cert.issuer}
          {cert.platform && !cert.official ? ` · ${cert.platform}` : ''}
        </p>

        {cert.status === 'rejected' && cert.review_note && (
          <p className="tw-cert-note">Admin note: {cert.review_note}</p>
        )}

        <div className="tw-cert-foot">
          <span className={expired ? 'tw-cert-expired' : ''}>
            {issued ? `Issued: ${issued}` : 'Issue date not added'}
            {expired && ' · Expired'}
          </span>

          <div className="tw-cert-actions">
            {cert.credential_url && (
              <a
                href={cert.credential_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open credential link"
                title="Open credential"
              >
                <ExternalLink size={17} />
              </a>
            )}
            {onEdit && (
              <button type="button" onClick={() => onEdit(cert)} aria-label="Edit certificate" title="Edit">
                <Pencil size={16} />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                className="is-danger"
                onClick={() => onDelete(cert)}
                aria-label="Delete certificate"
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
