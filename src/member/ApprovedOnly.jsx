import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useMember } from './MemberContext';

// Wrap pages that only approved members can open
export default function ApprovedOnly({ children }) {
  const { isApproved } = useMember();

  if (isApproved) return children;

  return (
    <div className="tw-page">
      <div className="tw-card tw-locked">
        <div className="tw-locked-icon">
          <Lock size={28} />
        </div>
        <h2>Available after approval</h2>
        <p>
          Your membership application is waiting for admin approval. Meanwhile, complete your
          profile and add your certifications so you're ready to go.
        </p>
        <div className="tw-locked-actions">
          <Link to="/dashboard/profile" className="tw-btn tw-btn-primary">
            Complete my profile
          </Link>
          <Link to="/dashboard/certifications" className="tw-btn tw-btn-ghost">
            Add certifications
          </Link>
        </div>
      </div>
    </div>
  );
}
