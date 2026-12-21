import { useEffect } from 'react';
import { X } from 'lucide-react';

// Base dialog: Esc / backdrop click closes (unless `locked`), page scroll is paused
export default function Modal({ title, onClose, children, footer, size = 'md', locked = false }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !locked) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, locked]);

  return (
    <div className="tw-modal-backdrop" onMouseDown={() => !locked && onClose()}>
      <div
        className={`tw-modal tw-modal-${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="tw-modal-head">
          <h2>{title}</h2>
          <button
            type="button"
            className="tw-icon-btn"
            onClick={onClose}
            disabled={locked}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </header>
        <div className="tw-modal-body">{children}</div>
        {footer && <footer className="tw-modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}
