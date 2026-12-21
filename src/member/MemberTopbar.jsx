import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut, Menu, Search, User } from 'lucide-react';
import { supabase } from './supabaseClient';
import { useMember } from './MemberContext';
import { isMac, useClickOutside } from './utils';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';

export default function MemberTopbar({ onMenu, onSearch }) {
  const { profile } = useMember();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useClickOutside(menuRef, () => setMenuOpen(false));

  const go = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  };

  const displayName = profile.full_name || profile.username;

  return (
    <header className="tw-topbar">
      <button
        type="button"
        className="tw-icon-btn tw-only-mobile"
        onClick={onMenu}
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      <button type="button" className="tw-search-trigger" onClick={onSearch}>
        <Search size={18} />
        <span className="tw-search-placeholder">Search members, events, resources...</span>
        <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
      </button>

      <div className="tw-topbar-right">
        <NotificationBell />

        <div className="tw-avatar-menu" ref={menuRef}>
          <button
            type="button"
            className="tw-avatar-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Account menu"
            aria-expanded={menuOpen}
          >
            <Avatar src={profile.avatar_url} name={displayName} size={40} />
          </button>

          {menuOpen && (
            <div className="tw-dropdown tw-dropdown-right tw-account-menu">
              <div className="tw-account-head">
                <strong>{displayName}</strong>
                <span>@{profile.username}</span>
              </div>
              <button type="button" onClick={() => go('/dashboard/profile')}>
                <User size={16} /> My Profile
              </button>
              <button type="button" onClick={() => go(`/u/${profile.username}`)}>
                <ExternalLink size={16} /> View public profile
              </button>
              <button type="button" className="is-danger" onClick={handleLogout}>
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
