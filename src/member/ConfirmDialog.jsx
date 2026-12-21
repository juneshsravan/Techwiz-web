import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      console.error(err);
      setError('Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      size="sm"
      locked={busy}
      footer={
        <>
          <button type="button" className="tw-btn tw-btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="tw-btn tw-btn-danger" onClick={handleConfirm} disabled={busy}>
            {busy && <LoaderCircle size={16} className="tw-spin-dark" />}
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="tw-muted">{message}</p>
      {error && <div className="tw-alert tw-alert-error tw-alert-flush">{error}</div>}
    </Modal>
  );
}
