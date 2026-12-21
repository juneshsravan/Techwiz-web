import { useEffect, useState } from 'react';
import CertificateCard from './CertificateCard';
import { getSignedUrls } from './lib/certificates';
import './certificates.css';

// Grid of certificate cards; loads thumbnail URLs from the private bucket in one batch
export default function CertificateGrid({ certificates, onOpen, onEdit, onDelete }) {
  const [urls, setUrls] = useState({});
  const thumbKey = certificates
    .map((c) => c.thumb_path)
    .filter(Boolean)
    .join('|');

  useEffect(() => {
    if (!thumbKey) return undefined;
    let active = true;
    getSignedUrls(thumbKey.split('|')).then((result) => {
      if (active) setUrls(result);
    });
    return () => {
      active = false;
    };
  }, [thumbKey]);

  return (
    <div className="tw-cert-grid">
      {certificates.map((cert) => (
        <CertificateCard
          key={cert.id}
          cert={cert}
          thumbUrl={urls[cert.thumb_path]}
          onOpen={onOpen}
          onEdit={cert.official ? undefined : onEdit}
          onDelete={cert.official ? undefined : onDelete}
        />
      ))}
    </div>
  );
}
