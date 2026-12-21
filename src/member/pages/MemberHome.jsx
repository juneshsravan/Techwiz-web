import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Clock, ShieldCheck, User, Users, XCircle } from 'lucide-react';
import { useMember } from '../MemberContext';
import CompletenessCard from '../CompletenessCard';

const STATUS = {
  approved: {
    icon: BadgeCheck,
    label: 'Approved',
    text: 'You are an active TechWiz member.',
    className: 'is-approved',
  },
  pending: {
    icon: Clock,
    label: 'Pending',
    text: 'Your membership application is waiting for admin approval.',
    className: 'is-pending',
  },
  rejected: {
    icon: XCircle,
    label: 'Not approved',
    text: 'Your application was not approved. Please contact a club admin.',
    className: 'is-rejected',
  },
};

export default function MemberHome() {
  const { profile, isApproved } = useMember();
  const status = STATUS[profile.membership_status] ?? STATUS.pending;
  const StatusIcon = status.icon;

  return (
    <div className="tw-page">
      <p className="tw-eyebrow">Student Dashboard</p>
      <h1 className="tw-title">Welcome, {profile.username || profile.full_name}!</h1>
      <p className="tw-subtitle">Your TechWiz journey starts here.</p>

      <div className="tw-home-completeness">
        <CompletenessCard compact />
      </div>

      <div className="tw-grid-2">
        <div className={`tw-card tw-status-card ${status.className}`}>
          <div className="tw-card-icon">
            <StatusIcon size={24} />
          </div>
          <h3>Membership Status</h3>
          <p className="tw-status-label">{status.label}</p>
          <p className="tw-muted">{status.text}</p>
        </div>

        <Link to="/dashboard/profile" className="tw-card tw-card-link">
          <div className="tw-card-icon">
            <User size={24} />
          </div>
          <h3>My Profile</h3>
          <p className="tw-muted">Add your photo, bio, skills, GitHub and LinkedIn.</p>
          <span className="tw-card-cta">
            Open profile <ArrowRight size={16} />
          </span>
        </Link>

        <Link to="/dashboard/certifications" className="tw-card tw-card-link">
          <div className="tw-card-icon is-purple">
            <ShieldCheck size={24} />
          </div>
          <h3>Certifications</h3>
          <p className="tw-muted">Build your certificate collection and get them verified.</p>
          <span className="tw-card-cta">
            Add certificates <ArrowRight size={16} />
          </span>
        </Link>

        <Link
          to="/dashboard/members"
          className={`tw-card tw-card-link ${isApproved ? '' : 'is-disabled'}`}
        >
          <div className="tw-card-icon is-amber">
            <Users size={24} />
          </div>
          <h3>Members</h3>
          <p className="tw-muted">
            {isApproved
              ? 'Find club members by name or skill and view their profiles.'
              : 'Unlocks once your membership is approved.'}
          </p>
          <span className="tw-card-cta">
            Explore members <ArrowRight size={16} />
          </span>
        </Link>
      </div>
    </div>
  );
}
