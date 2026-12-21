import { Hammer } from 'lucide-react';

// Temporary placeholder — each page is replaced in its phase
export default function ComingSoon({ title, phase }) {
  return (
    <div className="tw-page">
      <h1 className="tw-title">{title}</h1>
      <div className="tw-card tw-locked">
        <div className="tw-locked-icon">
          <Hammer size={26} />
        </div>
        <h2>Being built</h2>
        <p>This page arrives in {phase} of the member dashboard.</p>
      </div>
    </div>
  );
}
