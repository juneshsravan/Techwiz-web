import { useState } from 'react';
import {
  BadgeCheck,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  Landmark,
  Mail,
  MapPin,
} from 'lucide-react';
import { GithubIcon, LinkedinIcon } from './BrandIcons';
import StatsRow from './StatsRow';
import { ordinal } from './lib/profile';
import './profile.css';

function EmailButton({ email }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <div className="tw-link-btn tw-link-email">
      <a href={`mailto:${email}`} className="tw-link-email-main">
        <Mail size={20} />
        <span>{email}</span>
      </a>
      <button type="button" onClick={copy} aria-label="Copy email">
        {copied ? <Check size={18} /> : <Copy size={18} />}
      </button>
    </div>
  );
}

/**
 * Profile hero + stats, shared by "My Profile" and public "/u/:username".
 * `data` is the JSON returned by the get_member_profile SQL function.
 * `actions` is optional JSX shown at the top-right (e.g. Edit button).
 */
export default function ProfileView({ data, actions }) {
  const approved = data.membership_status === 'approved';
  const domain = data.domains?.[0];
  const courseLine = [data.course, data.college].filter(Boolean);
  const initials = (data.full_name || data.username || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="tw-profile">
      <section className="tw-profile-hero">
        {actions && <div className="tw-profile-actions">{actions}</div>}

        <div className="tw-profile-info">
          {(data.title_badge || domain) && (
            <span className="tw-role-pill">
              {data.title_badge}
              {data.title_badge && domain && ' • '}
              {domain && <span className="tw-role-domain">{domain}</span>}
            </span>
          )}

          <h2 className="tw-profile-username">
            {data.username}
            {approved && (
              <BadgeCheck size={30} className="tw-verified" aria-label="Verified member" />
            )}
          </h2>

          {data.full_name && <p className="tw-profile-name">{data.full_name}</p>}

          <p className={`tw-profile-bio ${data.bio ? '' : 'is-empty'}`}>
            {data.bio ||
              (data.is_self
                ? 'Add a short bio so other members know what you work on.'
                : 'This member has not written a bio yet.')}
          </p>

          <div className="tw-profile-meta">
            {courseLine.length > 0 && (
              <div className="tw-meta-item">
                <Landmark size={22} />
                <span>
                  {courseLine.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </span>
              </div>
            )}

            {data.year_of_study && (
              <div className="tw-meta-item">
                <CalendarDays size={22} />
                <span>
                  <span>{ordinal(data.year_of_study)} Year</span>
                  {data.semester && <span>( Sem {data.semester} )</span>}
                </span>
              </div>
            )}

            {data.location && (
              <div className="tw-meta-item">
                <MapPin size={22} />
                <span>
                  {data.location.split(',').map((part) => (
                    <span key={part}>{part.trim()}</span>
                  ))}
                </span>
              </div>
            )}
          </div>

          <div className="tw-profile-links">
            {data.github_url && (
              <a className="tw-link-btn" href={data.github_url} target="_blank" rel="noopener noreferrer">
                <GithubIcon size={20} />
                <span>GitHub</span>
                <ExternalLink size={16} className="tw-link-ext" />
              </a>
            )}
            {data.linkedin_url && (
              <a className="tw-link-btn" href={data.linkedin_url} target="_blank" rel="noopener noreferrer">
                <LinkedinIcon size={20} />
                <span>LinkedIn</span>
                <ExternalLink size={16} className="tw-link-ext" />
              </a>
            )}
            {data.email && <EmailButton email={data.email} />}
          </div>
        </div>

        <div className="tw-profile-photo">
          {data.avatar_url ? (
            <img src={data.avatar_url} alt={data.full_name || data.username} />
          ) : (
            <div className="tw-profile-photo-fallback">{initials || '?'}</div>
          )}
          <span className="tw-photo-tag">
            TECH<span>WIZ</span>.
          </span>
        </div>
      </section>

      <StatsRow stats={data.stats} />

      {data.skills?.length > 0 && (
        <section className="tw-card tw-skills-card">
          <h3>Skills</h3>
          <div className="tw-skill-list">
            {data.skills.map((skill) => (
              <span key={skill} className="tw-tag tw-tag-lg">
                {skill}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
