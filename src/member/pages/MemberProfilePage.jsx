import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, LoaderCircle, Pencil, UserX } from 'lucide-react';
import { supabase } from '../supabaseClient';
import ProfileView from '../ProfileView';
import ProfileCertificates from '../ProfileCertificates';

// Public profile: /u/:username
export default function MemberProfilePage() {
  const { username } = useParams();
  const [state, setState] = useState({ status: 'loading', data: null, forUser: username });

  // Reset when navigating from one profile to another
  if (state.forUser !== username) {
    setState({ status: 'loading', data: null, forUser: username });
  }

  useEffect(() => {
    let active = true;
    supabase.rpc('get_member_profile', { p_username: username }).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        const locked = error.code === '42501';
        if (!locked) console.error('Profile load failed:', error.message);
        setState({ status: locked ? 'locked' : 'error', data: null, forUser: username });
      } else if (!data) {
        setState({ status: 'notfound', data: null, forUser: username });
      } else {
        setState({ status: 'ready', data, forUser: username });
      }
    });
    return () => {
      active = false;
    };
  }, [username]);

  const back = (
    <Link to="/dashboard" className="tw-back-link">
      <ArrowLeft size={16} /> Back to dashboard
    </Link>
  );

  if (state.status === 'loading') {
    return (
      <div className="tw-page">
        <div className="tw-loading-block">
          <LoaderCircle size={28} className="tw-spin" />
        </div>
      </div>
    );
  }

  if (state.status !== 'ready') {
    const content = {
      locked: {
        icon: Lock,
        title: 'Profiles unlock after approval',
        text: 'Once an admin approves your membership you can view other members.',
      },
      notfound: {
        icon: UserX,
        title: 'Member not found',
        text: `There is no approved member with the username "${username}".`,
      },
      error: {
        icon: UserX,
        title: 'Something went wrong',
        text: 'This profile could not be loaded. Please try again.',
      },
    }[state.status];
    const Icon = content.icon;

    return (
      <div className="tw-page">
        {back}
        <div className="tw-card tw-locked">
          <div className="tw-locked-icon">
            <Icon size={28} />
          </div>
          <h2>{content.title}</h2>
          <p>{content.text}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tw-page">
      {back}
      <h1 className="tw-title tw-title-gap">{state.data.full_name || state.data.username}</h1>
      <ProfileView
        data={state.data}
        actions={
          state.data.is_self ? (
            <Link to="/dashboard/profile/edit" className="tw-btn tw-btn-primary tw-btn-sm">
              <Pencil size={16} /> Edit Profile
            </Link>
          ) : null
        }
      />
      <ProfileCertificates userId={state.data.id} title="Certifications" onlyVerified />
    </div>
  );
}
