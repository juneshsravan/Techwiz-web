import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Link2, LoaderCircle, Pencil } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { useMember } from '../MemberContext';
import ProfileView from '../ProfileView';
import CompletenessCard from '../CompletenessCard';
import ProfileCertificates from '../ProfileCertificates';

export default function MyProfile() {
  const { user, profile } = useMember();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const justSaved = location.state?.saved === true;

  useEffect(() => {
    let active = true;
    supabase
      .rpc('get_member_profile', { p_username: profile.username })
      .then(({ data: result, error: rpcError }) => {
        if (!active) return;
        if (rpcError) {
          console.error('Profile load failed:', rpcError.message);
          setError('Could not load your profile. Please refresh the page.');
        } else {
          setData(result);
        }
      });
    return () => {
      active = false;
    };
  }, [profile.username, profile.updated_at, profile.avatar_url]);

  const copyShareLink = async () => {
    const url = `${window.location.origin}/u/${profile.username}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      window.prompt('Copy your profile link:', url);
    }
  };

  return (
    <div className="tw-page">
      <p className="tw-breadcrumb">Dashboard / My Profile</p>
      <h1 className="tw-title">Member Profile</h1>
      <p className="tw-subtitle">Your professional identity within TechWiz.</p>

      {justSaved && (
        <div className="tw-alert tw-alert-success">
          <CheckCircle2 size={18} /> Profile saved.
        </div>
      )}

      {error && <div className="tw-alert tw-alert-error">{error}</div>}

      {!data && !error && (
        <div className="tw-loading-block">
          <LoaderCircle size={28} className="tw-spin" />
        </div>
      )}

      {data && (
        <ProfileView
          data={data}
          actions={
            <>
              <button type="button" className="tw-btn tw-btn-ghost tw-btn-sm" onClick={copyShareLink}>
                <Link2 size={16} /> {linkCopied ? 'Link copied!' : 'Share'}
              </button>
              <Link to="/dashboard/profile/edit" className="tw-btn tw-btn-primary tw-btn-sm">
                <Pencil size={16} /> Edit Profile
              </Link>
            </>
          }
        />
      )}

      <div className="tw-section-gap">
        <CompletenessCard compact />
      </div>

      <ProfileCertificates userId={user.id} title="My Certifications" limit={6} manage />
    </div>
  );
}
