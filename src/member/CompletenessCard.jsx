import { Link } from 'react-router-dom';
import { ArrowRight, PartyPopper } from 'lucide-react';
import { useMember } from './MemberContext';
import { getCompleteness } from './lib/profile';
import './profile.css';

export default function CompletenessCard({ compact = false }) {
  const { profile, details } = useMember();
  const { percent, missing } = getCompleteness(profile, details);

  if (percent === 100) {
    if (compact) return null;
    return (
      <div className="tw-card tw-complete-card is-done">
        <PartyPopper size={22} />
        <span>Your profile is 100% complete. Nice work!</span>
      </div>
    );
  }

  return (
    <div className="tw-card tw-complete-card">
      <div className="tw-complete-head">
        <div>
          <h3>Your profile is {percent}% complete</h3>
          <p className="tw-muted">A complete profile helps members find you for teams and projects.</p>
        </div>
        <Link to="/dashboard/profile/edit" className="tw-btn tw-btn-primary">
          Complete profile <ArrowRight size={16} />
        </Link>
      </div>

      <div className="tw-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className="tw-progress-fill" style={{ width: `${percent}%` }} />
      </div>

      <ul className="tw-complete-tips">
        {missing.slice(0, 3).map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </div>
  );
}
