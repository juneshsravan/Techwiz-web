import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  ClipboardCheck,
  Code,
  FileText,
  FolderKanban,
  House,
  Lock,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useMember } from './MemberContext';
import Logo from './Logo';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: House, end: true },
  { to: '/dashboard/profile', label: 'My Profile', icon: User },
  { to: '/dashboard/members', label: 'Members', icon: Users, approvedOnly: true },
  { to: '/dashboard/events', label: 'Events', icon: CalendarDays, approvedOnly: true },
  { to: '/dashboard/projects', label: 'Projects', icon: FolderKanban, approvedOnly: true },
  { to: '/dashboard/certifications', label: 'Certifications', icon: ShieldCheck },
  { to: '/dashboard/resources', label: 'Resources', icon: FileText, approvedOnly: true },
];

const ADMIN_ITEMS = [{ to: '/dashboard/review', label: 'Review Certificates', icon: ClipboardCheck }];

function NavItem({ item, locked, onClose }) {
  const { to, label, icon: Icon, end } = item;
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClose}
      className={({ isActive }) => `tw-nav-link ${isActive ? 'is-active' : ''}`}
    >
      <Icon size={19} />
      <span>{label}</span>
      {locked && <Lock size={14} className="tw-nav-lock" aria-label="Locked until approval" />}
    </NavLink>
  );
}

export default function MemberSidebar({ open, onClose }) {
  const { isApproved, isAdmin } = useMember();

  return (
    <>
      <div
        className={`tw-backdrop ${open ? 'is-open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`tw-sidebar ${open ? 'is-open' : ''}`}>
        <div className="tw-sidebar-head">
          <Logo />
          <button
            type="button"
            className="tw-icon-btn tw-only-mobile"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="tw-nav" aria-label="Member navigation">
          {NAV_ITEMS.map((item) => (
            <NavItem
              key={item.to}
              item={item}
              locked={item.approvedOnly && !isApproved}
              onClose={onClose}
            />
          ))}

          {isAdmin && (
            <>
              <p className="tw-nav-section">Admin</p>
              {ADMIN_ITEMS.map((item) => (
                <NavItem key={item.to} item={item} onClose={onClose} />
              ))}
            </>
          )}
        </nav>

        <div className="tw-sidebar-card">
          <div className="tw-sidebar-card-icon">
            <Code size={18} />
          </div>
          <div className="tw-sidebar-card-text">
            <strong>TechWiz</strong>
            <span>Member Portal</span>
            <span>v2.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
