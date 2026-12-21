import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { Clock, LoaderCircle } from 'lucide-react';
import { MemberProvider, useMember } from './MemberContext';
import MemberSidebar from './MemberSidebar';
import MemberTopbar from './MemberTopbar';
import SearchPalette from './SearchPalette';
import './member.css';

function Shell() {
  const { loading, session, profile, isApproved, refreshProfile } = useMember();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Ctrl+K / ⌘K opens search from anywhere in the dashboard
  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (loading) {
    return (
      <div className="tw-shell tw-fullscreen">
        <LoaderCircle size={34} className="tw-spin" />
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  if (!profile) {
    return (
      <div className="tw-shell tw-fullscreen">
        <p>We couldn't load your profile.</p>
        <button type="button" className="tw-btn tw-btn-primary" onClick={refreshProfile}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="tw-shell">
      <MemberSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="tw-main">
        <MemberTopbar onMenu={() => setSidebarOpen(true)} onSearch={() => setSearchOpen(true)} />

        {!isApproved && (
          <div className="tw-pending-banner" role="status">
            <Clock size={18} />
            <span>
              <strong>Membership pending.</strong> An admin will review your application soon.
              You can already set up your profile and certifications.
            </span>
          </div>
        )}

        <main className="tw-content">
          <Outlet />
        </main>
      </div>

      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
    </div>
  );
}

export default function MemberLayout() {
  return (
    <MemberProvider>
      <Shell />
    </MemberProvider>
  );
}
