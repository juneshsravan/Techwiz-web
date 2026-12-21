import { useEffect, useId, useRef, useState } from 'react';
import { FileText, LoaderCircle, RefreshCw, UploadCloud } from 'lucide-react';
import { supabase } from './supabaseClient';
import { useMember } from './MemberContext';
import Modal from './Modal';
import {
  ACCEPTED_CERT_TYPES,
  ISSUER_SUGGESTIONS,
  PLATFORM_SUGGESTIONS,
  processCertificateFile,
  removeCertificateImages,
  uploadCertificateImages,
  validateCertificateFile,
} from './lib/certificates';
import './certificates.css';
import './profile.css';

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function initialForm(cert) {
  return {
    title: cert?.title ?? '',
    issuer: cert?.issuer ?? '',
    platform: cert?.platform ?? '',
    issue_date: cert?.issue_date ?? '',
    expiry_date: cert?.expiry_date ?? '',
    credential_id: cert?.credential_id ?? '',
    credential_url: cert?.credential_url ?? '',
  };
}

function validate(form, hasFile) {
  const errors = {};
  const today = new Date().toISOString().slice(0, 10);
  if (form.title.trim().length < 2) errors.title = 'Enter the certificate name.';
  if (form.issuer.trim().length < 2) errors.issuer = 'Who issued it? e.g. Google';
  if (form.issue_date && form.issue_date > today) errors.issue_date = 'Issue date cannot be in the future.';
  if (form.expiry_date && form.issue_date && form.expiry_date < form.issue_date) {
    errors.expiry_date = 'Expiry must be after the issue date.';
  }
  if (form.credential_url.trim() && !/^https?:\/\/\S+$/i.test(form.credential_url.trim())) {
    errors.credential_url = 'Paste the full link starting with https://';
  }
  if (!hasFile) errors.file = 'Please upload the certificate image or PDF.';
  return errors;
}

const clean = (v) => (v.trim() === '' ? null : v.trim());

/**
 * Add (cert = null) or edit (cert = existing row) a certificate.
 * onSaved(row) is called with the saved database row.
 */
export default function CertificateFormModal({ cert, onClose, onSaved }) {
  const { user } = useMember();
  const isEdit = Boolean(cert);
  const fileInputRef = useRef(null);
  const issuerListId = useId();
  const platformListId = useId();

  const [form, setForm] = useState(() => initialForm(cert));
  const [errors, setErrors] = useState({});
  const [processed, setProcessed] = useState(null); // { full, thumb, fileType, name, originalSize }
  const [previewUrl, setPreviewUrl] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [step, setStep] = useState(''); // '', 'uploading', 'saving'
  const [formError, setFormError] = useState('');

  // Free the preview object URL when it changes / on close
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleFile = async (file) => {
    if (!file) return;
    const problem = validateCertificateFile(file);
    if (problem) {
      setErrors((prev) => ({ ...prev, file: problem }));
      return;
    }

    setProcessing(true);
    setErrors((prev) => ({ ...prev, file: undefined }));
    try {
      const result = await processCertificateFile(file);
      setProcessed({ ...result, name: file.name, originalSize: file.size });
      setPreviewUrl(URL.createObjectURL(result.thumb));
      // Use the file name as the title if the title is still empty
      setForm((prev) =>
        prev.title ? prev : { ...prev, title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 150) },
      );
    } catch (err) {
      console.error('Certificate processing failed:', err);
      setErrors((prev) => ({
        ...prev,
        file: 'This file could not be read. Try a different image, or export the PDF again.',
      }));
    } finally {
      setProcessing(false);
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const found = validate(form, Boolean(processed) || isEdit);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const certId = cert?.id ?? crypto.randomUUID();
    let newPaths = null;

    try {
      if (processed) {
        setStep('uploading');
        newPaths = await uploadCertificateImages(user.id, certId, processed);
      }

      setStep('saving');
      const payload = {
        title: form.title.trim(),
        issuer: form.issuer.trim(),
        platform: clean(form.platform),
        issue_date: form.issue_date || null,
        expiry_date: form.expiry_date || null,
        credential_id: clean(form.credential_id),
        credential_url: clean(form.credential_url),
        ...(newPaths && {
          file_path: newPaths.filePath,
          thumb_path: newPaths.thumbPath,
          file_type: processed.fileType,
        }),
      };

      const query = isEdit
        ? supabase.from('member_certifications').update(payload).eq('id', cert.id)
        : supabase.from('member_certifications').insert({ id: certId, ...payload });

      const { data, error } = await query.select().single();
      if (error) throw error;

      // Replaced the file: delete the old images
      if (isEdit && newPaths) await removeCertificateImages([cert.file_path, cert.thumb_path]);

      onSaved(data);
    } catch (err) {
      console.error('Certificate save failed:', err);
      if (newPaths) await removeCertificateImages([newPaths.filePath, newPaths.thumbPath]);
      setFormError('Could not save the certificate. Please check your connection and try again.');
      setStep('');
    }
  };

  const busy = processing || step !== '';
  const willResetVerification = isEdit && cert.status === 'verified';

  return (
    <Modal
      title={isEdit ? 'Edit certificate' : 'Add certification'}
      onClose={onClose}
      size="lg"
      locked={step !== ''}
      footer={
        <>
          <button type="button" className="tw-btn tw-btn-ghost" onClick={onClose} disabled={step !== ''}>
            Cancel
          </button>
          <button type="submit" form="tw-cert-form" className="tw-btn tw-btn-primary" disabled={busy}>
            {step !== '' && <LoaderCircle size={16} className="tw-spin-dark" />}
            {step === 'uploading'
              ? 'Uploading…'
              : step === 'saving'
                ? 'Saving…'
                : isEdit
                  ? 'Save changes'
                  : 'Add certificate'}
          </button>
        </>
      }
    >
      <form id="tw-cert-form" onSubmit={handleSubmit} noValidate className="tw-cert-form">
        {/* Upload zone */}
        <div
          className={`tw-dropzone ${dragOver ? 'is-over' : ''} ${errors.file ? 'has-error' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_CERT_TYPES.join(',')}
            hidden
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {processing ? (
            <div className="tw-dropzone-state">
              <LoaderCircle size={28} className="tw-spin" />
              <span>Compressing your certificate…</span>
            </div>
          ) : processed ? (
            <div className="tw-dropzone-preview">
              <img src={previewUrl} alt="Certificate preview" />
              <div>
                <strong>
                  {processed.fileType === 'pdf' && <FileText size={15} />} {processed.name}
                </strong>
                <span className="tw-muted">
                  {formatBytes(processed.originalSize)} → {formatBytes(processed.full.size)}
                  {processed.fileType === 'pdf' && ' · first page saved as image'}
                </span>
                <button type="button" className="tw-text-btn" onClick={() => fileInputRef.current?.click()}>
                  <RefreshCw size={14} /> Choose another file
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="tw-dropzone-empty" onClick={() => fileInputRef.current?.click()}>
              <UploadCloud size={34} />
              <strong>{isEdit ? 'Replace the certificate file (optional)' : 'Drop your certificate here'}</strong>
              <span className="tw-muted">or click to browse · JPG, PNG, WebP or PDF · max 5 MB</span>
            </button>
          )}
        </div>
        {errors.file && <span className="tw-field-error">{errors.file}</span>}

        <div className="tw-form-grid">
          <label className="tw-field is-full">
            <span className="tw-field-label">Certificate name *</span>
            <input className="tw-input" value={form.title} onChange={set('title')} maxLength={150} placeholder="e.g. AWS Cloud Practitioner" />
            {errors.title && <span className="tw-field-error">{errors.title}</span>}
          </label>

          <label className="tw-field">
            <span className="tw-field-label">Issued by *</span>
            <input className="tw-input" value={form.issuer} onChange={set('issuer')} maxLength={100} list={issuerListId} placeholder="e.g. Google" />
            <datalist id={issuerListId}>
              {ISSUER_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            {errors.issuer && <span className="tw-field-error">{errors.issuer}</span>}
          </label>

          <label className="tw-field">
            <span className="tw-field-label">Platform</span>
            <input className="tw-input" value={form.platform} onChange={set('platform')} maxLength={100} list={platformListId} placeholder="e.g. Coursera" />
            <datalist id={platformListId}>
              {PLATFORM_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>

          <label className="tw-field">
            <span className="tw-field-label">Issue date</span>
            <input type="date" className="tw-input" value={form.issue_date} onChange={set('issue_date')} />
            {errors.issue_date && <span className="tw-field-error">{errors.issue_date}</span>}
          </label>

          <label className="tw-field">
            <span className="tw-field-label">Expiry date (if any)</span>
            <input type="date" className="tw-input" value={form.expiry_date} onChange={set('expiry_date')} />
            {errors.expiry_date && <span className="tw-field-error">{errors.expiry_date}</span>}
          </label>

          <label className="tw-field">
            <span className="tw-field-label">Credential ID</span>
            <input className="tw-input" value={form.credential_id} onChange={set('credential_id')} maxLength={200} />
          </label>

          <label className="tw-field">
            <span className="tw-field-label">Credential URL</span>
            <input className="tw-input" value={form.credential_url} onChange={set('credential_url')} placeholder="https://coursera.org/verify/…" />
            {errors.credential_url && <span className="tw-field-error">{errors.credential_url}</span>}
          </label>
        </div>

        <p className="tw-field-hint">
          {willResetVerification
            ? 'Heads up: saving changes sends this certificate back to admins for verification.'
            : 'New certificates show as "Pending review" until a club admin verifies them. Adding the credential URL makes verification faster.'}
        </p>

        {formError && <div className="tw-alert tw-alert-error tw-alert-flush">{formError}</div>}
      </form>
    </Modal>
  );
}
